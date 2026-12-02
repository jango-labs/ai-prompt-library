"use client";
import { useRef, useState } from "react";
import { api } from "@/lib/client";
import type { ParsedRecord } from "@/lib/data/importexport";
import { Dialog } from "./ui";

const TEMPLATE_JSON = JSON.stringify([{ title: "Example title", prompt_text: "The full prompt goes here…", description: "One-line summary", category: "Research", subcategory: "", tags: ["example", "template"], recommended_model: "Any", notes: "" }], null, 2);
const TEMPLATE_CSV = "title,prompt_text,description,category,subcategory,tags,recommended_model,notes\r\n\"Example title\",\"The full prompt goes here\",\"One-line summary\",Research,,\"example; template\",Any,\r\n";

function download(name: string, text: string, type: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; a.click(); URL.revokeObjectURL(a.href);
}

export default function ImportDialog({ onClose, onDone }: { onClose: () => void; onDone: (msg: string) => void }) {
  const [records, setRecords] = useState<ParsedRecord[] | null>(null);
  const [fileName, setFileName] = useState("");
  const [skipDup, setSkipDup] = useState(true);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function pick(file: File) {
    setErr(""); setRecords(null); setFileName(file.name);
    const res = await api<{ records: ParsedRecord[]; error?: string }>("/api/import/preview", { method: "POST", json: { filename: file.name, content: await file.text() } });
    if (res.error) setErr(res.error); else setRecords(res.records);
  }

  const ok = records?.filter((r) => r.status === "ok") ?? [];
  const dups = records?.filter((r) => r.status === "duplicate") ?? [];
  const bad = records?.filter((r) => r.status === "invalid") ?? [];
  const toImport = [...ok, ...(skipDup ? [] : dups)];

  async function commit() {
    setBusy(true); setErr("");
    try {
      const r = await api<{ imported: number; failed: number }>("/api/import/commit", { method: "POST", json: { records: toImport.map((x) => x.record) } });
      onDone(`Imported ${r.imported} prompt${r.imported === 1 ? "" : "s"}${r.failed ? ` (${r.failed} skipped)` : ""}`);
    } catch (e) { setErr((e as Error).message); setBusy(false); }
  }

  return (
    <Dialog title="Import prompts" onClose={onClose} wide footer={<>
      <span className="meta grow">A backup of your library is saved automatically before importing.</span>
      <button className="btn ghost" onClick={onClose}>Cancel</button>
      <button className="btn primary" disabled={!toImport.length || busy} onClick={commit}>{busy ? "Importing…" : `Import ${toImport.length} prompt${toImport.length === 1 ? "" : "s"}`}</button>
    </>}>
      <div className="drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) pick(f); }}>
        <input ref={fileRef} id="import-file" type="file" accept=".json,.csv" className="sr" aria-label="Choose a .json or .csv file to import" tabIndex={-1} onChange={(e) => { const f = e.target.files?.[0]; if (f) pick(f); }} />
        <button type="button" className="btn" onClick={() => fileRef.current?.click()}>Choose a .json or .csv file</button>
        <span>{fileName ? <strong>{fileName}</strong> : "or drop it here"}</span>
      </div>
      <p className="meta">Need a template?{" "}
        <button type="button" className="linkish" onClick={() => download("prompt-import-template.json", TEMPLATE_JSON, "application/json")}>JSON template</button>{" · "}
        <button type="button" className="linkish" onClick={() => download("prompt-import-template.csv", TEMPLATE_CSV, "text/csv")}>CSV template</button></p>
      {err && <p role="alert" className="err">✕ {err}</p>}
      {records && (
        <>
          <p className="row-meta" role="status"><span className="status ok">✓ {ok.length} ready</span><span className="status warn">△ {dups.length} likely duplicates</span><span className="status danger">! {bad.length} invalid</span></p>
          <div className="table-wrap">
            <table>
              <caption className="sr">Import preview</caption>
              <thead><tr><th scope="col">#</th><th scope="col">Title</th><th scope="col">Category</th><th scope="col">Status</th></tr></thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.row}>
                    <td className="num">{r.row}</td>
                    <td className="trunc" title={r.record?.title}>{r.record?.title ?? "—"}</td>
                    <td>{r.record?.category || "—"}</td>
                    <td>{r.status === "ok" ? <span className="status ok">✓ Ready</span> : r.status === "duplicate" ? <span className="status warn">△ Duplicate of {r.duplicateOf}</span> : <span className="status danger">! {r.problem}</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {dups.length > 0 && <label className="check"><input type="checkbox" checked={skipDup} onChange={(e) => setSkipDup(e.target.checked)} /> Skip likely duplicates</label>}
        </>
      )}
    </Dialog>
  );
}
