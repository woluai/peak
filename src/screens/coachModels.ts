// Peak — the models the coach can use, as Wolu's own picker lists them (UnifiedApp: packages/ui/src/desktopChat/modelRows.js,
// floating-chat/pickableModels.ts and packages/shared/src/providerLogoAliases.js): the ones on the person's computers first,
// then the plan's by maker, newest first.
import type { CoachModel } from "../types";

/** What the native half hands over: Wolu's catalog and the account's computers that are on. */
export type Listing = { models: any[]; hosts: any[] };
export type ModelRow = CoachModel & {
  group: string;    // the heading it's under
  mark?: string;    // a picture its computer sent, for a maker Peak has no mark of
  old?: true;       // its maker has moved on, so only a search finds it
};

const LABELS: Record<string, string> = {
  openai: "OpenAI", spacexai: "xAI", deepseek: "DeepSeek", moonshotai: "Moonshot AI", zai: "Z.ai", nvidia: "NVIDIA", minimax: "MiniMax",
  bytedance: "ByteDance", inclusionai: "InclusionAI", "inference-net": "Inference.net", quiverai: "QuiverAI", thinkingmachines: "Thinking Machines",
  stepfun: "StepFun", fireworks: "Fireworks AI", humansand: "humans&", liquid: "Liquid AI", paperinstruments: "Paper Instruments",
  reflection: "Reflection AI", sakana: "Sakana AI", scaledown: "ScaleDown",
};
export const makerLabel = (maker: string) =>
  maker !== maker.toLowerCase() ? maker : LABELS[maker] ?? maker.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const MONTH = 30.44 * 86400;

/** Older than six months when the maker shipped something since, or than nine when it hasn't. */
function retired(models: any[], now: number): Set<string> {
  const newest = new Map<string, number>();
  for (const m of models) if (m.created) newest.set(m.owned_by, Math.max(newest.get(m.owned_by) ?? 0, m.created));
  return new Set(models.filter((m) => {
    const top = newest.get(m.owned_by);
    return m.created && top && m.created < top && now - m.created > (now - top <= 6 * MONTH ? 6 : 9) * MONTH;
  }).map((m) => m.id));
}

export function modelRows({ models, hosts }: Listing, now = Date.now() / 1000): ModelRow[] {
  const own = list(hosts).flatMap((host) => list(host?.capabilities?.adapters)
    .filter((a) => a?.appId && a.ready === true && list(a.capabilities).includes("infer"))
    .flatMap((a) => list(a.models?.models).filter((m) => typeof m?.id === "string" && !m.id.includes("/")).map((m): ModelRow => {
      const icon = a.models.icons?.[m.icon];
      return {
        id: `host/${host.deviceId}/${a.appId}/${m.id}`, name: m.name || m.id, maker: String(m.icon ?? "").toLowerCase(), own: true,
        low: true, images: true, most: 8000, ...(m.contextWindow > 0 && { ctx: m.contextWindow }), group: `On ${host.deviceName || "your computer"}`,
        ...(typeof icon === "string" && icon.startsWith("data:image/") && { mark: icon }),
      };
    })));

  const ids = new Set(list(models).map((m) => m.id));
  // Batch ones answer hours later. A "-fast" or "-free" is its base again, at another price.
  const chat = list(models).filter((m) => m.type === "text" && m.id !== "auto" && !/-batch$/.test(m.id) && !(/-(fast|free)$/.test(m.id) && ids.has(m.id.replace(/-(fast|free)$/, ""))));
  const old = retired(chat, now), cost = (m: any) => m.pricing?.output_token_cost ?? 0;
  const plan = chat
    .sort((a, b) => a.owned_by.localeCompare(b.owned_by) || (b.created ?? 0) - (a.created ?? 0) || cost(b) - cost(a) || String(a.name).localeCompare(b.name))
    .map((m): ModelRow => ({
      id: m.id, name: m.name || m.id, maker: m.owned_by, group: makerLabel(m.owned_by), most: Math.min(8000, m.max_tokens || 8000), ...(m.context_size > 0 && { ctx: m.context_size }),
      ...(list(m.reasoning_options).some((o) => o.type === "effort" && list(o.values).includes("low")) && { low: true as const }),
      ...(m.image_inp && { images: true as const }), ...(m.pdf_inp && { pdfs: true as const }), ...(old.has(m.id) && { old: true as const }),
    }));
  return [...own, ...plan];
}

/** The groups that hold something `query` finds, each with only that. */
export function groupsOf(rows: ModelRow[], query: string): { name: string; rows: ModelRow[] }[] {
  const q = query.trim().toLowerCase(), groups = new Map<string, ModelRow[]>();
  for (const r of rows) if (q ? `${r.name}\n${r.group}`.toLowerCase().includes(q) : !r.old) groups.set(r.group, [...(groups.get(r.group) ?? []), r]);
  return [...groups].map(([name, found]) => ({ name, rows: found }));
}

/** Where a question goes, said before it's sent and beside the switch that sends it. */
export const goesTo = (m?: CoachModel) =>
  !m ? "Qwen4 on your own computer when it's on, or to Anthropic's Claude when it isn't" : m.own ? `${m.name} on your own computer` : `${m.name}, from ${makerLabel(m.maker)}`;
