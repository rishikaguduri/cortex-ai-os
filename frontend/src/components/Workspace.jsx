import { useEffect, useState } from "react";
import { api, getToken, setToken } from "../services/api";
import "./workspace.css";

const tabs = ["Ask Cortex", "Search", "Documents", "History"];
const acceptedFiles = ".pdf,.docx,.txt,.md,.csv";

function Account({ onLogin }) {
  const [register, setRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await api(register ? "/auth/register" : "/auth/login", {
        method: "POST", body: JSON.stringify({ email, password }),
      });
      setToken(result.token);
      onLogin(result.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="cx-auth">
      <a className="cx-brand" href="#">◈ Cortex<span>AI OS</span></a>
      <section className="cx-auth-card">
        <p className="cx-eyebrow">Knowledge workspace</p>
        <h1>{register ? "Create your workspace" : "Welcome back"}</h1>
        <p className="cx-muted">Sign in to your private document library and research history.</p>
        <form onSubmit={submit} className="cx-form">
          <label>Email<input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required maxLength={254}/></label>
          <label>Password<input type="password" autoComplete={register ? "new-password" : "current-password"} value={password} onChange={e => setPassword(e.target.value)} minLength={8} maxLength={128} required /></label>
          {error && <p role="alert" className="cx-error">{error}</p>}
          <button className="cx-primary" disabled={busy}>{busy ? "Please wait…" : register ? "Create account" : "Sign in"}</button>
        </form>
        <button className="cx-link" onClick={() => { setRegister(!register); setError(""); }}>
          {register ? "Already have an account? Sign in" : "New to Cortex? Create an account"}
        </button>
      </section>
    </main>
  );
}

function Sources({ sources = [] }) {
  if (!sources.length) return null;
  return (
    <section className="cx-sources">
      <h3>Evidence</h3>
      {sources.map((source, index) => (
        <details key={`${source.document_id}-${source.chunk}-${index}`} className="cx-source">
          <summary>
            <span className="cx-source-number">[{index + 1}]</span>
            <span className="cx-source-name">{source.name} <small>· excerpt {source.chunk}</small></span>
            {source.score != null && <span className="cx-score">{source.score.toFixed(2)}</span>}
          </summary>
          <p>{source.text}</p>
        </details>
      ))}
      <p className="cx-muted cx-small">Scores are vector similarity, not probabilities or verified accuracy.</p>
    </section>
  );
}

function Answer({ result }) {
  const modes = { generated: "Model-generated · verify citations", extractive: "Local evidence excerpts", "no-evidence": "No evidence" };
  return (
    <article className="cx-answer">
      <div className="cx-answer-top">
        <span className="cx-pill">{modes[result.mode] || result.mode}</span>
        <span className="cx-muted cx-small">{result.elapsed_ms} ms</span>
      </div>
      <h3>{result.question}</h3>
      <p className="cx-answer-text">{result.answer}</p>
      <Sources sources={result.sources}/>
    </article>
  );
}

function Dashboard({ user, onLogout, initialHealth }) {
  const [tab, setTab] = useState("Ask Cortex");
  const [documents, setDocuments] = useState([]);
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState({});
  const [health, setHealth] = useState(initialHealth);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("");
  const [answer, setAnswer] = useState(null);
  const [searchResult, setSearchResult] = useState(null);
  const [file, setFile] = useState(null);
  const [fileKey, setFileKey] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState("");

  async function refresh() {
    const [docs, items, summary, status] = await Promise.all([
      api("/documents"), api("/history"), api("/stats"), api("/health"),
    ]);
    setDocuments(docs);
    setHistory(items);
    setStats(summary);
    setHealth(status);
    setSelected(value => docs.some(doc => doc.id === value && doc.indexed) ? value : "");
  }

  useEffect(() => {
    let active = true;
    Promise.all([api("/documents"), api("/history"), api("/stats"), api("/health")])
      .then(([docs, items, summary, status]) => {
        if (active) { setDocuments(docs); setHistory(items); setStats(summary); setHealth(status); }
      })
      .catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, []);

  async function run(label, action) {
    setBusy(label);
    setError("");
    setNotice("");
    try { await action(); }
    catch (err) { setError(err.message); }
    finally { setBusy(""); }
  }

  async function upload(event) {
    event.preventDefault();
    if (!file) return;
    await run("Indexing document…", async () => {
      const form = new FormData();
      form.append("file", file);
      const result = await api("/documents", { method: "POST", body: form });
      setFile(null);
      setFileKey(key => key + 1);
      await refresh();
      setNotice(`${result.name} indexed into ${result.chunk_count} excerpts.`);
    });
  }

  async function submit(event) {
    event.preventDefault();
    const text = query.trim();
    if (!text) return;
    const isSearch = tab === "Search";
    await run(isSearch ? "Searching…" : "Retrieving evidence…", async () => {
      const result = await api(isSearch ? "/search" : "/ask", {
        method: "POST",
        body: JSON.stringify({ query: text, document_id: selected || null }),
      });
      if (isSearch) setSearchResult(result);
      else { setAnswer(result); await refresh(); }
    });
  }

  function summarize(doc) {
    run("Summarizing document…", async () => {
      const result = await api(`/documents/${doc.id}/summary`, { method: "POST" });
      setAnswer(result);
      setTab("Ask Cortex");
      await refresh();
    });
  }

  function remove(doc) {
    if (!window.confirm(`Delete ${doc.name} from the index? Existing research history will remain until cleared.`)) return;
    run("Removing document…", async () => {
      await api(`/documents/${doc.id}`, { method: "DELETE" });
      if (selected === doc.id) setSelected("");
      setSearchResult(null);
      setAnswer(null);
      await refresh();
      setNotice("Document deleted.");
    });
  }

  function clearHistory() {
    if (!window.confirm("Delete your saved research history?")) return;
    run("Clearing history…", async () => {
      await api("/history", { method: "DELETE" });
      setAnswer(null);
      await refresh();
      setNotice("History cleared.");
    });
  }

  async function logout() {
    try { await api("/auth/logout", { method: "POST" }); }
    finally { setToken(null); onLogout(); }
  }

  const visual = [
    ["Documents", stats.documents ?? "—"],
    ["Indexed excerpts", stats.chunks ?? "—"],
    ["Saved answers", stats.queries ?? "—"],
    ["Avg. answer time", stats.average_ms != null ? `${stats.average_ms} ms` : "—"],
  ];

  return (
    <div className="cx-app">
      <aside className="cx-sidebar">
        <a href="#" className="cx-brand">◈ Cortex<span>AI OS</span></a>
        <p className="cx-eyebrow cx-side-heading">Workspace</p>
        <nav aria-label="Workspace">
          {tabs.map((item, index) => (
            <button key={item} className={tab === item ? "cx-nav cx-active" : "cx-nav"} disabled={!!busy}
              onClick={() => { setTab(item); setError(""); setNotice(""); }}>
              <span aria-hidden="true">{["✧", "⌕", "▤", "◷"][index]}</span>{item}
            </button>
          ))}
        </nav>
        <div className="cx-side-bottom">
          <p className="cx-muted cx-small">Signed in as</p><p className="cx-email">{user.email}</p>
          <button className="cx-secondary" onClick={logout}>Sign out</button>
        </div>
      </aside>
      <main className="cx-main">
        <header className="cx-header">
          <div><p className="cx-eyebrow">Your knowledge, connected</p><h1>{tab}</h1></div>
          <div className="cx-pills">
            {health && <><span className="cx-pill"><span className="cx-dot"/> {health.database}</span>
            <span className="cx-pill">{health.retrieval === "semantic" ? "Semantic model configured" : "Local vector search"}</span></>}
          </div>
        </header>
        <section className="cx-metrics" aria-label="Workspace statistics">
          {visual.map(([label, value]) => <div className="cx-metric" key={label}><p>{label}</p><strong>{value}</strong></div>)}
        </section>
        {error && <div role="alert" className="cx-error">{error}</div>}
        {notice && <div role="status" className="cx-notice">{notice}</div>}
        {busy && <p className="cx-muted" role="status">{busy}</p>}
        {health?.answer_mode === "extractive" && <p className="cx-mode-note">Local mode: Cortex retrieves matching passages without sending your documents to a model provider. Configure a chat and embedding model for generated, semantic answers.</p>}
        {(tab === "Ask Cortex" || tab === "Search") && (
          <>
            <section className="cx-panel cx-query">
              <h2>{tab === "Ask Cortex" ? "Ask your knowledge base" : "Search your indexed documents"}</h2>
              <p className="cx-muted">{tab === "Ask Cortex" ? "Get an evidence-backed answer with its source excerpts." : "Find relevant excerpts ranked by vector similarity."}</p>
              {documents.length === 0 ? (
                <div className="cx-empty"><p>No documents yet. Add a file to start researching.</p>
                  <button className="cx-primary" onClick={() => setTab("Documents")}>Upload a document</button></div>
              ) : (
                <form onSubmit={submit} className="cx-form">
                  <label>Knowledge source<select value={selected} onChange={e => setSelected(e.target.value)} disabled={!!busy}>
                    <option value="">All indexed documents</option>
                    {documents.filter(doc => doc.indexed).map(doc => <option key={doc.id} value={doc.id}>{doc.name}</option>)}
                  </select></label>
                  <label>{tab === "Ask Cortex" ? "Question" : "Search query"}
                    <textarea rows={3} value={query} onChange={e => setQuery(e.target.value)} required maxLength={2000}
                      placeholder={tab === "Ask Cortex" ? "What are the key findings in these documents?" : "Enter a topic or phrase…"} disabled={!!busy}/>
                  </label>
                  <button className="cx-primary" disabled={!!busy || !query.trim()}>{tab === "Search" ? "Search documents" : "Ask Cortex"} <span aria-hidden="true">↗</span></button>
                </form>
              )}
            </section>
            {tab === "Ask Cortex" && answer && <Answer result={answer}/>}
            {tab === "Search" && searchResult && <section className="cx-panel"><h2>{searchResult.sources.length} matching excerpts</h2>
              <p className="cx-muted">Retrieved in {searchResult.elapsed_ms} ms</p>
              {!searchResult.sources.length ? <p className="cx-empty">No matching excerpts. Try another query.</p> : <Sources sources={searchResult.sources}/>}
            </section>}
          </>
        )}
        {tab === "Documents" && (
          <>
            <section className="cx-panel">
              <h2>Add knowledge</h2><p className="cx-muted">PDF, DOCX, TXT, Markdown or CSV. Up to 10 MB per file; scanned PDFs need OCR first.</p>
              <form onSubmit={upload} className="cx-upload">
                <label className="cx-file-label"><span className="cx-eyebrow">Select a document</span>
                  <input key={fileKey} type="file" accept={acceptedFiles} onChange={e => setFile(e.target.files?.[0] || null)} disabled={!!busy}/>
                </label>
                <button className="cx-primary" disabled={!file || !!busy}>Index document</button>
              </form>
            </section>
            <section className="cx-panel">
              <h2>Document library <span className="cx-muted cx-small">({documents.length})</span></h2>
              {!documents.length && <p className="cx-empty">Your library is empty.</p>}
              {documents.map(doc => <div className="cx-doc" key={doc.id}>
                <div className="cx-doc-info"><span className="cx-doc-icon" aria-hidden="true">▤</span><div>
                  <h3>{doc.name}</h3><p className="cx-muted cx-small">{doc.chunk_count} excerpts · {new Date(doc.created_at).toLocaleDateString()} · {doc.indexed ? "Indexed" : "Re-upload for current model"}</p></div></div>
                <div className="cx-actions"><button className="cx-secondary" disabled={!doc.indexed || !!busy} onClick={() => summarize(doc)}>Summarize</button>
                  <button className="cx-danger" disabled={!!busy} onClick={() => remove(doc)}>Delete</button></div>
              </div>)}
            </section>
          </>
        )}
        {tab === "History" && (
          <section className="cx-panel">
            <div className="cx-section-head"><div><h2>Saved research</h2><p className="cx-muted">Your 50 most recent answers and summaries.</p></div>
              <button className="cx-danger" disabled={!history.length || !!busy} onClick={clearHistory}>Clear history</button></div>
            {history.length ? history.map(item => <Answer key={item.id} result={item}/>) : <p className="cx-empty">Your answers and summaries will appear here.</p>}
          </section>
        )}
        <footer className="cx-workspace-footer"><a href="/docs" target="_blank" rel="noreferrer">API reference ↗</a><span>Answers may be incomplete. Verify against the source excerpts.</span></footer>
      </main>
    </div>
  );
}

export default function Workspace() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(getToken()));
  const [health, setHealth] = useState(null);

  useEffect(() => {
    let active = true;
    const expired = () => setUser(null);
    window.addEventListener("cortex:expired", expired);
    api("/health").then(data => { if (active) setHealth(data); }).catch(() => {});
    if (getToken()) api("/auth/me")
      .then(data => { if (active) setUser(data); })
      .catch(() => { if (active) setToken(null); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; window.removeEventListener("cortex:expired", expired); };
  }, []);

  if (loading) return <div className="cx-loading">Loading your Cortex workspace…</div>;
  return user ? <Dashboard user={user} initialHealth={health} onLogout={() => setUser(null)}/> : <Account onLogin={setUser}/>;
}
