
import { useEffect, useMemo, useState } from "react";
import "./App.css";

const API = import.meta.env.VITE_API_URL || "https://promptbench-nkgw.onrender.com";

async function api(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.detail || "Something went wrong. Check the backend server.");
  }
  return data;
}

const menu = [
  ["Prompt Doctor", "ðŸ©º"],
  ["Dashboard", "â–¦"],
  ["Playground", "âš¡"],
  ["Prompt Library", "â–¤"],
  ["Experiments", "ðŸ§ª"],
  ["Evaluations", "â—Ž"],
  ["Security Tests", "ðŸ›¡"],
  ["Settings", "âš™"],
];

const models = [
  "openai/gpt-oss-20b",
  "llama-3.3-70b-versatile",
  "llama-3.1-8b-instant",
];

function App() {
  const [page, setPage] = useState("Prompt Doctor");
  const [health, setHealth] = useState(null);
  const [toast, setToast] = useState("");

  const notify = (message) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 3000);
  };

  useEffect(() => {
    api("/api/health")
      .then(setHealth)
      .catch(() => setHealth({ status: "offline", ai_configured: false }));
  }, []);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">P</div>
          <div>
            <h2>PromptBench</h2>
            <span>AI PROMPT WORKSPACE</span>
          </div>
        </div>

        <div className="workspace-label">WORKSPACE</div>
        <nav className="nav-list">
          {menu.map(([name, icon]) => (
            <button
              key={name}
              className={`nav-item ${page === name ? "active" : ""}`}
              onClick={() => setPage(name)}
            >
              <span className="nav-icon">{icon}</span>
              {name}
              {name === "Prompt Doctor" && <span className="nav-dot" />}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="connection-card">
            <span className={`status-dot ${health?.status === "healthy" ? "online" : ""}`} />
            <div>
              <strong>Backend</strong>
              <small>{health?.status === "healthy" ? "Connected" : "Not connected"}</small>
            </div>
          </div>
          <div className="user-card">
            <div className="avatar">PB</div>
            <div><strong>My Workspace</strong><small>Personal account</small></div>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <span className="breadcrumb">Workspace / </span>
            <strong>{page}</strong>
          </div>
          <div className="topbar-right">
            <span className={`connection-pill ${health?.status === "healthy" ? "good" : "bad"}`}>
              <span className="status-dot" />
              {health?.status === "healthy" ? "API Connected" : "API Offline"}
            </span>
            <div className="avatar small">PB</div>
          </div>
        </header>

        <div className="page-content">
          {page === "Prompt Doctor" && <PromptDoctor notify={notify} />}
          {page === "Dashboard" && <Dashboard />}
          {page === "Playground" && <Playground notify={notify} />}
          {page === "Prompt Library" && <PromptLibrary notify={notify} />}
          {page === "Experiments" && <Experiments notify={notify} />}
          {page === "Evaluations" && <Evaluations notify={notify} />}
          {page === "Security Tests" && <SecurityTests notify={notify} />}
          {page === "Settings" && <Settings notify={notify} />}
        </div>
      </main>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

function PageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}

function Panel({ title, subtitle, children, action }) {
  return (
    <section className="panel">
      <div className="panel-heading">
        <div><h3>{title}</h3>{subtitle && <p>{subtitle}</p>}</div>
        {action}
      </div>
      {children}
    </section>
  );
}

function LoadingButton({ loading, children, ...props }) {
  return <button className="primary-btn" disabled={loading || props.disabled} {...props}>
    {loading ? "Please wait..." : children}
  </button>;
}

function PromptDoctor({ notify }) {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  async function analyze() {
    if (!prompt.trim()) return setError("Please enter a prompt first.");
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const data = await api("/api/analyze", {
        method: "POST",
        body: JSON.stringify({ prompt }),
      });
      setResult(data.analysis);
      notify("Prompt analysis completed.");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const scoreColor = (score) => score >= 75 ? "green" : score >= 45 ? "yellow" : "red";

  return <>
    <PageHeading eyebrow="PROMPT ENGINEERING" title="Prompt Doctor"
      description="Analyze, diagnose and improve your AI prompts with intelligent feedback." />
    <div className="two-column">
      <Panel title="Your prompt" subtitle="Paste the prompt you want to analyze.">
        <textarea className="large-textarea" value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Example: You are an expert marketing strategist. Create a detailed marketing plan..." />
        <div className="input-footer">
          <span>{prompt.length} characters</span>
          <LoadingButton loading={loading} onClick={analyze}>âœ¦ Analyze Prompt</LoadingButton>
        </div>
        {error && <div className="error-box">{error}</div>}
      </Panel>
      <Panel title="Analysis overview" subtitle="Your prompt quality report.">
        {!result ? <div className="empty-state">
          <div className="empty-icon">âœ§</div>
          <h3>Waiting for your prompt</h3>
          <p>Submit a prompt to see its quality score and improvement suggestions.</p>
        </div> : <>
          <div className="score-overview">
            <div className={`score-circle ${scoreColor(result.overall_score)}`}>
              <strong>{result.overall_score}</strong><span>/100</span>
            </div>
            <div><h3>Overall quality</h3><p>{result.overall_score >= 75 ? "Great prompt!" : result.overall_score >= 45 ? "Good start. It can be improved." : "This prompt needs improvement."}</p></div>
          </div>
          <div className="score-list">
            {Object.entries(result.scores || {}).map(([key, value]) => (
              <div className="score-row" key={key}>
                <div><span>{key.replaceAll("_", " ")}</span><strong>{value}%</strong></div>
                <div className="progress-track"><div style={{ width: `${value}%` }} /></div>
              </div>
            ))}
          </div>
        </>}
      </Panel>
    </div>

    {result && <div className="results-grid">
      <Panel title="Weaknesses" subtitle="Areas that need attention.">
        <BulletList items={result.weaknesses} empty="No major weaknesses found." />
      </Panel>
      <Panel title="Improvement suggestions" subtitle="Recommended changes.">
        <BulletList items={result.suggestions} empty="No suggestions available." />
      </Panel>
      <Panel title="Improved prompt" subtitle="A refined version generated by AI.">
        <div className="improved-prompt">{result.improved_prompt}</div>
        <button className="secondary-btn" onClick={() => {
          navigator.clipboard.writeText(result.improved_prompt);
          notify("Improved prompt copied.");
        }}>Copy improved prompt</button>
        <button className="secondary-btn" onClick={() => setPrompt(result.improved_prompt)}>Use in editor</button>
      </Panel>
    </div>}
  </>;
}

function BulletList({ items = [], empty }) {
  return items?.length ? <ul className="bullet-list">{items.map((item, i) => <li key={i}>{item}</li>)}</ul>
    : <p className="muted">{empty}</p>;
}

function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  async function load() {
    try { setData(await api("/api/dashboard")); }
    catch (err) { setError(err.message); }
  }
  useEffect(() => { load(); }, []);

  return <>
    <PageHeading eyebrow="OVERVIEW" title="Dashboard"
      description="Track your prompt engineering activity and workspace performance."
      action={<button className="secondary-btn" onClick={load}>â†» Refresh</button>} />
    {error && <div className="error-box">{error}</div>}
    <div className="stats-grid">
      <StatCard label="Prompts analyzed" value={data?.total_analyzed ?? "â€”"} icon="âœ¦" />
      <StatCard label="Saved prompts" value={data?.saved_prompts ?? "â€”"} icon="â–¤" />
      <StatCard label="Evaluations" value={data?.evaluations ?? "â€”"} icon="â—Ž" />
      <StatCard label="Experiments" value={data?.experiments ?? "â€”"} icon="ðŸ§ª" />
    </div>
    <div className="two-column dashboard-columns">
      <Panel title="Average evaluation score" subtitle="Based on saved evaluations.">
        <div className="big-stat">{data?.average_score ?? 0}<span>/100</span></div>
        <div className="progress-track tall"><div style={{ width: `${data?.average_score ?? 0}%` }} /></div>
        <p className="muted">This score is calculated from your evaluation history.</p>
      </Panel>
      <Panel title="Recent activity" subtitle="Latest actions in your workspace.">
        {!data?.recent_activity?.length ? <div className="empty-state compact"><p>No activity yet. Analyze a prompt to get started.</p></div> :
          <div className="activity-list">{data.recent_activity.map((item) => <div className="activity-item" key={item.id}>
            <div className="activity-mark">âœ¦</div>
            <div className="activity-text"><strong>{item.title}</strong><p>{item.description}</p><small>{new Date(item.created_at).toLocaleString()}</small></div>
            {item.score !== null && <b>{item.score}/100</b>}
          </div>)}</div>}
      </Panel>
    </div>
  </>;
}

function StatCard({ label, value, icon }) {
  return <div className="stat-card"><div className="stat-top"><span>{label}</span><div>{icon}</div></div><strong>{value}</strong><small>Workspace total</small></div>;
}

function Playground({ notify }) {
  const [system, setSystem] = useState("You are a helpful and accurate assistant.");
  const [prompt, setPrompt] = useState("");
  const [model, setModel] = useState(models[0]);
  const [temperature, setTemperature] = useState(0.7);
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function run() {
    if (!prompt.trim()) return setError("Enter a user prompt.");
    setLoading(true); setError(""); setResponse("");
    try {
      const data = await api("/api/playground", {
        method: "POST",
        body: JSON.stringify({ system_prompt: system, user_prompt: prompt, model, temperature }),
      });
      setResponse(data.response);
      notify("Prompt executed successfully.");
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  return <>
    <PageHeading eyebrow="AI WORKSPACE" title="Playground" description="Test prompts, tune model settings and inspect AI outputs." />
    <div className="two-column">
      <Panel title="Configuration" subtitle="Choose your model and generation settings.">
        <label className="field-label">AI Model</label>
        <select className="input-control" value={model} onChange={(e) => setModel(e.target.value)}>
          {models.map((m) => <option key={m}>{m}</option>)}
        </select>
        <div className="range-heading"><label className="field-label">Temperature</label><strong>{temperature.toFixed(1)}</strong></div>
        <input className="range-input" type="range" min="0" max="2" step="0.1" value={temperature} onChange={(e) => setTemperature(Number(e.target.value))} />
        <p className="muted">Lower values are more focused; higher values are more creative.</p>
        <label className="field-label">System prompt</label>
        <textarea className="medium-textarea" value={system} onChange={(e) => setSystem(e.target.value)} />
        <label className="field-label">User prompt</label>
        <textarea className="medium-textarea" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Write your prompt here..." />
        <LoadingButton loading={loading} onClick={run}>â–¶ Run Prompt</LoadingButton>
        {error && <div className="error-box">{error}</div>}
      </Panel>
      <Panel title="AI response" subtitle="Generated output will appear here.">
        {response ? <><div className="response-box">{response}</div><button className="secondary-btn" onClick={() => { navigator.clipboard.writeText(response); notify("Response copied."); }}>Copy response</button></> :
          <div className="empty-state"><div className="empty-icon">âœ§</div><h3>No response yet</h3><p>Configure your prompt and run it to see the AI output.</p></div>}
      </Panel>
    </div>
  </>;
}

function PromptLibrary({ notify }) {
  const [items, setItems] = useState([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("General");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  async function load() {
    try { setItems(await api("/api/prompts")); } catch (err) { setError(err.message); }
  }
  useEffect(() => { load(); }, []);

  async function save() {
    if (!title.trim() || !content.trim()) return setError("Enter a title and prompt content.");
    try {
      await api("/api/prompts", { method: "POST", body: JSON.stringify({ title, content, category }) });
      setTitle(""); setContent(""); setCategory("General"); setError("");
      await load(); notify("Prompt saved to library.");
    } catch (err) { setError(err.message); }
  }

  async function remove(id) {
    if (!window.confirm("Delete this saved prompt?")) return;
    try { await api(`/api/prompts/${id}`, { method: "DELETE" }); await load(); notify("Prompt deleted."); }
    catch (err) { setError(err.message); }
  }

  const filtered = items.filter((item) => `${item.title} ${item.content} ${item.category}`.toLowerCase().includes(search.toLowerCase()));

  return <>
    <PageHeading eyebrow="YOUR COLLECTION" title="Prompt Library" description="Save, search and manage reusable prompts." />
    <Panel title="Save a new prompt" subtitle="Build your personal prompt collection.">
      <div className="form-grid">
        <div><label className="field-label">Prompt title</label><input className="input-control" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Blog writer" /></div>
        <div><label className="field-label">Category</label><select className="input-control" value={category} onChange={(e) => setCategory(e.target.value)}>{["General", "Writing", "Marketing", "Coding", "Research", "Business", "Other"].map((x) => <option key={x}>{x}</option>)}</select></div>
      </div>
      <label className="field-label">Prompt content</label>
      <textarea className="medium-textarea" value={content} onChange={(e) => setContent(e.target.value)} placeholder="Write or paste your reusable prompt..." />
      <LoadingButton onClick={save}>ï¼‹ Save prompt</LoadingButton>
      {error && <div className="error-box">{error}</div>}
    </Panel>
    <Panel title={`Saved prompts (${filtered.length})`} subtitle="Your stored prompt collection.">
      <input className="input-control search-input" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search prompts..." />
      {!filtered.length ? <div className="empty-state compact"><p>No saved prompts found.</p></div> :
        <div className="saved-list">{filtered.map((item) => <div className="saved-item" key={item.id}>
          <div><div className="tag">{item.category}</div><h3>{item.title}</h3><p>{item.content}</p><small>{new Date(item.created_at).toLocaleString()}</small></div>
          <div className="saved-actions"><button className="secondary-btn" onClick={() => { navigator.clipboard.writeText(item.content); notify("Prompt copied."); }}>Copy</button><button className="danger-btn" onClick={() => remove(item.id)}>Delete</button></div>
        </div>)}</div>}
    </Panel>
  </>;
}

function Experiments({ notify }) {
  const [title, setTitle] = useState("");
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");

  async function load() {
    try { setItems(await api("/api/experiments")); } catch (err) { setError(err.message); }
  }
  useEffect(() => { load(); }, []);

  async function save() {
    if (!title.trim() || !a.trim() || !b.trim()) return setError("Add a title and both prompt versions.");
    try {
      await api("/api/experiments", { method: "POST", body: JSON.stringify({ title, prompt_a: a, prompt_b: b, notes }) });
      setTitle(""); setA(""); setB(""); setNotes(""); setError("");
      await load(); notify("Experiment saved.");
    } catch (err) { setError(err.message); }
  }

  async function remove(id) {
    if (!window.confirm("Delete this experiment?")) return;
    try { await api(`/api/experiments/${id}`, { method: "DELETE" }); await load(); }
    catch (err) { setError(err.message); }
  }

  return <>
    <PageHeading eyebrow="PROMPT TESTING" title="Experiments" description="Compare two prompt versions and record your experiments." />
    <Panel title="Create an experiment" subtitle="Compare prompt variants side by side.">
      <label className="field-label">Experiment name</label>
      <input className="input-control" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Product description test" />
      <div className="two-column experiment-columns">
        <div><label className="field-label">Prompt version A</label><textarea className="medium-textarea" value={a} onChange={(e) => setA(e.target.value)} placeholder="Enter first prompt..." /></div>
        <div><label className="field-label">Prompt version B</label><textarea className="medium-textarea" value={b} onChange={(e) => setB(e.target.value)} placeholder="Enter second prompt..." /></div>
      </div>
      <label className="field-label">Notes</label>
      <textarea className="short-textarea" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What are you testing?" />
      <LoadingButton onClick={save}>Save experiment</LoadingButton>
      {error && <div className="error-box">{error}</div>}
    </Panel>
    <Panel title="Experiment history" subtitle={`${items.length} saved experiments`}>
      {!items.length ? <p className="muted">No experiments saved yet.</p> : <div className="saved-list">{items.map((item) => <div className="saved-item" key={item.id}>
        <div><h3>{item.title}</h3><div className="compare-grid"><div><b>Version A</b><p>{item.prompt_a}</p></div><div><b>Version B</b><p>{item.prompt_b}</p></div></div><small>{item.notes} Â· {new Date(item.created_at).toLocaleString()}</small></div>
        <button className="danger-btn" onClick={() => remove(item.id)}>Delete</button>
      </div>)}</div>}
    </Panel>
  </>;
}

function Evaluations({ notify }) {
  const [prompt, setPrompt] = useState("");
  const [criteria, setCriteria] = useState("Clarity, specificity, context, constraints and output format");
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    try { setHistory(await api("/api/evaluations")); } catch (err) { setError(err.message); }
  }
  useEffect(() => { load(); }, []);

  async function evaluate() {
    if (!prompt.trim()) return setError("Enter a prompt to evaluate.");
    setLoading(true); setError(""); setResult(null);
    try {
      const data = await api("/api/evaluate", { method: "POST", body: JSON.stringify({ prompt, criteria }) });
      setResult(data); await load(); notify("Evaluation completed.");
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  return <>
    <PageHeading eyebrow="QUALITY CONTROL" title="Evaluations" description="Evaluate prompt quality against a set of criteria." />
    <Panel title="Evaluate a prompt" subtitle="Submit a prompt and choose the evaluation criteria.">
      <label className="field-label">Prompt</label>
      <textarea className="medium-textarea" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Paste the prompt you want to evaluate..." />
      <label className="field-label">Evaluation criteria</label>
      <textarea className="short-textarea" value={criteria} onChange={(e) => setCriteria(e.target.value)} />
      <LoadingButton loading={loading} onClick={evaluate}>â—Ž Evaluate prompt</LoadingButton>
      {error && <div className="error-box">{error}</div>}
    </Panel>
    {result && <Panel title="Evaluation result" subtitle="AI-generated evaluation report.">
      <div className="score-overview"><div className="score-circle green"><strong>{result.score}</strong><span>/100</span></div><div><h3>Quality score</h3><p>{result.feedback}</p></div></div>
      <div className="two-column"><div><h4>Strengths</h4><BulletList items={result.strengths} empty="No strengths listed." /></div><div><h4>Improvements</h4><BulletList items={result.improvements} empty="No improvements listed." /></div></div>
    </Panel>}
    <Panel title="Evaluation history" subtitle="Previously evaluated prompts.">
      {!history.length ? <p className="muted">No evaluations yet.</p> : <div className="activity-list">{history.map((item) => <div className="activity-item" key={item.id}>
        <div className="activity-mark">â—Ž</div><div className="activity-text"><strong>{item.score}/100</strong><p>{item.prompt}</p><small>{new Date(item.created_at).toLocaleString()}</small></div>
      </div>)}</div>}
    </Panel>
  </>;
}

function SecurityTests({ notify }) {
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function scan() {
    if (!prompt.trim()) return setError("Enter text to scan.");
    setLoading(true); setError(""); setResult(null);
    try {
      const data = await api(`/api/security-test?prompt=${encodeURIComponent(prompt)}`);
      setResult(data); notify("Security scan completed.");
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  return <>
    <PageHeading eyebrow="SAFETY & DEFENSE" title="Security Tests" description="Run basic defensive checks for common prompt injection patterns." />
    <Panel title="Prompt security scanner" subtitle="Paste a prompt or untrusted text to inspect common risk patterns.">
      <textarea className="large-textarea" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Paste text to scan..." />
      <LoadingButton loading={loading} onClick={scan}>ðŸ›¡ Run security scan</LoadingButton>
      {error && <div className="error-box">{error}</div>}
    </Panel>
    {result && <Panel title="Security scan report" subtitle={result.notice}>
      <div className="security-summary"><div><span>Risk level</span><strong className={`risk-${result.risk_level.toLowerCase()}`}>{result.risk_level}</strong></div><div><span>Patterns detected</span><strong>{result.risk_count}</strong></div></div>
      <div className="security-list">{result.checks.map((item) => <div className="security-item" key={item.test}>
        <span className={item.detected ? "risk-indicator" : "safe-indicator"}>{item.detected ? "!" : "âœ“"}</span>
        <div><strong>{item.test}</strong><p>{item.detected ? `Matched: ${item.matches.join(", ")}` : "No matching pattern detected."}</p></div>
        <span className="muted">{item.detected ? "Detected" : "Clear"}</span>
      </div>)}</div>
      <p className="muted">Important: this scanner uses simple pattern matching. It cannot guarantee that a prompt or AI system is secure.</p>
    </Panel>}
  </>;
}

function Settings({ notify }) {
  const [settings, setSettings] = useState({ default_model: models[0], default_temperature: "0.7", workspace_name: "My Workspace" });
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/settings").then((saved) => setSettings((old) => ({ ...old, ...saved }))).catch((err) => setError(err.message));
  }, []);

  async function save() {
    try {
      for (const [key, value] of Object.entries(settings)) {
        await api("/api/settings", { method: "PUT", body: JSON.stringify({ key, value: String(value) }) });
      }
      notify("Settings saved.");
      setError("");
    } catch (err) { setError(err.message); }
  }

  return <>
    <PageHeading eyebrow="PREFERENCES" title="Settings" description="Manage your PromptBench workspace preferences." />
    <Panel title="General settings" subtitle="Customize your workspace.">
      <label className="field-label">Workspace name</label>
      <input className="input-control" value={settings.workspace_name} onChange={(e) => setSettings({ ...settings, workspace_name: e.target.value })} />
      <label className="field-label">Default AI model</label>
      <select className="input-control" value={settings.default_model} onChange={(e) => setSettings({ ...settings, default_model: e.target.value })}>{models.map((m) => <option key={m}>{m}</option>)}</select>
      <label className="field-label">Default temperature</label>
      <input className="input-control" type="number" min="0" max="2" step="0.1" value={settings.default_temperature} onChange={(e) => setSettings({ ...settings, default_temperature: e.target.value })} />
      <button className="primary-btn" onClick={save}>Save settings</button>
      {error && <div className="error-box">{error}</div>}
    </Panel>
    <Panel title="About PromptBench" subtitle="Application information.">
      <div className="about-row"><span>Application</span><strong>PromptBench</strong></div>
      <div className="about-row"><span>Version</span><strong>2.0.0</strong></div>
      <div className="about-row"><span>AI provider</span><strong>Groq API</strong></div>
      <div className="about-row"><span>Database</span><strong>SQLite</strong></div>
    </Panel>
  </>;
}

export default App;


