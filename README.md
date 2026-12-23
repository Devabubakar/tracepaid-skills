# Tracepaid for AI agents

Agent-first web analytics. Ask Claude, Cursor or any MCP client which visits turned into sales, from your own [Tracepaid](https://tracepaid.com) data.

> Which sources brought paying customers this month?
> Why did revenue drop on Thursday?
> Install Tracepaid in this repo and tag the signup button.

## Install

**Claude Code**

```text
/plugin marketplace add Devabubakar/tracepaid-skills
/plugin install tracepaid@tracepaid
```

Then run `/mcp` and sign in.

**Cursor**: add the server to `~/.cursor/mcp.json`:

```json
{ "mcpServers": { "tracepaid": { "url": "https://app.tracepaid.com/mcp" } } }
```

**Gemini CLI**

```sh
gemini extensions install https://github.com/Devabubakar/tracepaid-skills
```

**Only the skills**, for any agent that reads them: `npx skills add Devabubakar/tracepaid-skills`

**Everything else**: paste `https://app.tracepaid.com/mcp` where your client adds an MCP server. [Steps for each client](https://tracepaid.com/mcp).

## What's inside

| | |
| --- | --- |
| MCP server | Reports, funnels, journeys, recordings and setup, at `https://app.tracepaid.com/mcp`. [All tools](https://tracepaid.com/docs/mcp/) |
| [`tracepaid-install`](skills/tracepaid-install/SKILL.md) | Finds your framework, adds the script, tags goals, wires revenue and confirms the first visit |
| [`tracepaid-analyst`](skills/tracepaid-analyst/SKILL.md) | Weekly check-ins, why a number moved, what pays, where buyers drop off |
| [`tracepaid-migrate-from-datafast`](skills/tracepaid-migrate-from-datafast/SKILL.md) | Swaps the script and keeps your goal calls |

## Access

You sign in with your Tracepaid account and pick the sites, and read only or read and write. No key is stored in this plugin. End a connection in Tracepaid under Settings → API keys. [Privacy policy](https://tracepaid.com/privacy/)

## Licence

[MIT](LICENSE) for the files in this repository. The Tracepaid name and logo aren't covered by it, and the service has its own [terms](https://tracepaid.com/terms/).
