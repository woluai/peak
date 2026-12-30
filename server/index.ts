// Peak's endpoint for its chat actions: Wolu calls it with a signed request. A plain fetch
// handler, so `bun server/index.ts` serves it and a Cloudflare Worker can deploy it as is.
import { createActionHandler } from "@unifiedai/sdk/server";
import { APP_ID, actions } from "./actions";

// Where Wolu's signing keys are fetched from, when not the SDK's default. A Worker has
// `process.env` only with `nodejs_compat`.
const baseUrl = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.WOLU_API_URL;

export default { fetch: createActionHandler({ app: APP_ID, actions, ...(baseUrl ? { baseUrl } : {}) }) };
