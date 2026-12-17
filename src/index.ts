#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { warnIfNoApiKey } from "./api.js";
import { registerMarketStats } from "./market-stats.js";
import { registerTools } from "./tools.js";

warnIfNoApiKey();

const server = new McpServer({
  name: "uphunt",
  version: "0.2.0",
});

registerTools(server);
registerMarketStats(server);

const transport = new StdioServerTransport();
await server.connect(transport);
