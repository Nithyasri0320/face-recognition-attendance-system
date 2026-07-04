const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:8000";

async function handleResponse(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || "Something went wrong. Try again.");
  }
  return data;
}

export async function registerStudent(rollNo, name, blob) {
  const form = new FormData();
  form.append("roll_no", rollNo);
  form.append("name", name);
  form.append("file", blob, "capture.jpg");
  const res = await fetch(`${API_BASE}/students/register`, { method: "POST", body: form });
  return handleResponse(res);
}

export async function markAttendance(blob) {
  const form = new FormData();
  form.append("file", blob, "frame.jpg");
  const res = await fetch(`${API_BASE}/attendance/mark`, { method: "POST", body: form });
  return handleResponse(res);
}

export async function listStudents() {
  const res = await fetch(`${API_BASE}/students`);
  return handleResponse(res);
}

export async function deleteStudent(id) {
  const res = await fetch(`${API_BASE}/students/${id}`, { method: "DELETE" });
  return handleResponse(res);
}

export async function attendanceToday() {
  const res = await fetch(`${API_BASE}/attendance/today`);
  return handleResponse(res);
}

export async function attendanceHistory(params = {}) {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`${API_BASE}/attendance/history${qs ? `?${qs}` : ""}`);
  return handleResponse(res);
}
