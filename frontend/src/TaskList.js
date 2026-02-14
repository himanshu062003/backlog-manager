// src/TaskList.js  (replace entire file with this version)
import React, { useEffect, useState } from "react";
const API = process.env.REACT_APP_API || "http://localhost:8000";

export default function TaskList({ adminKey, submitKey, filter = "pending", onAfterAction }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/tasks?status=${filter}`);
      const data = await res.json();
      setTasks(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("load tasks err", err);
      setTasks([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [filter]);

  if (loading) return <div>Loading...</div>;
  if (!tasks.length) return <div>No tasks.</div>;

  return (
    <div className="task-grid">
      {tasks.map(t => (
        <TaskCard key={t._id} task={t} adminKey={adminKey} submitKey={submitKey}
                  onTaskUpdated={load} onAfterAction={onAfterAction} />
      ))}
    </div>
  );
}

function TaskCard({ task, adminKey, submitKey, onTaskUpdated, onAfterAction }) {
  const [answerText, setAnswerText] = useState("");
  const [answers, setAnswers] = useState([]);
  const [showAnswers, setShowAnswers] = useState(false);

  async function fetchAnswers() {
    try {
      const res = await fetch(`${API}/api/tasks/${task._id}`);
      const data = await res.json();
      setAnswers(data.answers || []);
    } catch (err) {
      console.error("fetchAnswers err", err);
      setAnswers([]);
    }
  }

  useEffect(() => { fetchAnswers(); }, []);

  async function submitAnswer(e) {
    e.preventDefault();
    if (!submitKey) return alert("Submit key required");
    if (!answerText.trim()) return alert("Answer required");

    const res = await fetch(`${API}/api/tasks/${task._id}/answers`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-submit-key": submitKey },
      body: JSON.stringify({ text: answerText, submitter: "web-user" })
    });
    const data = await res.json();
    if (!res.ok) return alert(data.error || "Failed to submit");
    setAnswerText("");
    await fetchAnswers();
    onTaskUpdated && onTaskUpdated();
    onAfterAction && onAfterAction();
    alert("Answer submitted and pending verification");
  }

  // new verifyAnswer: prompts for adminKey if none provided via prop
  async function verifyAnswer(answerId) {
    // prefer prop adminKey; if not present, ask via prompt
    let key = adminKey && adminKey.trim() ? adminKey.trim() : null;
    if (!key) {
      key = window.prompt("Enter Admin Key to verify this answer:");
      if (!key) return alert("Admin key required to verify");
    }

    try {
      const res = await fetch(`${API}/api/answers/${answerId}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-key": key },
      });
      const data = await res.json();
      if (!res.ok) return alert(data.error || "Failed to verify");
      await fetchAnswers();
      onTaskUpdated && onTaskUpdated();
      onAfterAction && onAfterAction();
      alert("Verified and task marked done");
    } catch (err) {
      console.error("verifyAnswer err", err);
      alert("Network error while verifying");
    }
  }

  return (
    <div className="card task">
      <div className="meta">
        <div>{new Date(task.createdAt).toLocaleString()}</div>
        <div className={`status ${task.status}`}>{task.status}</div>
      </div>
      <div className="text">{task.text}</div>
      {task.imagePath && <img src={`${API}${task.imagePath}`} alt="attachment" className="thumb" />}

      <details className="answers" onToggle={() => { if (!showAnswers) fetchAnswers(); setShowAnswers(!showAnswers); }}>
        <summary>Answers ({answers.length})</summary>
        <div className="answer-list">
          {answers.map(a => (
            <div className="answer" key={a._id}>
              <div className="a-meta">
                {new Date(a.createdAt).toLocaleString()} — {a.submitter}
                {a.verified ? <span className="badge">Verified</span> : <span className="muted">Pending</span>}
              </div>
              <div className="a-text">{a.text}</div>

              {/* Always show Verify button for unverified answers (prompts for key if not provided) */}
              {!a.verified && (
                <div style={{ marginTop: 8 }}>
                  <button className="btn small" onClick={() => verifyAnswer(a._id)}>Verify</button>
                </div>
              )}
            </div>
          ))}
        </div>
      </details>

      {task.status === "pending" && (
        <form className="submit-area" onSubmit={submitAnswer}>
          <textarea value={answerText} onChange={(e) => setAnswerText(e.target.value)} placeholder="Type answer..." />
          <div className="row">
            <button className="btn" type="submit">Submit Answer</button>
          </div>
        </form>
      )}
    </div>
  );
}
