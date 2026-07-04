import { useEffect, useState } from "react";
import { attendanceToday, attendanceHistory, listStudents, deleteStudent } from "./api";

export default function RecordsView() {
  const [tab, setTab] = useState("today"); // today | history | students
  const [today, setToday] = useState([]);
  const [history, setHistory] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);

  const load = async () => {
    setLoading(true);
    setErr(null);
    try {
      const [t, h, s] = await Promise.all([attendanceToday(), attendanceHistory(), listStudents()]);
      setToday(t);
      setHistory(h);
      setStudents(s);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (id) => {
    await deleteStudent(id);
    load();
  };

  const rows = tab === "today" ? today : history;

  return (
    <div className="view">
      <header className="view__header">
        <span className="eyebrow">Register &amp; logs</span>
        <h1>Records</h1>
        <p className="view__sub">Attendance history and enrolled students.</p>
      </header>

      <div className="tabs">
        <button className={`tab ${tab === "today" ? "tab--active" : ""}`} onClick={() => setTab("today")}>
          Today
        </button>
        <button className={`tab ${tab === "history" ? "tab--active" : ""}`} onClick={() => setTab("history")}>
          Full history
        </button>
        <button className={`tab ${tab === "students" ? "tab--active" : ""}`} onClick={() => setTab("students")}>
          Students ({students.length})
        </button>
      </div>

      {loading && <p className="muted">Loading…</p>}
      {err && <div className="banner banner--error">{err}</div>}

      {!loading && !err && tab !== "students" && (
        <table className="table">
          <thead>
            <tr>
              <th>Roll no.</th>
              <th>Name</th>
              <th>Date</th>
              <th>Time</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="table__empty">No attendance records yet.</td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id}>
                  <td className="mono">{r.roll_no}</td>
                  <td>{r.name}</td>
                  <td className="mono">{r.date}</td>
                  <td className="mono">{r.time}</td>
                  <td><span className="pill">{r.status}</span></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      )}

      {!loading && !err && tab === "students" && (
        <table className="table">
          <thead>
            <tr>
              <th>Roll no.</th>
              <th>Name</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {students.length === 0 ? (
              <tr>
                <td colSpan={3} className="table__empty">No students registered yet.</td>
              </tr>
            ) : (
              students.map((s) => (
                <tr key={s.id}>
                  <td className="mono">{s.roll_no}</td>
                  <td>{s.name}</td>
                  <td>
                    <button className="btn btn--ghost btn--small" onClick={() => handleDelete(s.id)}>
                      Remove
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}
