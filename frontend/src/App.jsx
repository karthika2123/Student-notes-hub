import { useEffect, useMemo, useState } from "react";
import api from "./api";

const emptyForm = { name: "", email: "", password: "" };

export default function App() {
  const [mode, setMode] = useState("student-login");
  const [auth, setAuth] = useState(() => {
    const saved = localStorage.getItem("snh_user");
    return saved ? JSON.parse(saved) : null;
  });
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState("");
  const [notes, setNotes] = useState([]);
  const [search, setSearch] = useState("");
  const [upload, setUpload] = useState({ title: "", subject: "", department: "", semester: "", description: "", file: null });
  const [busy, setBusy] = useState(false);

  const isRegister = mode === "register";
  const loginAs = mode === "admin-login" ? "admin" : "user";

  async function loadNotes() {
    try {
      const { data } = await api.get("/notes", { params: search ? { search } : {} });
      setNotes(data.notes);
    } catch (error) {
      setMessage(error.response?.data?.message || "Could not load notes.");
    }
  }

  useEffect(() => {
    if (auth) loadNotes();
  }, [auth, search]);

  async function submitAuth(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const endpoint = isRegister ? "/auth/register" : "/auth/login";
      const payload = isRegister ? form : { email: form.email, password: form.password, loginAs };
      const { data } = await api.post(endpoint, payload);
      localStorage.setItem("snh_token", data.token);
      localStorage.setItem("snh_user", JSON.stringify(data.user));
      setAuth(data.user);
      setForm(emptyForm);
      setMessage(data.message);
    } catch (error) {
      setMessage(error.response?.data?.message || "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  function logout() {
    localStorage.removeItem("snh_token");
    localStorage.removeItem("snh_user");
    setAuth(null);
    setNotes([]);
    setMessage("You have logged out.");
    setMode("student-login");
  }

  async function submitUpload(event) {
    event.preventDefault();
    if (!upload.file) return setMessage("Please choose a PDF file.");
    const body = new FormData();
    Object.entries(upload).forEach(([key, value]) => { if (value !== null) body.append(key, value); });
    setBusy(true);
    try {
      const { data } = await api.post("/notes", body);
      setMessage(data.message);
      setUpload({ title: "", subject: "", department: "", semester: "", description: "", file: null });
      event.target.reset();
      await loadNotes();
    } catch (error) {
      setMessage(error.response?.data?.message || "Upload failed. Please check that the file is a PDF under 10 MB.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteNote(id) {
    if (!window.confirm("Delete this note?")) return;
    try {
      const { data } = await api.delete(`/notes/${id}`);
      setMessage(data.message);
      await loadNotes();
    } catch (error) {
      setMessage(error.response?.data?.message || "Could not delete note.");
    }
  }

  if (!auth) {
    return (
      <main className="auth-shell">
        <section className="hero">
          <div className="brand-mark">✦</div>
          <p className="eyebrow">LEARN · SHARE · GROW</p>
          <h1>Your campus knowledge, <span>in one place.</span></h1>
          <p className="hero-copy">Discover useful notes, share what you know, and make learning a little easier for everyone.</p>
          <div className="hero-stats"><div><b>01</b><small>One student community</small></div><div><b>∞</b><small>Things to learn</small></div></div>
        </section>
        <section className="auth-card">
          <div className="card-top"><span className="tiny-brand">✦ STUDENT NOTES HUB</span><span className="secure">● SECURE ACCESS</span></div>
          <h2>{isRegister ? "Create your account" : mode === "admin-login" ? "Admin sign in" : "Welcome back"}</h2>
          <p className="muted">{isRegister ? "Join your student learning community." : "Sign in to continue to your notes library."}</p>
          <div className="tabs">
            <button className={mode === "student-login" || isRegister ? "active" : ""} onClick={() => { setMode("student-login"); setMessage(""); }}>Student</button>
            <button className={mode === "admin-login" ? "active" : ""} onClick={() => { setMode("admin-login"); setMessage(""); }}>Admin</button>
          </div>
          {isRegister && <p className="register-hint">New student? Create your account below. Admin accounts are created separately by the project owner.</p>}
          <form onSubmit={submitAuth} className="form">
            {isRegister && <label>Full name<input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Your name" /></label>}
            <label>Email address<input required type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" /></label>
            <label>Password<input required minLength="8" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="At least 8 characters" /></label>
            <button className="primary full" disabled={busy}>{busy ? "Please wait..." : isRegister ? "Create student account →" : "Sign in →"}</button>
          </form>
          {mode !== "admin-login" && <p className="switch">{isRegister ? "Already have an account?" : "New to Student Notes Hub?"} <button onClick={() => { setMode(isRegister ? "student-login" : "register"); setMessage(""); }}>{isRegister ? "Sign in" : "Create account"}</button></p>}
          {message && <p className="notice">{message}</p>}
          <p className="footnote">By continuing, you agree to use this platform respectfully.</p>
        </section>
      </main>
    );
  }

  const canDelete = (note) => auth.role === "admin" || note.uploadedBy?._id === auth.id || note.uploadedBy === auth.id;
  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="wordmark" href="#"><span>✦</span> Notes Hub</a>
        <div className="top-actions"><span className={`role-pill ${auth.role}`}>{auth.role === "admin" ? "ADMIN" : "STUDENT"}</span><span className="user-name">{auth.name}</span><button className="logout" onClick={logout}>Log out ↗</button></div>
      </header>
      <main className="dashboard">
        <div className="welcome-row"><div><p className="eyebrow">YOUR LEARNING SPACE</p><h1>Hello, {auth.name.split(" ")[0]} <span>✦</span></h1><p className="muted">Find the notes you need. Share the notes others need.</p></div><div className="date-chip">STUDENT NOTES HUB <b>✦</b></div></div>
        {message && <div className="notice dashboard-notice">{message}<button onClick={() => setMessage("")}>×</button></div>}
        <section className="content-grid">
          <div className="main-column">
            <div className="section-heading"><div><p className="eyebrow">THE COMMUNITY LIBRARY</p><h2>Explore notes</h2></div><span className="count">{notes.length} resources</span></div>
            <input className="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="⌕  Search by title, subject, department or semester..." />
            <div className="notes-grid">
              {notes.map(note => <article className="note-card" key={note._id}>
                <div className="pdf-icon">PDF</div><div className="note-meta">{note.department || "General"} · {note.semester || "All semesters"}</div>
                <h3>{note.title}</h3><p>{note.subject}</p><p className="description">{note.description || "Shared study material"}</p>
                <div className="note-footer"><small>By {note.uploadedBy?.name || "Student"}</small><div className="note-actions"><a href={note.filePath} target="_blank" rel="noreferrer">Open ↗</a>{canDelete(note) && <button onClick={() => deleteNote(note._id)}>Delete</button>}</div></div>
              </article>)}
              {notes.length === 0 && <div className="empty"><span>✧</span><h3>No notes found yet</h3><p>Upload the first resource or try another search.</p></div>}
            </div>
          </div>
          <aside className="upload-card">
            <p className="eyebrow">GIVE BACK TO THE COMMUNITY</p><h2>Share your notes<span>.</span></h2><p className="muted">A helpful note today could make someone's exam prep easier tomorrow.</p>
            <form onSubmit={submitUpload} className="form">
              <label>Note title<input required value={upload.title} onChange={e => setUpload({ ...upload, title: e.target.value })} placeholder="e.g. Data Structures Unit 1" /></label>
              <label>Subject<input required value={upload.subject} onChange={e => setUpload({ ...upload, subject: e.target.value })} placeholder="e.g. Data Structures" /></label>
              <div className="two-fields"><label>Department<input value={upload.department} onChange={e => setUpload({ ...upload, department: e.target.value })} placeholder="CSE / AIML" /></label><label>Semester<input value={upload.semester} onChange={e => setUpload({ ...upload, semester: e.target.value })} placeholder="e.g. 3" /></label></div>
              <label>Description<textarea rows="3" value={upload.description} onChange={e => setUpload({ ...upload, description: e.target.value })} placeholder="What does this file cover?" /></label>
              <label className="file-label">Choose PDF<input required type="file" accept="application/pdf,.pdf" onChange={e => setUpload({ ...upload, file: e.target.files?.[0] || null })} /><small>{upload.file ? upload.file.name : "PDF only · Maximum 10 MB"}</small></label>
              <button className="primary full" disabled={busy}>{busy ? "Uploading..." : "Upload notes ↑"}</button>
            </form>
            {auth.role === "admin" && <div className="admin-note">Admin mode: you can remove any note in the library.</div>}
          </aside>
        </section>
      </main>
    </div>
  );
}
