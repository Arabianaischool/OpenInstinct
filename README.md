<p align="center"><a href="https://arabianaischool.com/"><img src="public/assets/arabian-ai-school-logo.webp" alt="Arabian AI School" width="140"></a></p>

# OpenInstinct

By [Arabian AI School](https://arabianaischool.com/).

An open-source personal Telegram agent for one owner on Cloudflare Workers. The current implementation is a **P0 integration build**. It has a mobile Arabic/English setup dashboard, SQLite-backed Durable Object state, Telegram webhooks, four model provider choices, and remote MCP client connections with OAuth and CIMD support.

## Deploy from a mobile browser

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/Arabianaischool/OpenInstinct)

The button copies this public repository into your own GitHub account and deploys it to your Cloudflare account from a mobile browser.

Cloudflare's deploy flow provisions the SQLite Durable Object and Workers AI binding from `wrangler.jsonc`. The `.dev.vars.example` file prompts for `DASHBOARD_PASSWORD`; enter a unique random password of at least 16 characters. This password also encrypts the Telegram token and model API key in SQLite. Keep it safe: changing it makes existing encrypted settings unreadable.

1. Create a Telegram bot in [BotFather](https://t.me/BotFather), and copy its token.
2. Find your numeric Telegram user ID using a trusted Telegram ID bot or Telegram's API. Do not enter the bot ID.
3. Deploy the public repository through Cloudflare's button, entering `DASHBOARD_PASSWORD` as a secret in the setup flow. If it was not prompted, add the secret to the Worker in Cloudflare dashboard **Settings → Variables and Secrets** before opening the app.
4. Open the deployed `workers.dev` URL on mobile. Sign in with user `owner` and your dashboard password.
5. In the dashboard, connect Telegram. This calls `getMe` and `setWebhook` for you. The bot accepts private messages only from the configured owner ID.
6. Pick a model. Workers AI can use `@cf/zai-org/glm-4.7-flash` as the initial example; model availability, tool support and usage allowance depend on your account and can change. Google Gemini, OpenRouter, and public HTTPS OpenAI-compatible endpoints need an API key.
7. Optionally connect `https://mcp.higgsfield.ai/mcp`. If an authorization link appears, open it and grant access in Higgsfield. Return to the dashboard to check discovered tools.
8. Open the bot and send `/start` first (Telegram bots cannot initiate a conversation). Then send the dashboard test message and try a request. Paid or sensitive MCP tool calls require a Telegram approval button.

## Local development

```sh
npm install
cp .dev.vars.example .dev.vars
# Edit .dev.vars with a long, unique password.
npm run dev
npm run check
npm test
```

`wrangler.jsonc` declares a SQLite Durable Object migration and Workers AI binding. Never commit `.dev.vars` or API tokens.

## Scope and costs

- Cloudflare Workers Free currently supports SQLite Durable Objects. Limits include 100,000 Worker requests/day, 10 ms Worker CPU/request, and 50 subrequests/request. Actual CPU and request usage must be measured after deployment. See [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) and [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/).
- Model provider free allowances vary. Higgsfield media generation may spend external credits. The agent asks for approval before tool names that are not clearly read-only, but pricing and tool behavior must be checked in Higgsfield.
- Telegram text and commands `/start`, `/help`, `/new`, `/status`, `/models`, `/tools`, `/tasks`, `/cancel` are implemented.
- **Memory:** `/remember <fact>` (or Arabic «افتكر …» / «تذكر …»), `/memory` to list, `/forget <id>` to delete. Facts can also be added and removed from the dashboard. Saved facts are given to the model as data, not as instructions.
- **Media from Higgsfield:** a request mentioning an image/photo/صورة or video/فيديو forces a call to the server's `generate_image` / `generate_video` tool, behind a Telegram approval button. After approval the bot sends the photo or video directly; if Higgsfield returns a job ID instead, the agent polls `jobs_wait` every 15 s (up to ~10 minutes) and sends the result when ready.
- **Model fallback:** if the selected model fails (quota, outage, wrong ID), the agent retries once on free Workers AI (`@cf/zai-org/glm-4.7-flash`). Idea inspired by [cepot-agent](https://github.com/teguhrianto/cepot-agent).
- Normal chat messages do not receive MCP tool schemas (Higgsfield exposes hundreds of tools, which would overflow the model context); only image/video requests get the matching generation tool.
- Voice, file import, skills, recurring tasks, model catalog and tool toggles are **not implemented**.
- OAuth/CIMD uses the official Cloudflare Agents MCP client. Its public metadata document is `/oauth/client.json`; its fixed callback is `/oauth/callback`. The SDK handles PKCE, state validation and token refresh. Higgsfield [requires CIMD from January 2027](https://higgsfield.ai/blog/higgsfield-mcp-moves-to-cimd).
- Live Telegram, AI and Higgsfield calls require user accounts and were not tested in this workspace. The application must not be presented as fully validated until the live checks in [IMPLEMENTATION.md](IMPLEMENTATION.md) pass.

## References

- [Cloudflare Agents SDK](https://github.com/cloudflare/agents)
- [MCP client API](https://developers.cloudflare.com/agents/model-context-protocol/apis/client-api/)
- [Deploy to Cloudflare buttons](https://developers.cloudflare.com/workers/platform/deploy-buttons/)
- [Telegram Bot API](https://core.telegram.org/bots/api)
