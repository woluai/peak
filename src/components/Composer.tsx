// Peak — the box the coach is written to: Wolu's phone composer. The text on top, + and Send under it, and what's
// attached as tiles above. When room runs out the text gives way, never the buttons. + opens the phone's own picker (photos, camera, files) with nothing in between.
import { useRef, useState } from "react";
import { C, radius } from "../theme";
import { TextBox, nums } from "./ui";
import { Icon } from "./Icon";

/** A picture or a file in a message. `url` is only there for a picture, and lasts until the app closes. */
export type Attached = { name: string; size: number; url?: string; file?: File };

export function fileSize(bytes: number): string {
  const units = ["B", "KB", "MB", "GB"];
  let n = bytes, i = 0;
  while (n >= 1024 && i < units.length - 1) { n /= 1024; i++; }
  return `${i && n < 10 ? n.toFixed(1) : Math.round(n)} ${units[i]}`;
}

const attached = (f: File): Attached => ({ name: f.name, size: f.size, file: f, url: /^image\//.test(f.type) || /\.(png|jpe?g|gif|webp|heic)$/i.test(f.name) ? URL.createObjectURL(f) : undefined });

/** One attachment: a picture as a square, anything else as its name and size. */
export function Attachment({ file, size = 64, onRemove }: { file: Attached; size?: number; onRemove?: () => void }) {
  const dot = file.name.lastIndexOf("."), kind = dot > 0 && file.name.length - dot <= 6 ? `${file.name.slice(dot + 1).toUpperCase()} · ` : "";
  return (
    <span style={{ position: "relative", flexShrink: 0 }}>
      {file.url
        ? <img src={file.url} alt={file.name} style={{ display: "block", width: size, height: size, boxSizing: "border-box", objectFit: "cover", borderRadius: size > 64 ? radius.lg : 10, border: `1px solid ${C.hair}`, background: C.field }} />
        : (
          <span style={{ display: "flex", alignItems: "center", gap: 10, boxSizing: "border-box", height: 64, maxWidth: 220, padding: "0 16px 0 12px", borderRadius: 10, border: `1px solid ${C.hair}`, background: C.field }}>
            <span style={{ color: C.inkDust }}><Icon name="file" size={24} /></span>
            <span style={{ minWidth: 0, fontSize: 14, lineHeight: "20px" }}>
              <span style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: C.ink }}>{file.name}</span>
              <span style={{ ...nums, display: "block", fontSize: 13, lineHeight: "18px", color: C.inkWorn }}>{kind}{fileSize(file.size)}</span>
            </span>
          </span>
        )}
      {onRemove && (
        <button type="button" aria-label={`Remove ${file.name}`} onClick={onRemove} style={{ position: "absolute", top: -12, right: -12, display: "grid", placeItems: "center", width: 36, height: 36, padding: 0, border: "none", background: "none", cursor: "pointer" }}>
          <span style={{ display: "grid", placeItems: "center", width: 20, height: 20, boxSizing: "border-box", borderRadius: 10, border: `1px solid ${C.hair}`, background: C.overlay2, color: C.ink }}><Icon name="close" size={12} stroke={2.4} /></span>
        </button>
      )}
    </span>
  );
}

/** 28px to the eye, 44px to the finger. */
const round = { display: "grid", placeItems: "center", flexShrink: 0, width: 44, height: 44, boxSizing: "border-box", padding: 0, border: "8px solid transparent", borderRadius: 22, backgroundClip: "padding-box", cursor: "pointer" } as const;

/** With `onStop` an answer is being written: Send becomes Stop, and what you type waits. */
export function Composer({ placeholder, label, onSend, onStop }: { placeholder: string; label: string; onSend: (text: string, files: Attached[]) => void; onStop?: () => void }) {
  const [text, setText] = useState(""), [files, setFiles] = useState<Attached[]>([]);
  const box = useRef<HTMLDivElement>(null), picker = useRef<HTMLInputElement>(null);
  const ready = !onStop && (!!text.trim() || files.length > 0);
  // On a phone's keyboard Enter is a new line and the button sends; with a mouse Enter sends.
  const touch = typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches;

  const add = (picked: FileList | null) => { const next = [...(picked ?? [])].map(attached); if (next.length) setFiles((had) => [...had, ...next]); };
  const remove = (file: Attached) => { if (file.url) URL.revokeObjectURL(file.url); setFiles(files.filter((f) => f !== file)); };
  const send = () => {
    if (!ready) return;
    onSend(text.trim(), files);
    setText("");
    setFiles([]);
  };

  // A tap anywhere else in the box writes. "input": + clicks the file input, and that click lands here too.
  return (
    <div ref={box} className="pk-composer" onClick={(e) => { if (!(e.target as Element).closest("button, input")) box.current?.querySelector("textarea")?.focus(); }}
      style={{ display: "flex", flexDirection: "column", minHeight: 0, margin: "0 16px 8px", borderRadius: radius.card, background: C.panel, overflow: "hidden", cursor: "text" }}>
      <input ref={picker} type="file" multiple hidden aria-label="Pictures and files" onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
      {files.length > 0 && (
        <div style={{ flexShrink: 0, display: "flex", gap: 10, overflowX: "auto", padding: "12px 14px 2px" }}>
          {files.map((f, i) => <Attachment key={f.url ?? `${f.name}${i}`} file={f} onRemove={() => remove(f)} />)}
        </div>
      )}
      <TextBox className="pk-composer-text" value={text} onChange={setText} placeholder={placeholder} aria-label={label} enterKeyHint={touch ? "enter" : "send"} maxLength={2000}
        onPaste={(e) => { if (e.clipboardData.files.length) { e.preventDefault(); add(e.clipboardData.files); } }}
        onKeyDown={(e) => { if (e.key === "Enter" && !touch && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }}
        style={{ padding: "12px 14px 0", border: "none", borderRadius: 0, background: "none", lineHeight: "24px", minHeight: 36, maxHeight: 172, overflowY: "auto" }} />
      <div style={{ flexShrink: 0, display: "flex", justifyContent: "space-between", padding: "8px 4px 4px" }}>
        <button type="button" className="pk-press" aria-label="Add pictures or files" onMouseDown={(e) => e.preventDefault()} onClick={() => picker.current?.click()} style={{ ...round, backgroundColor: C.fill, color: C.inkDust }}><Icon name="plus" size={18} stroke={2} /></button>
        {onStop
          ? <button type="button" className="pk-press" aria-label="Stop" onMouseDown={(e) => e.preventDefault()} onClick={onStop} style={{ ...round, backgroundColor: C.fill, color: C.ink }}><span style={{ width: 10, height: 10, borderRadius: 2, background: "currentColor" }} /></button>
          : <button type="button" className="pk-press" aria-label="Send" disabled={!ready} onMouseDown={(e) => e.preventDefault()} onClick={send} style={{ ...round, backgroundColor: ready ? C.action : C.fill, color: ready ? C.onAction : C.inkWorn, cursor: ready ? "pointer" : "default" }}><Icon name="up" size={16} stroke={3} /></button>}
      </div>
    </div>
  );
}
