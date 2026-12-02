"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(" ");

/** Variables in prompt text: {{name}}, {name}, [NAME]. Display only: the stored and copied text is never altered. */
export const VAR_RE = /(\{\{[^}\n]{1,60}\}\}|\{[A-Za-z_][^}\n]{0,40}\}|\[[A-Za-z][^\]\n]{0,59}\])/g;
export function variablesIn(text: string): string[] { return [...new Set(text.match(VAR_RE) ?? [])]; }
export function Highlighted({ text }: { text: string }) {
  const parts = text.split(VAR_RE);
  return <>{parts.map((s, i) => (i % 2 ? <span key={i} className="var">{s}</span> : s))}</>;
}

export function Icon({ name, size = 16 }: { name: "star" | "copy" | "check" | "search" | "filter" | "back" | "close" | "more" | "sun" | "moon" | "plus"; size?: number }) {
  const p = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  switch (name) {
    case "star": return <svg {...p}><path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8 6.8 19.6l1-5.8L3.5 9.7l5.9-.8L12 3.5Z" /></svg>;
    case "copy": return <svg {...p}><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h9" /></svg>;
    case "check": return <svg {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>;
    case "search": return <svg {...p}><circle cx="11" cy="11" r="6.5" /><path d="m20 20-3.8-3.8" /></svg>;
    case "filter": return <svg {...p}><path d="M4 6h16M7 12h10M10 18h4" /></svg>;
    case "back": return <svg {...p}><path d="M15 5 8 12l7 7" /></svg>;
    case "close": return <svg {...p}><path d="M6 6l12 12M18 6 6 18" /></svg>;
    case "more": return <svg {...p}><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></svg>;
    case "sun": return <svg {...p}><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" /></svg>;
    case "moon": return <svg {...p}><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5Z" /></svg>;
    case "plus": return <svg {...p}><path d="M12 5v14M5 12h14" /></svg>;
  }
}

export function ModelChip({ model }: { model: string }) { return <span className="chip">{model}</span>; }

/** Modal built on the native <dialog>: focus moves in and is contained, Esc closes, focus returns to the opener. */
export function Dialog({ title, onClose, children, footer, wide }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const closed = useRef(false);
  useEffect(() => {
    const d = ref.current!; if (!d.open) d.showModal();
    return () => { closed.current = true; if (d.open) d.close(); };
  }, []);
  return (
    <dialog ref={ref} className={cx("dlg", wide && "wide")} aria-labelledby={id}
      onClose={() => { if (!closed.current) onClose(); }}
      onMouseDown={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="dlg-in">
        <div className="dlg-head"><h2 id={id}>{title}</h2><button type="button" className="icon-btn" aria-label="Close dialog" onClick={onClose}><Icon name="close" /></button></div>
        <div className="dlg-body">{children}</div>
        {footer && <div className="dlg-foot">{footer}</div>}
      </div>
    </dialog>
  );
}

export function ConfirmDialog({ title, body, action, danger, onYes, onClose }: { title: string; body: string; action: string; danger?: boolean; onYes: () => void; onClose: () => void }) {
  return (
    <Dialog title={title} onClose={onClose} footer={<><button className="btn ghost" onClick={onClose} autoFocus>Cancel</button><button className={cx("btn", danger ? "danger" : "primary")} onClick={() => { onClose(); onYes(); }}>{action}</button></>}>
      <p style={{ margin: 0 }}>{body}</p>
    </Dialog>
  );
}

export type MenuItem = { label: string; href?: string; onSelect?: () => void };
/** Button + menu: Enter/Space/ArrowDown open, arrows/Home/End move, Esc closes and returns focus, outside click or Tab closes. */
export function MenuButton({ label, children, items, className, align = "right" }: { label: string; children: ReactNode; items: MenuItem[]; className?: string; align?: "left" | "right" }) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const id = useId();
  const focusItem = (i: number) => { const els = list.current?.querySelectorAll<HTMLElement>('[role="menuitem"]'); if (els?.length) els[(i + els.length) % els.length].focus(); };
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!btn.current?.contains(e.target as Node) && !list.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", away); return () => document.removeEventListener("mousedown", away);
  }, [open]);
  useEffect(() => { if (open) focusItem(0); }, [open]);
  const onKey = (e: React.KeyboardEvent) => {
    const els = [...(list.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])]; const i = els.indexOf(document.activeElement as HTMLElement);
    if (e.key === "ArrowDown") { e.preventDefault(); focusItem(i + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); focusItem(i - 1); }
    else if (e.key === "Home") { e.preventDefault(); focusItem(0); }
    else if (e.key === "End") { e.preventDefault(); focusItem(-1); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); setOpen(false); btn.current?.focus(); }
    else if (e.key === "Tab") setOpen(false);
  };
  return (
    <div className="menu-wrap">
      <button ref={btn} type="button" className={className ?? "btn"} aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined} aria-label={label}
        onClick={() => setOpen(!open)} onKeyDown={(e) => { if (e.key === "ArrowDown" && !open) { e.preventDefault(); setOpen(true); } }}>{children}</button>
      {open && (
        <div id={id} ref={list} role="menu" aria-label={label} className={cx("menu", align === "left" ? "left" : "right")} onKeyDown={onKey}>
          {items.map((it) => it.href
            ? <a key={it.label} role="menuitem" tabIndex={-1} href={it.href} onClick={() => { setOpen(false); it.onSelect?.(); }}>{it.label}</a>
            : <button key={it.label} role="menuitem" tabIndex={-1} onClick={() => { setOpen(false); btn.current?.focus(); it.onSelect?.(); }}>{it.label}</button>)}
        </div>
      )}
    </div>
  );
}

export function useMedia(query: string): boolean {
  const [m, setM] = useState(false);
  useEffect(() => { const mq = matchMedia(query); const f = () => setM(mq.matches); f(); mq.addEventListener("change", f); return () => mq.removeEventListener("change", f); }, [query]);
  return m;
}
