import { shareFile } from "../gps";

// Files in and out: the browser's own picker, and a download (or the share sheet on a phone).

/** Asks for a file and reads it. Null when none was chosen. */
export const pickText = (accept: string): Promise<string | null> =>
  new Promise((done) => {
    const input = document.createElement("input");
    const end = (text: string | null) => { input.remove(); done(text); };
    input.type = "file";
    input.accept = accept;
    input.hidden = true;
    input.onchange = () => void input.files?.[0]?.text().then(end, () => end(null));
    input.oncancel = () => end(null);
    document.body.append(input); // iOS ignores one that isn't on the page
    input.click();
  });

/** The same for several at once. */
export const pickTexts = (accept: string): Promise<string[]> =>
  new Promise((done) => {
    const input = document.createElement("input");
    const end = (texts: string[]) => { input.remove(); done(texts); };
    Object.assign(input, { type: "file", accept, hidden: true, multiple: true });
    input.onchange = () => void Promise.all([...(input.files ?? [])].map((f) => f.text().catch(() => ""))).then(end);
    input.oncancel = () => end([]);
    document.body.append(input);
    input.click();
  });

/** Hands over a file to keep. False when the share sheet was closed without choosing. */
export async function saveText(name: string, text: string, type: string): Promise<boolean> {
  if (shareFile) return shareFile(name, text);
  const file = new File([text], name, { type });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true; }
    catch (e) { if ((e as Error).name === "AbortError") return false; } // anything else: download it instead
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
  return true;
}
