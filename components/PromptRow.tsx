"use client";
import type { Prompt } from "@/lib/data/types";
import { Icon, ModelChip } from "./ui";

/** One prompt in the list: title and summary lead, with category and model as the only metadata (tags live in the detail pane). The main button opens it; favourite and copy are separate buttons. Only the active row is in the tab order. */
export default function PromptRow({ p, selected, active, copied, setRef, onOpen, onActivate, onCopy, onFavorite }: {
  p: Prompt; selected: boolean; active: boolean; copied: boolean; setRef: (el: HTMLButtonElement | null) => void;
  onOpen: () => void; onActivate: () => void; onCopy: () => void; onFavorite: () => void;
}) {
  const t = active ? 0 : -1;
  return (
    <li className="row" data-selected={selected} data-active={active}>
      <button ref={setRef} type="button" className="row-main" tabIndex={t} aria-current={selected ? "true" : undefined} onClick={onOpen} onFocus={onActivate}>
        <span className="row-title">{p.title}</span>
        <span className="row-desc">{p.description || p.promptText.replace(/\s+/g, " ").slice(0, 140)}</span>
        <span className="row-meta">
          {p.category && <span className="chip strong">{p.category}</span>}
          <ModelChip model={p.recommendedModel} />
          {p.isSeed && <span className="chip dashed">example</span>}
        </span>
      </button>
      <div className="row-actions">
        <button type="button" className="icon-btn" tabIndex={t} aria-pressed={p.favorite} aria-label={`Favorite: ${p.title}`} data-on={p.favorite} onClick={onFavorite}><Icon name="star" /></button>
        <button type="button" className="icon-btn" tabIndex={t} aria-label={`Copy prompt: ${p.title}`} data-on={copied} onClick={onCopy}><Icon name={copied ? "check" : "copy"} /></button>
      </div>
    </li>
  );
}
