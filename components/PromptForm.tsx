"use client";
import { useEffect, useId, useRef, useState } from "react";
import type { Facets, Prompt, PromptInput } from "@/lib/data/types";
import { variablesIn } from "./ui";

const MODELS = ["Any", "Claude", "ChatGPT", "Gemini"];

export default function PromptForm({ initial, facets, onClose, onSave, onDirty }: {
  initial: Prompt | null; facets: Facets | null; onClose: () => void; onSave: (data: PromptInput) => Promise<void>; onDirty: (d: boolean) => void;
}) {
  const start = {
    title: initial?.title ?? "", promptText: initial?.promptText ?? "", description: initial?.description ?? "",
    category: initial?.category ?? "", subcategory: initial?.subcategory ?? "", tags: (initial?.tags ?? []).join(", "),
    recommendedModel: initial?.recommendedModel ?? "Any", source: initial?.source ?? "", notes: initial?.notes ?? "",
  };
  const [f, setF] = useState(start);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [bad, setBad] = useState<{ title?: boolean; promptText?: boolean }>({});
  const id = useId();
  const initialJson = useRef(JSON.stringify(start));
  const title = useRef<HTMLInputElement>(null);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const models = [...new Set([...MODELS, ...(facets?.models.map((m) => m.name) ?? [])])];
  const vars = variablesIn(f.promptText);
  useEffect(() => { onDirty(JSON.stringify(f) !== initialJson.current); }, [f, onDirty]);
  useEffect(() => { title.current?.focus(); return () => onDirty(false); }, [onDirty]);

  async function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const b = { title: !f.title.trim(), promptText: !f.promptText.trim() };
    setBad(b);
    if (b.title || b.promptText) { setErr("Title and prompt text are required."); (b.title ? title.current : document.getElementById(`${id}-text`))?.focus(); return; }
    setBusy(true); setErr("");
    try { await onSave({ ...f, tags: f.tags.split(/[,;]/).map((t) => t.trim()).filter(Boolean) }); }
    catch (e2) { setErr((e2 as Error).message); setBusy(false); }
  }

  return (
    <form className="editor" onSubmit={submit} onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") { e.preventDefault(); submit(); } }} aria-labelledby={`${id}-h`} noValidate>
      <div className="detail-top"><h2 id={`${id}-h`} className="editor-title">{initial ? "Edit prompt" : "New prompt"}</h2><span className="grow" /><span className="meta">⌘/Ctrl + Enter to save</span></div>
      <div className="fields">
        <div className="field wide"><label htmlFor={`${id}-title`}>Title <span className="req">required</span></label><input id={`${id}-title`} ref={title} className="input" value={f.title} onChange={set("title")} aria-invalid={bad.title || undefined} aria-describedby={bad.title ? `${id}-err` : undefined} /></div>
        <div className="field wide"><label htmlFor={`${id}-desc`}>Description <span className="hint">one line, shown in the list</span></label><input id={`${id}-desc`} className="input" value={f.description} onChange={set("description")} /></div>
        <div className="field wide"><label htmlFor={`${id}-text`}>Prompt <span className="req">required</span></label>
          <textarea id={`${id}-text`} className="input area" value={f.promptText} onChange={set("promptText")} aria-invalid={bad.promptText || undefined} aria-describedby={`${id}-vars${bad.promptText ? ` ${id}-err` : ""}`} spellCheck={false} />
          <p id={`${id}-vars`} className="meta" aria-live="polite">{vars.length ? <>{vars.length} variable{vars.length === 1 ? "" : "s"}: {vars.map((v) => <span key={v} className="var">{v}</span>)}</> : "Variables like {{topic}} or [NAME] are highlighted when you read the prompt."}</p></div>
        <div className="field"><label htmlFor={`${id}-cat`}>Category</label><input id={`${id}-cat`} className="input" list={`${id}-cats`} value={f.category} onChange={set("category")} /><datalist id={`${id}-cats`}>{facets?.categories.map((c) => <option key={c.name} value={c.name} />)}</datalist></div>
        <div className="field"><label htmlFor={`${id}-sub`}>Subcategory</label><input id={`${id}-sub`} className="input" value={f.subcategory} onChange={set("subcategory")} /></div>
        <div className="field"><label htmlFor={`${id}-tags`}>Tags <span className="hint">comma separated</span></label><input id={`${id}-tags`} className="input" value={f.tags} onChange={set("tags")} placeholder="rfp, compliance, federal" /></div>
        <div className="field"><label htmlFor={`${id}-model`}>Recommended model</label><input id={`${id}-model`} className="input" list={`${id}-models`} value={f.recommendedModel} onChange={set("recommendedModel")} /><datalist id={`${id}-models`}>{models.map((m) => <option key={m} value={m} />)}</datalist></div>
        <div className="field"><label htmlFor={`${id}-src`}>Source</label><input id={`${id}-src`} className="input" value={f.source} onChange={set("source")} /></div>
        <div className="field"><label htmlFor={`${id}-notes`}>Notes</label><input id={`${id}-notes`} className="input" value={f.notes} onChange={set("notes")} /></div>
      </div>
      <div className="detail-foot">
        <span id={`${id}-err`} role="alert" className="err">{err && <>✕ {err}</>}</span>
        <span className="grow" />
        <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
        <button className="btn primary" disabled={busy}>{busy ? "Saving…" : "Save prompt"}</button>
      </div>
    </form>
  );
}
