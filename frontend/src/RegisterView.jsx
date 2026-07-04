import { useRef, useState } from "react";
import Viewfinder from "./Viewfinder";
import { registerStudent } from "./api";

export default function RegisterView() {
  const vfRef = useRef(null);
  const [rollNo, setRollNo] = useState("");
  const [name, setName] = useState("");
  const [state, setState] = useState("idle"); // idle | scanning | match | unknown | error
  const [message, setMessage] = useState(null);

  const handleCapture = async () => {
    if (!rollNo.trim() || !name.trim()) {
      setMessage({ type: "error", text: "Enter roll number and name before capturing." });
      return;
    }
    setState("scanning");
    setMessage(null);
    const blob = await vfRef.current.capture();
    if (!blob) {
      setState("error");
      setMessage({ type: "error", text: "Could not capture frame. Check camera permission." });
      return;
    }
    try {
      const data = await registerStudent(rollNo.trim(), name.trim(), blob);
      setState("match");
      setMessage({ type: "success", text: `Registered — ${data.name} (${data.roll_no})` });
      setRollNo("");
      setName("");
    } catch (err) {
      setState("error");
      setMessage({ type: "error", text: err.message });
    }
  };

  return (
    <div className="view">
      <header className="view__header">
        <span className="eyebrow">Enrollment</span>
        <h1>Register a student</h1>
        <p className="view__sub">Capture one clear, front-facing frame per student. Good lighting improves match accuracy.</p>
      </header>

      <div className="panel-grid">
        <Viewfinder ref={vfRef} state={state} label={state === "scanning" ? "Capturing…" : "Ready"} />

        <div className="form-card">
          <label className="field">
            <span>Roll number</span>
            <input
              value={rollNo}
              onChange={(e) => setRollNo(e.target.value)}
              placeholder="e.g. 21AD045"
              autoComplete="off"
            />
          </label>
          <label className="field">
            <span>Full name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Nithyasri R"
              autoComplete="off"
            />
          </label>

          <button className="btn btn--primary" onClick={handleCapture} disabled={state === "scanning"}>
            {state === "scanning" ? "Capturing…" : "Capture & register"}
          </button>

          {message && (
            <div className={`banner banner--${message.type}`}>{message.text}</div>
          )}
        </div>
      </div>
    </div>
  );
}
