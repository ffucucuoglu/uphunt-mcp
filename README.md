# UpHunt MCP: an Upwork MCP server for Claude, Cursor and any AI agent

<!-- mcp-name: io.github.ffucucuoglu/uphunt-mcp -->

[![npm](https://img.shields.io/npm/v/uphunt-mcp)](https://www.npmjs.com/package/uphunt-mcp)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

`uphunt-mcp` brings Upwork job search into your AI tool. Ask for new jobs that fit you, read a job in full, check a client's hiring history, and see how many Connects a job costs. Every job in your [UpHunt](https://uphunt.io) feed already has a 0 to 10 match score.

It also answers market questions, such as what clients pay for n8n or React work on Upwork. That tool is free and needs no account.

It runs on your machine, is read-only, and never sends a proposal. It never asks for your Upwork password.

## Try it without an account

```bash
claude mcp add uphunt -- npx -y uphunt-mcp
```

Then ask:

> What do clients on Upwork list for n8n work, and how does it compare with Python?

## Tools

| Tool | What it does | API key |
| --- | --- | --- |
| `get_market_stats` | Upwork market statistics by category, skill or client country: postings, hourly share, median listed rates and budgets, experience level mix. | No |
| `search_jobs` | Search your live, AI-scored job feed by keyword and minimum match score. | Yes |
| `get_job` | Full details of an Upwork job by URL or ciphertext: description, budget, skills, screening questions, client. | Yes |
| `get_client` | A client's open jobs, hiring history and spend, before you bid. | Yes |
| `get_connects_cost` | How many Connects a job costs, your balance, and whether you can apply. Needs a connected Upwork account. | Yes |
| `list_applied_jobs` | Jobs you applied to, with scores, status, and whether the client viewed or replied. | Yes |

## Setup

For the tools that need a key, create one in your [UpHunt dashboard](https://uphunt.io/dashboard) under Settings, then API. Node.js 18 or newer is required.

### Claude Code

```bash
claude mcp add uphunt -e UPHUNT_API_KEY=up_your_key_here -- npx -y uphunt-mcp
```

### Claude Desktop, Cursor, Windsurf, Gemini CLI

Add this to the client's MCP config file:

```json
{
  "mcpServers": {
    "uphunt": {
      "command": "npx",
      "args": ["-y", "uphunt-mcp"],
      "env": { "UPHUNT_API_KEY": "up_your_key_here" }
    }
  }
}
```

| Client | Config file |
| --- | --- |
| Claude Desktop | Settings, Developer, Edit Config |
| Cursor | `~/.cursor/mcp.json` |
| Windsurf | `~/.codeium/windsurf/mcp_config.json` |
| Gemini CLI | `~/.gemini/settings.json` |

Quit the client fully and open it again.

### VS Code (GitHub Copilot agent mode)

`.vscode/mcp.json`:

```json
{
  "servers": {
    "uphunt": {
      "command": "npx",
      "args": ["-y", "uphunt-mcp"],
      "env": { "UPHUNT_API_KEY": "up_your_key_here" }
    }
  }
}
```

## Example questions

- Find React jobs with a match score above 8 and summarize the best client.
- Is this client worth a proposal? `https://www.upwork.com/jobs/~02...`
- Which of my applications were viewed but not answered?
- Which Upwork categories ask for experts most often?

## Where the market numbers come from

`get_market_stats` reads the open [Upwork jobs dataset](https://github.com/ffucucuoglu/upwork-jobs-dataset), computed by UpHunt from public job postings. The figures are what clients listed, not what freelancers were paid. Each answer states the period it covers.

## Listed on Glama

[![uphunt-mcp on Glama](https://glama.ai/mcp/servers/ffucucuoglu/uphunt-mcp/badges/score.svg)](https://glama.ai/mcp/servers/ffucucuoglu/uphunt-mcp)

On the [Glama listing](https://glama.ai/mcp/servers/ffucucuoglu/uphunt-mcp) you can browse the server's tools, check its quality score, and test it online with the [MCP Inspector](https://glama.ai/mcp/inspector) before you install it.

## Links

- [Upwork MCP server overview](https://uphunt.io/mcp-server)
- [MCP docs](https://uphunt.io/docs/mcp) and [REST API docs](https://uphunt.io/docs)
- SDKs: [uphunt for Node.js](https://github.com/ffucucuoglu/uphunt-node), [uphunt for Python](https://github.com/ffucucuoglu/uphunt-python)

Not affiliated with, endorsed by or sponsored by Upwork. Upwork is a trademark of Upwork Inc.

## License

MIT
