import { useState } from "react";
import { Answer, Sources } from "./Workspace";
import sample from "../demo/cortex-notes.txt?raw";
import { createDocument, DEMO_MAX_BYTES, DEMO_MAX_FILES, evidenceAnswer, searchDocuments, summarySources } from "../demo/retrieval";
import "./workspace.css";

const TABS = ["Ask Cortex", "Search", "Documents", "History"];
const REPO = "https://github.com/rishikaguduri/cortex-ai-os";

function demoResult(question, sources, start, summary = false) {
  return {
    id: crypto.randomUUID(),
    question,
    answer: evidenceAnswer(question, sources, summary),
    sources,
    mode: sources.length ? "extractive" : "no-evidence",
    elapsed_ms: Math.round(performance.now() - start),
    created_at: new Date().toISOString(),
  };
}

function summarizeDocument(document) {
  const start = performance.now();
  return demoResult("Summarize " + document.name, summarySources(document), start, true);
}

export default function DemoWorkspace() {
  const [documents, setDocuments] = useState(() => [createDocument("cortex-notes.txt", sample, "sample")]);
  const [tab, setTab] = useState("Ask Cortex");
  const [selected, setSelected] = useState("");
  const [query, setQuery] = useState("How does Cortex retrieve evidence?");
  const [result, setResult] = useState(null);
  const [search, setSearch] = useState(null);
  const [history, setHistory] = useState([]);
  const [file, setFile] = useState(null);
  const [fileKey, setFileKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  function remember(answer) {
    setResult(answer);
    setHistory(items => [answer, ...items].slice(0, 20));
  }

  function submit(event) {
    event.preventDefault();
    if (!query.trim()) return;
    const start = performance.now();
    const sources = searchDocuments(documents, query, selected);
    if (tab === "Search") {
      setSearch({ sources, elapsed_ms: Math.round(performance.now() - start) });
    } else {
      remember(demoResult(query.trim(), sources, start));
    }
  }

  async function add(event) {
    event.preventDefault();
    if (!file) return;
    setError("");
    setNotice("");
    setBusy(true);
    try {
      if (!/\.(txt|md|csv)$/i.test(file.name)) throw new Error("The browser demo supports TXT, Markdown and CSV. Use the full app for PDF and DOCX.");
      if (file.size > DEMO_MAX_BYTES) throw new Error("Choose a file smaller than 1 MB.");
      if (documents.length >= DEMO_MAX_FILES) throw new Error("Remove a document before adding more files.");
      const text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
      if (documents.some(document => document.text === text.trim())) throw new Error("This content is already indexed.");
      const document = createDocument(file.name, text, crypto.randomUUID());
      setDocuments(items => [...items, document]);
      setFile(null);
      setFileKey(key => key + 1);
      setNotice(`${document.name} indexed into ${document.chunks.length} excerpts in this browser.`);
    } catch (err) {
      setError(err instanceof TypeError ? "Could not decode this file as UTF-8 text." : err.message);
    } finally {
      setBusy(false);
    }
  }

  function summarize(document) {
    remember(summarizeDocument(document));
    setTab("Ask Cortex");
  }

  function remove(documentId) {
    setDocuments(items => items.filter(item => item.id !== documentId));
    if (selected === documentId) setSelected("");
    setResult(null);
    setSearch(null);
    setNotice("Document removed from the browser demo.");
  }

  function restoreSample() {
    if (!documents.some(item => item.id === "sample")) {
      setDocuments(items => [...items, createDocument("cortex-notes.txt", sample, "sample")]);
    }
  }

  const metrics = [
    ["Documents", documents.length],
    ["Indexed excerpts", documents.reduce((total, doc) => total + doc.chunks.length, 0)],
    ["Saved answers", history.length],
    ["Avg. answer time", history.length ? `${Math.round(history.reduce((total, item) => total + item.elapsed_ms, 0) / history.length)} ms` : "—"],
  ];

  return (
    <div className="cx-app">
      <aside className="cx-sidebar">
        <a href="#" className="cx-brand">◈ Cortex<span>AI OS</span></a>
        <p className="cx-eyebrow cx-side-heading">Demo workspace</p>
        <nav aria-label="Workspace">
          {TABS.map((item, index) => (
            <button className={item === tab ? "cx-nav cx-active" : "cx-nav"} key={item} disabled={busy}
              onClick={() => { setTab(item); setError(""); setNotice(""); }}>
              <span aria-hidden="true">{["✧", "⌕", "▤", "◷"][index]}</span>{item}
            </button>
          ))}
        </nav>
        <div className="cx-side-bottom">
          <p className="cx-muted cx-small">No sign-in required</p>
          <a className="cx-secondary" href={REPO}>Full project on GitHub</a>
        </div>
      </aside>
      <main className="cx-main">
        <header className="cx-header">
          <div><p className="cx-eyebrow">Cortex AI OS · public demo</p><h1>{tab}</h1></div>
          <div className="cx-pills"><span className="cx-pill"><span className="cx-dot"/> Browser-only</span><span className="cx-pill">Local vector search</span></div>
        </header>
        <section className="cx-metrics" aria-label="Workspace statistics">
          {metrics.map(([label, value]) => <div className="cx-metric" key={label}><p>{label}</p><strong>{value}</strong></div>)}
        </section>
        <p className="cx-mode-note">This interactive demo runs entirely in your browser. Try the included sample or add UTF-8 text files. It returns source evidence, not LLM-generated answers, and resets on refresh. The full FastAPI application supports authentication, PDF/DOCX, persistent databases and configurable AI models.</p>
        {notice && <p className="cx-notice" role="status">{notice}</p>}
        {error && <p className="cx-error" role="alert">{error}</p>}
        {(tab === "Ask Cortex" || tab === "Search") && <>
          <section className="cx-panel cx-query">
            <h2>{tab === "Ask Cortex" ? "Ask your knowledge base" : "Search your indexed documents"}</h2>
            <p className="cx-muted">{tab === "Ask Cortex" ? "Retrieve an evidence-backed excerpt and its source." : "Find related passages ranked by vector similarity."}</p>
            {!documents.length ? <div className="cx-empty"><p>No files are indexed.</p><button className="cx-primary" onClick={() => setTab("Documents")}>Add a document</button></div> :
              <form onSubmit={submit} className="cx-form">
                <label>Knowledge source<select value={selected} onChange={e => setSelected(e.target.value)}>
                  <option value="">All indexed documents</option>
                  {documents.map(doc => <option key={doc.id} value={doc.id}>{doc.name}</option>)}
                </select></label>
                <label>{tab === "Ask Cortex" ? "Question" : "Search query"}
                  <textarea rows={3} required value={query} onChange={e => setQuery(e.target.value)} maxLength={2000} placeholder="Ask about the included sample…"/>
                </label>
                <button className="cx-primary" disabled={!query.trim()}>{tab === "Ask Cortex" ? "Ask Cortex" : "Search documents"}</button>
              </form>}
          </section>
          {tab === "Ask Cortex" && result && <Answer result={result}/>}
          {tab === "Search" && search && <section className="cx-panel"><h2>{search.sources.length} matching excerpts</h2>
            <p className="cx-muted">Retrieved in {search.elapsed_ms} ms</p>
            {search.sources.length ? <Sources sources={search.sources}/> : <p className="cx-empty">No matching excerpts. Try a different search.</p>}
          </section>}
        </>}
        {tab === "Documents" && <>
          <section className="cx-panel">
            <h2>Add knowledge</h2>
            <p className="cx-muted">TXT, Markdown or CSV up to 1 MB. Content stays in this browser session.</p>
            <form onSubmit={add} className="cx-upload">
              <label className="cx-file-label"><span className="cx-eyebrow">Select a document</span>
                <input key={fileKey} type="file" accept=".txt,.md,.csv" disabled={busy} onChange={e => setFile(e.target.files?.[0] || null)}/>
              </label>
              <button className="cx-primary" disabled={!file || busy}>{busy ? "Indexing…" : "Index document"}</button>
            </form>
          </section>
          <section className="cx-panel">
            <div className="cx-section-head"><div><h2>Document library ({documents.length})</h2><p className="cx-muted">Temporary demo files</p></div>
              {!documents.some(doc => doc.id === "sample") && <button className="cx-secondary" disabled={documents.length >= DEMO_MAX_FILES} onClick={restoreSample}>Restore sample</button>}
            </div>
            {!documents.length && <p className="cx-empty">Add a text document or restore the sample.</p>}
            {documents.map(doc => <div className="cx-doc" key={doc.id}>
              <div className="cx-doc-info"><span className="cx-doc-icon" aria-hidden="true">▤</span><div><h3>{doc.name}</h3><p className="cx-small cx-muted">{doc.chunks.length} excerpts · indexed locally</p></div></div>
              <div className="cx-actions"><button className="cx-secondary" onClick={() => summarize(doc)}>Summarize</button><button className="cx-danger" onClick={() => remove(doc.id)}>Delete</button></div>
            </div>)}
          </section>
        </>}
        {tab === "History" && <section className="cx-panel">
          <div className="cx-section-head"><div><h2>Demo research history</h2><p className="cx-muted">Saved for this session only.</p></div>
            <button className="cx-danger" disabled={!history.length} onClick={() => { setHistory([]); setResult(null); }}>Clear history</button></div>
          {history.length ? history.map(item => <Answer key={item.id} result={item}/>) : <p className="cx-empty">Your answers and summaries will appear here.</p>}
        </section>}
        <footer className="cx-workspace-footer"><a href={REPO + "#quick-start-with-docker"}>Run the full-stack application</a><span>Verify answers against the provided text excerpts.</span></footer>
      </main>
    </div>
  );
}
