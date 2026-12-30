// `ENDPOINT_URL=https://... bun server/register.ts` writes registry-row.json: what Peak's row
// in `registered_apps` needs. `sdk.actions.registerApp` refuses the id `peak` (it is one of
// Wolu's), so whoever runs the database applies the file to the seeded row.
import { writeFileSync } from "node:fs";
import { APP_ID, actions } from "./actions";

export const registryRow = (endpointUrl: string | null) => ({
  app_id: APP_ID,
  endpoint_url: endpointUrl,
  actions: Object.fromEntries(
    Object.entries(actions).map(([id, { run: _run, ...declaration }]) => [
      id,
      { spec: { id, ...declaration }, created_at_ms: 0, updated_at_ms: 0 },
    ]),
  ),
});

if (import.meta.main) {
  const url = process.env.ENDPOINT_URL ?? null;
  writeFileSync(new URL("registry-row.json", import.meta.url), `${JSON.stringify(registryRow(url), null, 2)}\n`);
  console.log(`wrote registry-row.json, endpoint_url ${url ?? "null (set ENDPOINT_URL)"}`);
}
