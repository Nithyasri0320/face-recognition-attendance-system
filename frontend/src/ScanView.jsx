import { useRef, useState } from "react";
import Viewfinder from "./Viewfinder";
import { markAttendance } from "./api";

export default function ScanView() {
  const vfRef = useRef(null);
  const [state, setState] = useState("idle");
  const [results, setResults] = useState([]);
  const [error, setError] = useState(null);

  const handleScan = async () => {
    setState("scanning");
    setError(null);
    const blob = await vfRef.current.capture();
    if (!blob) {
      setState("error");
      setError("Could not capture frame. Check camera permission.");
      return;
    }
    try {
      const data = await markAttendance(blob);
      const recognized = data.recognized || [];
      setResults(recognized);
      const anyMatched = recognized.some((r) => r.status === "marked" || r.status === "already_marked_today");
      const anyUnknown = recognized.some((r) => r.status === "unknown");
      setState(anyMatched ? "match" : anyUnknown ? "unknown" : "idle");
    } catch (err) {
      setState("error");
      setError(err.message);
    }
  };

  return (
    <div className="view">
      <header className="view__header">
        <span className="eyebrow">Live check-in</span>
        <h1>Mark attendance</h1>
        <p className="view__sub">Position your face in frame and scan. One scan per person, per day.</p>
      </header>

      <div className="panel-grid">
        <Viewfinder ref={vfRef} state={state} label={state === "scanning" ? "Scanning…" : "Ready"} />

        <div className="form-card">
          <button className="btn btn--primary" onClick={handleScan} disabled={state === "scanning"}>
            {state === "scanning" ? "Scanning…" : "Scan face"}
          </button>

          {error && <div className="banner banner--error">{error}</div>}

          {results.length > 0 && (
            <ul className="result-list">
              {results.map((r, i) => (
                <li key={i} className={`result-item result-item--${r.status === "unknown" ? "unknown" : "ok"}`}>
                  {r.status === "unknown" ? (
                    <>
                      <span className="result-item__status">Not recognized</span>
                      <span className="result-item__meta mono">score {r.score}</span>
                    </>
                  ) : (
                    <>
                      <span className="result-item__status">
                        {r.status === "marked" ? "Marked present" : "Already marked today"}
                      </span>
                      <span className="result-item__name">{r.name}</span>
                      <span className="result-item__meta mono">{r.roll_no} · score {r.score}</span>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
