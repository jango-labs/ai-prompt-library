"use client";
import { useEffect, useRef, useState } from "react";
import type { Prompt } from "@/lib/data/types";
import { AI_DESTINATIONS } from "@/lib/ai-launch";
import { Highlighted, Icon, ModelChip, cx, variablesIn } from "./ui";

export default function PromptDetail({ p, copied, narrow, onBack, onCopy, onLaunch, onEdit, onDuplicate, onDelete, onFavorite }: {
  p: Prompt; copied: boolean; narrow: boolean; onBack: () => void; onCopy: () => void; onLaunch: (id: string) => void;
  onEdit: () => void; onDuplicate: () => void; onDelete: () => void; onFavorite: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const head = useRef<HTMLHeadingElement>(null);
  const vars = variablesIn(p.promptText);
  useEffect(() => { if (narrow) head.current?.focus(); }, [narrow, p.id]);
  return (
    <article className="detail" aria-labelledby="detail-title">
      <div className="detail-top">
        {narrow && <button type="button" className="btn ghost" onClick={onBack}><Icon name="back" /> All prompts</button>}
        <span className="grow" />
        <button type="button" className="icon-btn" aria-pressed={p.favorite} aria-label={p.favorite ? "Remove from favorites" : "Add to favorites"} data-on={p.favorite} onClick={onFavorite}><Icon name="star" size={18} /></button>
      </div>
      <header className="detail-head">
        <div className="row-meta">
          {p.category && <span className="chip strong">{p.category}{p.subcategory && ` › ${p.subcategory}`}</span>}
          <ModelChip model={p.recommendedModel} />
          {p.isSeed && <span className="chip dashed">example</span>}
        </div>
        <h2 id="detail-title" ref={head} tabIndex={-1}>{p.title}</h2>
        {p.description && <p className="lead">{p.description}</p>}
      </header>

      <div className="actions">
        <button type="button" className={cx("btn", copied ? "ok" : "primary")} onClick={onCopy}><Icon name={copied ? "check" : "copy"} /> {copied ? "Copied" : "Copy prompt"}</button>
        <span className="sep-label" id="launch-label">Copy &amp; open</span>
        <span role="group" aria-labelledby="launch-label" className="group">{AI_DESTINATIONS.map((d) => <button key={d.id} type="button" className="btn ghost" onClick={() => onLaunch(d.id)}>{d.label} ↗</button>)}</span>
      </div>

      <section aria-label="Prompt text">
        <pre className="prompt-text"><Highlighted text={p.promptText} /></pre>
        {vars.length > 0 && <p className="meta"><span className="label-sm">{vars.length} variable{vars.length === 1 ? "" : "s"}</span> {vars.map((v) => <span key={v} className="var">{v}</span>)}</p>}
      </section>

      {p.tags.length > 0 && <div className="row-meta tags">{p.tags.map((t) => <span key={t} className="tag">#{t}</span>)}</div>}
      {p.notes && <section className="notes"><h3 className="label-sm">Notes</h3><p>{p.notes}</p></section>}
      <p className="meta">Used {p.usageCount} time{p.usageCount === 1 ? "" : "s"}{p.lastUsedAt && ` · last ${new Date(p.lastUsedAt).toLocaleDateString()}`} · Updated {new Date(p.updatedAt).toLocaleDateString()}{p.source && ` · Source: ${p.source}`}</p>

      <div className="detail-foot">
        <button type="button" className="btn" onClick={onEdit}>Edit</button>
        <button type="button" className="btn" onClick={onDuplicate}>Duplicate</button>
        <span className="grow" />
        {confirming ? (
          <span role="alert" className="confirm-inline">
            <span>Delete permanently?</span>
            <button type="button" className="btn danger" onClick={onDelete}>Yes, delete</button>
            <button type="button" className="btn ghost" onClick={() => setConfirming(false)} autoFocus>Cancel</button>
          </span>
        ) : <button type="button" className="btn danger" onClick={() => setConfirming(true)}>Delete…</button>}
      </div>
    </article>
  );
}
