import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { apiGet } from "./api.js";

function asTextResult(payload: unknown) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(payload, null, 2) }],
  };
}

function asErrorResult(error: unknown) {
  return {
    isError: true,
    content: [
      {
        type: "text" as const,
        text: error instanceof Error ? error.message : String(error),
      },
    ],
  };
}

/** Pull an Upwork job ciphertext (`~0...`) out of a URL or a bare ciphertext. */
function extractCiphertext(input: string): string | null {
  const match = input.match(/~[0-9a-zA-Z]{10,}/);
  return match ? match[0] : null;
}

export function registerTools(server: McpServer) {
  server.registerTool(
    "search_jobs",
    {
      title: "Search jobs",
      description:
        "Search the user's live, AI-scored Upwork job feed on UpHunt. Filters: keyword (matched against the job title), minimum match score (0-10, where 8+ means a strong fit), and feed ID. Results are sorted newest-first and include the match score, budget (fixed price or hourly range), skills, a description snippet, and the job's ciphertext for use with get_job. Budget is returned per job, so filter on it from the results. Use this first when the user asks for jobs worth applying to.",
      inputSchema: {
        query: z
          .string()
          .optional()
          .describe("Keyword to match against job titles, e.g. 'react' or 'shopify'"),
        minScore: z
          .number()
          .min(0)
          .max(10)
          .optional()
          .describe("Only return jobs with an AI match score at or above this (0-10)"),
        feedId: z
          .string()
          .optional()
          .describe("Restrict to one feed. Feed IDs come from GET /api/v1/feeds"),
        limit: z.number().int().min(1).max(50).default(20),
        offset: z.number().int().min(0).default(0),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ query, minScore, feedId, limit, offset }) => {
      try {
        const params = new URLSearchParams({ limit: String(limit), offset: String(offset) });
        if (query) params.set("q", query);
        if (minScore !== undefined) params.set("minScore", String(minScore));
        if (feedId) params.set("feedId", feedId);
        return asTextResult(await apiGet(`/api/v1/jobs?${params.toString()}`));
      } catch (error) {
        return asErrorResult(error);
      }
    },
  );

  server.registerTool(
    "get_job",
    {
      title: "Get job details",
      description:
        "Fetch the full details of one Upwork job from UpHunt's archive by URL or ciphertext (the ~0... identifier). Returns the complete description, budget, required skills, screening questions (with their positions, needed for applying via the API), and the client behind the job. Use after search_jobs to vet a specific job.",
      inputSchema: {
        job: z
          .string()
          .describe(
            "An Upwork job URL (https://www.upwork.com/jobs/~021...) or a bare ciphertext (~021...)",
          ),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ job }) => {
      try {
        const cipher = extractCiphertext(job);
        if (!cipher) {
          return asErrorResult(
            new Error(
              `Could not find a job ciphertext in "${job}". Pass an Upwork job URL or a ~0... identifier.`,
            ),
          );
        }
        const doc: any = await apiGet(
          `/api/jobs/by-ciphertext?cipher=${encodeURIComponent(cipher)}`,
        );

        const tile = doc?.jobTile?.job;
        const pub = doc?.jobDetailsResponse?.data?.jobPubDetails;
        const auth = doc?.authJobDetailsResponse?.data?.jobAuthDetails;
        return asTextResult({
          ciphertext: tile?.ciphertext ?? cipher,
          title: doc?.title ?? null,
          description: doc?.description ?? null,
          budget: tile
            ? {
                jobType: tile.jobType ?? null,
                fixedPrice: tile.fixedPriceAmount?.amount ?? null,
                currency: tile.fixedPriceAmount?.isoCurrencyCode ?? null,
                hourlyMin: tile.hourlyBudgetMin ?? null,
                hourlyMax: tile.hourlyBudgetMax ?? null,
                contractorTier: tile.contractorTier ?? null,
                publishTime: tile.publishTime ?? null,
              }
            : null,
          skills: Array.isArray(doc?.ontologySkills)
            ? doc.ontologySkills.map((s: any) => s?.prettyName || s?.prefLabel).filter(Boolean)
            : [],
          screeningQuestions: doc?.screeningQuestions ?? [],
          client: {
            company: auth?.buyer?.info?.company ?? pub?.buyer?.company ?? null,
            location: pub?.buyer?.location ?? null,
            stats: pub?.buyer?.stats ?? null,
            avgHourlyJobsRate: auth?.buyer?.info?.avgHourlyJobsRate ?? null,
            postedCount: auth?.buyer?.info?.jobs?.postedCount ?? null,
            topClient: auth?.topClient ?? null,
          },
        });
      } catch (error) {
        return asErrorResult(error);
      }
    },
  );

  server.registerTool(
    "get_connects_cost",
    {
      title: "Get Connects cost",
      description:
        "Check how many Upwork Connects it costs to apply to one job, read live from Upwork over the user's connected Upwork account. Also returns the user's current Connects balance, whether that balance is enough, and whether Upwork allows this account to apply. Needs a connected Upwork account in UpHunt. Each call checks one job; use it on jobs the user is about to apply to, not on whole search results.",
      inputSchema: {
        job: z
          .string()
          .describe(
            "An Upwork job URL (https://www.upwork.com/jobs/~021...) or a bare ciphertext (~021...)",
          ),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ job }) => {
      try {
        const cipher = extractCiphertext(job);
        if (!cipher) {
          return asErrorResult(
            new Error(
              `Could not find a job ciphertext in "${job}". Pass an Upwork job URL or a ~0... identifier.`,
            ),
          );
        }
        return asTextResult(
          await apiGet(`/api/jobs/connects?cipher=${encodeURIComponent(cipher)}`),
        );
      } catch (error) {
        return asErrorResult(error);
      }
    },
  );

  server.registerTool(
    "get_client",
    {
      title: "Research a client",
      description:
        "Read an Upwork buyer's profile before bidding: company info, aggregate stats (spend, hires, rating), currently open jobs, and recent work history with freelancer feedback. Takes the client's companyId, which appears on jobs returned by get_job and search_jobs. Use this to answer 'is this client worth applying to'.",
      inputSchema: {
        companyId: z.string().describe("The Upwork company/buyer ID, e.g. 1991212616395436888"),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ companyId }) => {
      try {
        const doc: any = await apiGet(
          `/api/v1/clients/${encodeURIComponent(companyId)}/jobs`,
        );
        // Work history can run long; cap it so responses stay readable.
        const workHistory = Array.isArray(doc?.workHistory) ? doc.workHistory.slice(0, 20) : [];
        return asTextResult({
          ...doc,
          workHistory,
          workHistoryTotal: Array.isArray(doc?.workHistory) ? doc.workHistory.length : 0,
        });
      } catch (error) {
        return asErrorResult(error);
      }
    },
  );

  server.registerTool(
    "list_applied_jobs",
    {
      title: "List applied jobs",
      description:
        "Review the jobs the user has already applied to through UpHunt, newest first: match score, application status, cover letter, and whether the client viewed or replied to the proposal. Use this to avoid recommending jobs already applied to, or to report on application outcomes.",
      inputSchema: {
        status: z
          .string()
          .optional()
          .describe(
            "Filter by application status: 'applied', 'failed', 'processing', or 'pending'. Omit for all jobs with application activity.",
          ),
        limit: z.number().int().min(1).max(200).default(50),
        offset: z.number().int().min(0).default(0),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ status, limit, offset }) => {
      try {
        const params = new URLSearchParams({ limit: String(limit), offset: String(offset) });
        if (status) params.set("status", status);
        return asTextResult(await apiGet(`/api/auto-apply-v2/applied-jobs?${params.toString()}`));
      } catch (error) {
        return asErrorResult(error);
      }
    },
  );
}
