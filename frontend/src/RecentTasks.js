// src/RecentTasks.js
import React, { useEffect, useState } from "react";
const API = process.env.REACT_APP_API || "http://localhost:8000";

export default function RecentTasks() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRecent();
  }, []);

  async function loadRecent() {
    setLoading(true);
    try {
      // fetch all done tasks and pick the latest 3 by doneAt (fallback to createdAt)
      const res = await fetch(`${API}/api/tasks?status=done`);
      const tasks = await res.json();
      if (!Array.isArray(tasks)) {
        setItems([]);
        setLoading(false);
        return;
      }

      tasks.sort((a, b) => {
        const ta = a.doneAt ? new Date(a.doneAt) : new Date(a.createdAt);
        const tb = b.doneAt ? new Date(b.doneAt) : new Date(b.createdAt);
        return tb - ta; // newest first
      });

      const top3 = tasks.slice(0, 3);

      // fetch answers for each task in parallel and pick verified answer
      const withAnswers = await Promise.all(top3.map(async (t) => {
        try {
          const r = await fetch(`${API}/api/tasks/${t._id}`);
          const json = await r.json();
          const answers = json.answers || [];
          const verified = answers.find(a => a.verified) || (answers.length ? answers[0] : null);
          return { task: t, verifiedAnswer: verified };
        } catch (err) {
          return { task: t, verifiedAnswer: null };
        }
      }));

      setItems(withAnswers);
    } catch (err) {
      console.error("loadRecent err", err);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <div className="card">Loading recent tasks...</div>;
  if (!items.length) return <div className="card">No recent completed tasks.</div>;

  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>Recent completed tasks</h3>
      <div className="recent-list">
        {items.map(({ task, verifiedAnswer }) => (
          <div key={task._id} className="recent-item" style={{ marginBottom: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", color: "#555" }}>
              <div style={{ fontSize: "0.9rem" }}>{new Date(task.doneAt || task.createdAt).toLocaleString()}</div>
              <div className="status done" style={{ fontSize: "0.8rem", padding: "4px 8px", borderRadius: 12 }}>done</div>
            </div>

            <div style={{ marginTop: 8, fontWeight: 600 }}>{task.text}</div>
            {task.imagePath && <img src={`${API}${task.imagePath}`} alt="attachment" className="thumb" style={{ maxHeight: 180, marginTop: 8 }} />}

            <div style={{ marginTop: 8, background: "#fbfbff", padding: 10, borderRadius: 8 }}>
              <div style={{ fontSize: "0.85rem", color: "#666", marginBottom: 6 }}>Verified answer</div>
              {verifiedAnswer ? (
                <>
                  <div style={{ color: "#111", marginBottom: 6 }}>{verifiedAnswer.text}</div>
                  <div style={{ fontSize: "0.8rem", color: "#666" }}>
                    — {verifiedAnswer.submitter || "anonymous"}, {new Date(verifiedAnswer.createdAt).toLocaleString()}
                    {verifiedAnswer.verified ? <span style={{ marginLeft: 8, color: "#16a34a" }}> (verified)</span> : null}
                  </div>
                </>
              ) : (
                <div style={{ color: "#9aa3b2" }}>No verified answer (or no answers submitted)</div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
