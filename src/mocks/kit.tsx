// Peak design mocks — gallery types and frames. Mocks are static, illustrative
// screens for choosing a direction; nothing here touches the store or real data.
import type { ReactNode } from "react";
import { C, mono } from "../theme";

export type Variant = { name: string; note: string; render: () => ReactNode };
/** frame "phone" = a 390×844 screen; "card" = a bare component on a 390-wide strip; "window" = the variant draws its own desktop window, stacked vertically. */
export type MockScreen = { id: string; title: string; why: string; frame?: "phone" | "card" | "window"; variants: Variant[] };

export function Phone({ children }: { children: ReactNode }) {
  return (
    <div style={{ width: 390, height: 844, background: C.screen, borderRadius: 40, overflow: "auto", position: "relative", boxShadow: `0 0 0 10px #000, 0 0 0 11px ${C.line2}, 0 30px 80px -20px #000` }}>
      {children}
    </div>
  );
}

export function Strip({ children }: { children: ReactNode }) {
  return <div style={{ width: 390, background: C.screen, borderRadius: 20, padding: 16, border: `1px solid ${C.line}` }}>{children}</div>;
}

export function VariantLabel({ index, name, note }: { index: number; name: string; note: string }) {
  return (
    <div style={{ width: 390, marginBottom: 22 }}>
      <div style={{ fontFamily: mono, fontSize: 11, color: C.accent, letterSpacing: 1 }}>{String.fromCharCode(65 + index)}</div>
      <div style={{ fontSize: 16, fontWeight: 600, color: C.ink, marginTop: 2 }}>{name}</div>
      <div style={{ fontSize: 13, color: C.sub, marginTop: 4, lineHeight: 1.4 }}>{note}</div>
    </div>
  );
}
