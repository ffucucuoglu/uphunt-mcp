import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

/** Published with the public dataset, so this tool needs no API key. */
const STATS_URL =
  process.env.UPHUNT_STATS_URL ||
  "https://raw.githubusercontent.com/ffucucuoglu/upwork-jobs-dataset/main/data/market_stats.json";

interface StatRow {
  name: string;
  postings: number;
  [key: string]: unknown;
}
interface MarketStats {
  period: string;
  source: string;
  notes: string[];
  overall: Record<string, unknown>;
  categories: StatRow[];
  skills: StatRow[];
  countries: StatRow[];
}

let cached: Promise<MarketStats> | null = null;

function loadStats(): Promise<MarketStats> {
  cached ??= (async () => {
    const res = await fetch(STATS_URL, { signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new Error(`Could not load market statistics: HTTP ${res.status}`);
    return (await res.json()) as MarketStats;
  })().catch((error: unknown) => {
    cached = null; // retry on the next call
    throw error;
  });
  return cached;
}

/** Exact name first, then names that contain the text. */
function match(rows: StatRow[], text: string): StatRow[] {
  const q = text.trim().toLowerCase();
  const exact = rows.filter((r) => r.name.toLowerCase() === q);
  return exact.length ? exact : rows.filter((r) => r.name.toLowerCase().includes(q));
}

export function registerMarketStats(server: McpServer) {
  server.registerTool(
    "get_market_stats",
    {
      title: "Upwork market statistics",
      description:
        "Upwork market statistics by job category, skill or client country: postings collected, share of hourly jobs, median hourly rate range, median fixed-price budget, experience level mix and payment-verified share. Needs no API key. Computed by UpHunt from public Upwork job postings; the result states the period covered. Use it for questions like 'what do clients pay for n8n work on Upwork' or 'which categories have the most expert-level jobs'. With no filter it returns the overall numbers and the largest categories, skills and countries. Figures are budgets clients listed, not what freelancers were paid.",
      inputSchema: {
        category: z.string().optional().describe("Upwork category, e.g. 'Web Development'"),
        skill: z.string().optional().describe("Skill tag, e.g. 'n8n', 'React' or 'SEO'"),
        country: z.string().optional().describe("Client country, e.g. 'United States'"),
        limit: z.number().int().min(1).max(50).default(15).describe("Most rows to return per list"),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ category, skill, country, limit }) => {
      try {
        const stats = await loadStats();
        const filtered = category || skill || country;
        const pick = (rows: StatRow[], text?: string) =>
          (text ? match(rows, text) : filtered ? [] : rows).slice(0, limit);
        const result = {
          period: stats.period,
          source: stats.source,
          notes: stats.notes,
          overall: stats.overall,
          categories: pick(stats.categories, category),
          skills: pick(stats.skills, skill),
          countries: pick(stats.countries, country),
        };
        return { content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }] };
      } catch (error) {
        return {
          isError: true,
          content: [
            { type: "text" as const, text: error instanceof Error ? error.message : String(error) },
          ],
        };
      }
    },
  );
}
