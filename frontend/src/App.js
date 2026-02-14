import React, { useEffect, useState,useCallback  } from "react";
import TaskList from "./TaskList";
import RecentTasks from "./RecentTasks";


const API = process.env.REACT_APP_API || "http://localhost:8000";

function App() {
  const [todayBacklog, setTodayBacklog] = useState(0);
  const [totalBacklog, setTotalBacklog] = useState(0);
  const [adminKey, setAdminKey] = useState("");
  const [submitKey, setSubmitKey] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const fetchBacklog = useCallback(async () => {
    try {
      const res = await fetch(`${API}/api/backlog`);
      if (!res.ok) return;
      const json = await res.json();
      // new field names returned by backend
      setTodayBacklog(json.todayPending ?? 0);
      setTotalBacklog(json.totalPending ?? 0);
    } catch (err) {
      console.error("fetchBacklog err", err);
    }
  }, []);

  useEffect(() => {
    fetchBacklog();
  }, [fetchBacklog, refreshKey]);

  const refreshAll = useCallback(() => {
    // increment key to trigger lists to reload and backlog to refresh
    setRefreshKey(k => k + 1);
    // optional: also call fetchBacklog directly — but useEffect will run after refreshKey update
    fetchBacklog();
  }, [fetchBacklog]);

  return (
    <div className="container">
      <header className="top">
        <h1>Backlog Manager</h1>
        <div className="backlog card-inline">
          <div>Today backlog: <strong>{todayBacklog}</strong></div>
          <div style={{ marginTop: 6 }}>Total backlog: <strong>{totalBacklog}</strong></div>
        </div>
      </header>

      <section className="keys">
        <div>
          <label>Admin Key (for uploads/verify)</label>
          <input value={adminKey} onChange={(e) => setAdminKey(e.target.value)} placeholder="admin key" />
        </div>
        <div>
          <label>Submit Key (for answers)</label>
          <input value={submitKey} onChange={(e) => setSubmitKey(e.target.value)} placeholder="submit key" />
        </div>
      </section>

      <section className="upload">
        <h2>Create note (Admin)</h2>
        <CreateTask adminKey={adminKey} onCreated={() => {
          // re-load page or notify
          window.location.reload();
        }} />
      </section>

      <section>
        <h2>Pending Tasks</h2>
        <TaskList adminKey={adminKey} submitKey={submitKey} filter="pending" refreshKey={refreshKey} onAfterAction={refreshAll}
/>
      </section>

      <section style={{ marginBottom: 16 }}>
      <RecentTasks />
      </section>

      <footer style={{marginTop:40, textAlign:'center'}}>Built with ♥</footer>
    </div>
  );
}

function CreateTask({ adminKey, onCreated }) {
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const API = process.env.REACT_APP_API || "http://localhost:8000";

  async function handleSubmit(e) {
    e.preventDefault();
    if (!adminKey) return alert("Admin key is required to create note");
    if (!text.trim()) return alert("Enter note text");

    const fd = new FormData();
    fd.append("text", text);
    fd.append("adminKey", adminKey);
    if (file) fd.append("image", file);

    const res = await fetch(`${API}/api/tasks`, {
      method: "POST",
      body: fd,
      headers: {
        // admin key will be read from body or header
        "x-admin-key": adminKey
      }
    });
    const data = await res.json();
    if (!res.ok) return alert(data.error || "Failed");
    alert("Note created");
    setText("");
    setFile(null);
    onCreated && onCreated();
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Type the note..." />
      <div className="row">
        <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0])} />
        <button className="btn" type="submit">Create Note</button>
      </div>
    </form>
  );
}

export default App;
