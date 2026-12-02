"use client";
import { AiuLogo } from "./AiuLogo";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, copyText } from "@/lib/client";
import { AI_DESTINATIONS } from "@/lib/ai-launch";
import type { Facets, Prompt, PromptInput, SortKey } from "@/lib/data/types";
import ImportDialog from "./ImportDialog";
import PromptDetail from "./PromptDetail";
import PromptForm from "./PromptForm";
import PromptRow from "./PromptRow";
import { ConfirmDialog, Icon, MenuButton, cx, useMedia, type MenuItem } from "./ui";

type View = "all" | "favorites" | "recent";
type Confirm = { title: string; body: string; action: string; danger?: boolean; onYes: () => void };

const FilterItem = ({ on, onClick, children, count, current }: { on: boolean; onClick: () => void; children: React.ReactNode; count?: number; current?: boolean }) => (
  <button type="button" onClick={onClick} className="fitem" aria-pressed={current ? undefined : on} aria-current={current && on ? "page" : undefined} data-on={on}>
    <span className="trunc">{children}</span>{count !== undefined && <span className="num">{count}</span>}
  </button>
);
const Group = ({ title, children }: { title: string; children: React.ReactNode }) => <div className="fgroup"><h2 className="label-sm">{title}</h2>{children}</div>;

export default function Library() {
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [facets, setFacets] = useState<Facets | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [q, setQ] = useState("");
  const [view, setView] = useState<View>("all");
  const [category, setCategory] = useState("");
  const [model, setModel] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [sort, setSort] = useState<SortKey | "">("");
  const [openId, setOpenId] = useState<number | null>(null);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [form, setForm] = useState<{ prompt: Prompt | null } | null>(null);
  const [importing, setImporting] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [toast, setToast] = useState("");
  const [paper, setPaper] = useState(false);
  const [error, setError] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const rows = useRef(new Map<number, HTMLButtonElement>());
  const dirty = useRef(false);
  const kbdInList = useRef(false);
  const [letterKeys, setLetterKeys] = useState(false);
  const seq = useRef(0);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const narrow = useMedia("(max-width: 999px)");

  const load = useCallback(async () => {
    const my = ++seq.current;
    const sp = new URLSearchParams();
    if (q.trim()) sp.set("q", q.trim());
    sp.set("view", view);
    if (category) sp.set("category", category);
    if (model) sp.set("model", model);
    if (sort) sp.set("sort", sort);
    tags.forEach((t) => sp.append("tag", t));
    try {
      const res = await api<{ prompts: Prompt[]; facets: Facets }>(`/api/prompts?${sp}`);
      if (my !== seq.current) return; // a newer keystroke superseded this response
      setPrompts(res.prompts); setFacets(res.facets); setLoaded(true); setError("");
    } catch (e) { if (my === seq.current) setError((e as Error).message); }
  }, [q, view, category, model, tags, sort]);

  useEffect(() => { const t = setTimeout(load, q ? 90 : 0); return () => clearTimeout(t); }, [load, q]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the theme attribute set before hydration
  useEffect(() => { setPaper(document.documentElement.getAttribute("data-theme") === "paper"); }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k" && !document.querySelector("dialog[open]")) { e.preventDefault(); searchRef.current?.focus(); searchRef.current?.select(); }
      else if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey && !document.querySelector("dialog[open]")) { e.preventDefault(); searchRef.current?.focus(); }
    };
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
  }, []);

  // narrow screens: Filters is a panel over the page; the page behind it is inert, focus moves in and returns to the button
  const filtersBtn = useRef<HTMLButtonElement>(null);
  const sideRef = useRef<HTMLElement>(null);
  const modalFilters = filtersOpen && narrow;
  useEffect(() => {
    if (modalFilters) sideRef.current?.querySelector<HTMLElement>("button, [href]")?.focus();
    else if (narrow) { /* returns focus only when it was inside the panel */ if (sideRef.current?.contains(document.activeElement) || document.activeElement === document.body) filtersBtn.current?.focus(); }
  }, [modalFilters, narrow]);
  const inert = modalFilters ? true : undefined;

  const flash = (m: string) => { clearTimeout(toastTimer.current); setToast(m); toastTimer.current = setTimeout(() => setToast(""), 3200); };
  const activeIdx = Math.max(0, prompts.findIndex((p) => p.id === activeId));
  const activePrompt = prompts[activeIdx];
  // wide screens: the detail pane is never empty while there are prompts (the active one is shown); narrow screens show the list first
  const shownId = openId !== null && prompts.some((p) => p.id === openId) ? openId : (!narrow && loaded && !form && prompts.length ? prompts[activeIdx]?.id ?? null : null);
  const open = prompts.find((p) => p.id === shownId) ?? null;

  // Re-sorting moves DOM nodes, which drops focus. If the user was driving the list by keyboard, put it back on the active row.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- reads a per-browser preference after hydration
  useEffect(() => { try { setLetterKeys(localStorage.getItem("pl-letter-keys") === "1"); } catch {} }, []);
  const toggleLetterKeys = (on: boolean) => { setLetterKeys(on); try { localStorage.setItem("pl-letter-keys", on ? "1" : "0"); } catch {} };
  useEffect(() => { const off = () => { kbdInList.current = false; }; document.addEventListener("pointerdown", off); return () => document.removeEventListener("pointerdown", off); }, []);
  useEffect(() => { if (kbdInList.current && document.activeElement === document.body && activePrompt) rows.current.get(activePrompt.id)?.focus(); }, [prompts, activePrompt]);


  /** Run `go` now, or after the user confirms discarding unsaved edits. */
  const guard = (go: () => void) => {
    if (form && dirty.current) setConfirm({ title: "Discard changes?", body: "Your edits to this prompt haven't been saved.", action: "Discard", danger: true, onYes: () => { dirty.current = false; setForm(null); go(); } });
    else go();
  };
  const openPrompt = (id: number) => guard(() => { setForm(null); setOpenId(id); setActiveId(id); });
  const focusList = () => document.getElementById("list")?.focus();
  const focusRow = (id: number | null) => requestAnimationFrame(() => { const el = id !== null ? rows.current.get(id) : undefined; if (el) el.focus(); else focusList(); });

  async function copy(p: Prompt) {
    if (!(await copyText(p.promptText))) return flash("Couldn't access the clipboard");
    setCopiedId(p.id); flash("Prompt copied"); setTimeout(() => setCopiedId((c) => (c === p.id ? null : c)), 1600);
    api(`/api/prompts/${p.id}/use`, { method: "POST" }).then(load).catch(() => {});
  }
  async function launch(p: Prompt, destId: string) {
    const d = AI_DESTINATIONS.find((x) => x.id === destId);
    await copy(p);
    if (d) { window.open(d.url, "_blank", "noopener"); flash(`Prompt copied. Paste it into ${d.label}.`); }
  }
  async function favorite(p: Prompt) {
    setPrompts((ps) => ps.map((x) => (x.id === p.id ? { ...x, favorite: !x.favorite } : x)));
    await api(`/api/prompts/${p.id}/favorite`, { method: "POST", json: { favorite: !p.favorite } });
    load();
  }
  async function save(data: PromptInput) {
    const editing = form?.prompt;
    const saved = editing
      ? await api<Prompt>(`/api/prompts/${editing.id}`, { method: "PUT", json: data })
      : await api<Prompt>("/api/prompts", { method: "POST", json: data });
    dirty.current = false; setForm(null); await load(); setOpenId(saved.id); setActiveId(saved.id); flash(editing ? "Prompt updated" : "Prompt created"); focusRow(saved.id);
  }
  async function remove(p: Prompt) {
    const next = prompts[prompts.findIndex((x) => x.id === p.id) + 1] ?? prompts[prompts.findIndex((x) => x.id === p.id) - 1];
    await api(`/api/prompts/${p.id}`, { method: "DELETE" }); setOpenId(null); setActiveId(next?.id ?? null); await load(); flash("Prompt deleted"); focusRow(next?.id ?? null);
  }
  async function duplicate(p: Prompt) {
    const c = await api<Prompt>(`/api/prompts/${p.id}/duplicate`, { method: "POST" });
    await load(); setOpenId(c.id); setActiveId(c.id); flash("Duplicated");
  }
  function removeExamples() {
    setConfirm({ title: "Remove the example prompts?", body: "Your own prompts are not touched. A backup is saved first.", action: "Remove examples", danger: true, onYes: async () => {
      const r = await api<{ removed: number }>("/api/admin", { method: "POST", json: { action: "remove-examples" } });
      await load(); flash(`Removed ${r.removed} example prompts`);
    } });
  }
  async function backupNow() {
    try { const r = await api<{ backup: string }>("/api/admin", { method: "POST", json: { action: "backup" } }); flash(`Backup saved: ${r.backup.split("/").pop()}`); }
    catch (e) { flash((e as Error).message); }
  }
  function toggleTheme() {
    const next = !paper; setPaper(next);
    if (next) document.documentElement.setAttribute("data-theme", "paper"); else document.documentElement.removeAttribute("data-theme");
    try { localStorage.setItem("theme", next ? "light" : "dark"); } catch {}
  }
  const go = (v: View) => { setView(v); setCategory(""); setFiltersOpen(false); };
  const clearFilters = () => { setQ(""); setCategory(""); setModel(""); setTags([]); setView("all"); };
  const filtered = !!(q || category || model || tags.length || view !== "all");
  const heading = q ? `Results for “${q}”` : view === "favorites" ? "Favorites" : view === "recent" ? "Recently used" : category || "All prompts";

  // roving focus in the list: one tab stop; arrows / j k / Home / End move; c copies, f favorites, e edits the active prompt
  const onListKey = (e: React.KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || !prompts.length) return;
    kbdInList.current = true;
    const move = (i: number) => { e.preventDefault(); const p = prompts[Math.max(0, Math.min(prompts.length - 1, i))]; setActiveId(p.id); rows.current.get(p.id)?.focus(); };
    if (e.key === "ArrowDown" || (letterKeys && e.key === "j")) move(activeIdx + 1);
    else if (e.key === "ArrowUp" || (letterKeys && e.key === "k")) move(activeIdx - 1);
    else if (e.key === "Home") move(0);
    else if (e.key === "End") move(prompts.length - 1);
    else if (letterKeys && e.key === "c" && activePrompt) { e.preventDefault(); copy(activePrompt); }
    else if (letterKeys && e.key === "f" && activePrompt) { e.preventDefault(); favorite(activePrompt); }
    else if (letterKeys && e.key === "e" && activePrompt) { e.preventDefault(); guard(() => { setOpenId(activePrompt.id); setForm({ prompt: activePrompt }); }); }
  };

  const exportItems: MenuItem[] = [
    { label: "Export all: JSON (full backup)", href: "/api/export?format=json" },
    { label: "Export all: CSV", href: "/api/export?format=csv" },
    { label: "Back up now (database copy)", onSelect: backupNow },
  ];
  const moreItems: MenuItem[] = [{ label: "Import…", onSelect: () => setImporting(true) }, ...exportItems, { label: paper ? "Switch to Oracle (dark)" : "Switch to Paper (light)", onSelect: toggleTheme }];
  const pane = form || open ? "detail" : "list";

  return (
    <div className="app" data-pane={pane}>
      <a className="skip" href="#list" onClick={(e) => { e.preventDefault(); if (prompts.length) focusRow(prompts[activeIdx].id); else focusList(); }}>Skip to prompts</a>
      <header className="topbar" inert={inert}>
        <div className="brand uni-brand"><AiuLogo /><span className="brand-name">Jango&apos;s Prompt Library</span></div>
        <div className="search" role="search">
          <Icon name="search" />
          <input ref={searchRef} type="search" aria-label="Search prompts" placeholder="Search prompts" value={q} onChange={(e) => setQ(e.target.value)} />
          {q ? <button type="button" className="icon-btn clear" aria-label="Clear search" onClick={() => { setQ(""); searchRef.current?.focus(); }}><Icon name="close" size={14} /></button> : <kbd aria-hidden="true">/</kbd>}
        </div>
        <button ref={filtersBtn} type="button" className="btn filters-btn" onClick={() => setFiltersOpen(true)} aria-haspopup="dialog"><Icon name="filter" /> Filters</button>
        <div className="actions-top">
          <button type="button" className="btn primary" aria-label="Add prompt" onClick={() => guard(() => { setOpenId(null); setForm({ prompt: null }); })}><Icon name="plus" /><span className="lbl"> Add prompt</span></button>
          <span className="act-desktop">
            <button type="button" className="btn" onClick={() => setImporting(true)}>Import</button>
            <MenuButton label="Export and backup" items={exportItems}>Export ▾</MenuButton>
            <button type="button" className="icon-btn bordered" aria-pressed={paper} aria-label={paper ? "Paper theme on. Switch to Oracle dark" : "Oracle dark theme on. Switch to Paper light"} onClick={toggleTheme}><Icon name={paper ? "sun" : "moon"} /></button>
          </span>
          <span className="act-mobile"><MenuButton label="More actions" items={moreItems} className="icon-btn bordered"><Icon name="more" /></MenuButton></span>
        </div>
      </header>

      <div className="body">
        <div className="scrim" data-open={filtersOpen} onClick={() => setFiltersOpen(false)} aria-hidden="true" />
        <aside ref={sideRef} className="side" data-open={filtersOpen} aria-label="Filters" onKeyDown={(e) => { if (e.key === "Escape") setFiltersOpen(false); }}>
          <div className="side-head"><h2>Filters</h2><button type="button" className="icon-btn" aria-label="Close filters" onClick={() => setFiltersOpen(false)}><Icon name="close" /></button></div>
          <nav aria-label="Library views">
            <Group title="Library">
              <FilterItem on={view === "all" && !category} current onClick={() => go("all")} count={facets?.total}>All prompts</FilterItem>
              <FilterItem on={view === "favorites"} current onClick={() => go("favorites")} count={facets?.favorites}>★ Favorites</FilterItem>
              <FilterItem on={view === "recent"} current onClick={() => go("recent")}>Recent</FilterItem>
            </Group>
          </nav>
          <Group title="Categories">
            {facets?.categories.map((c) => <FilterItem key={c.name} on={category === c.name} onClick={() => { setCategory(category === c.name ? "" : c.name); setFiltersOpen(false); }} count={c.count}>{c.name}</FilterItem>)}
          </Group>
          <Group title="Recommended model">
            {facets?.models.map((m) => <FilterItem key={m.name} on={model.toLowerCase() === m.name.toLowerCase()} onClick={() => { setModel(model.toLowerCase() === m.name.toLowerCase() ? "" : m.name); setFiltersOpen(false); }} count={m.count}>{m.name}</FilterItem>)}
          </Group>
          <Group title="Tags">
            <div className="tagcloud">
              {facets?.tags.map((t) => { const on = tags.includes(t.name); return <button key={t.name} type="button" aria-pressed={on} data-on={on} className="chip filter" onClick={() => setTags(on ? tags.filter((x) => x !== t.name) : [...tags, t.name])}>{t.name}</button>; })}
            </div>
          </Group>
          {facets?.categories.length ? <div className="side-foot"><button type="button" className="linkish" onClick={removeExamples}>Remove example prompts…</button></div> : null}
        </aside>

        <section id="list" className="listpane" aria-label="Prompts" tabIndex={-1} inert={inert}>
          <div className="list-head">
            <div>
              <h1>{heading}</h1>
              <p className="meta" role="status" aria-live="polite">{loaded ? `${prompts.length} prompt${prompts.length === 1 ? "" : "s"}` : "Loading…"}{tags.length > 0 && ` · tagged ${tags.join(", ")}`}</p>
              {filtered && <button type="button" className="linkish" onClick={clearFilters}>Clear filters</button>}
            </div>
            <label className="sortlabel"><span className="sr">Sort</span>
              <select className="input" value={sort} onChange={(e) => setSort(e.target.value as SortKey | "")}>
                <option value="">{q ? "Best match" : "Recently updated"}</option>
                <option value="created">Newest</option>
                <option value="title">Title A–Z</option>
                <option value="used">Most recently used</option>
              </select>
            </label>
          </div>
          {error && <div role="alert" className="banner"><span aria-hidden="true">!</span><div><strong>Couldn&apos;t load the library.</strong><br /><span className="meta">{error}</span></div><button className="btn" onClick={load}>Retry</button></div>}
          {!loaded && !error ? (
            <ul className="rows" aria-busy="true" aria-label="Loading prompts">{Array.from({ length: 7 }, (_, i) => <li key={i} className="row skel"><span /><span /><span /></li>)}</ul>
          ) : loaded && prompts.length === 0 && !error ? (
            <div className="empty">
              <strong>{filtered ? "No prompts match." : "Your library is empty."}</strong>
              <span>{filtered ? "Try different words, or clear the filters." : "Add a prompt or import your existing ones."}</span>
              {filtered ? <button className="btn" onClick={clearFilters}>Clear filters</button> : <span className="row-meta"><button className="btn primary" onClick={() => setForm({ prompt: null })}>Add prompt</button><button className="btn" onClick={() => setImporting(true)}>Import</button></span>}
            </div>
          ) : (
            <ul className="rows" onKeyDown={onListKey}>
              {prompts.map((p) => (
                <PromptRow key={p.id} p={p} selected={p.id === shownId} active={p.id === (prompts[activeIdx]?.id)} copied={copiedId === p.id}
                  setRef={(el) => { if (el) rows.current.set(p.id, el); else rows.current.delete(p.id); }}
                  onOpen={() => openPrompt(p.id)} onActivate={() => setActiveId(p.id)} onCopy={() => copy(p)} onFavorite={() => favorite(p)} />
              ))}
            </ul>
          )}
          <div className="kbd-help meta">
            <p style={{ margin: 0 }}>Keys: <kbd>/</kbd> search · <kbd>↑</kbd><kbd>↓</kbd> <kbd>Home</kbd> <kbd>End</kbd> move · <kbd>Enter</kbd> open{letterKeys && <> · <kbd>c</kbd> copy · <kbd>f</kbd> favorite · <kbd>e</kbd> edit · <kbd>j</kbd><kbd>k</kbd> move</>}</p>
            <label className="kbd-opt"><input type="checkbox" checked={letterKeys} onChange={(e) => toggleLetterKeys(e.target.checked)} /> Single-key shortcuts (c, f, e, j, k)</label>
          </div>
        </section>

        <section className="detailpane" aria-label="Prompt" inert={inert}>
          {form ? (
            <PromptForm key={form.prompt?.id ?? "new"} initial={form.prompt} facets={facets} onDirty={(d) => { dirty.current = d; }}
              onClose={() => guard(() => { setForm(null); focusRow(open?.id ?? activeId); })} onSave={save} />
          ) : open ? (
            <PromptDetail key={open.id} p={open} copied={copiedId === open.id} narrow={narrow}
              onBack={() => { const id = open.id; setOpenId(null); focusRow(id); }}
              onCopy={() => copy(open)} onLaunch={(d) => launch(open, d)} onEdit={() => setForm({ prompt: open })} onDuplicate={() => duplicate(open)} onDelete={() => remove(open)} onFavorite={() => favorite(open)} />
          ) : (
            <div className="detail-empty">{/* eslint-disable-next-line @next/next/no-img-element -- decorative static still, intentionally not optimised */}
            <img className="chrome-deco" src="/art/prompt-library.jpg" alt="" width={200} height={200} /><strong>Select a prompt</strong><span>Open one from the list to read, copy or edit it.</span></div>
          )}
        </section>
      </div>

      {importing && <ImportDialog onClose={() => setImporting(false)} onDone={(m) => { setImporting(false); load(); flash(m); }} />}
      {confirm && <ConfirmDialog {...confirm} onClose={() => setConfirm(null)} />}
      <div className={cx("toast", !!toast && "on")} role="status" aria-live="polite">{toast}</div>
    </div>
  );
}
