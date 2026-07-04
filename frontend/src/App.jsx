import { useState } from "react";
import RegisterView from "./RegisterView";
import ScanView from "./ScanView";
import RecordsView from "./RecordsView";

const NAV = [
  { id: "scan", label: "Scan", hint: "Mark attendance" },
  { id: "register", label: "Register", hint: "Enroll a student" },
  { id: "records", label: "Records", hint: "History & roster" },
];

function App() {
  const [view, setView] = useState("scan");

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand__mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="20" height="20">
              <rect x="2" y="2" width="6" height="6" rx="1" fill="currentColor" />
              <rect x="16" y="2" width="6" height="6" rx="1" fill="currentColor" />
              <rect x="2" y="16" width="6" height="6" rx="1" fill="currentColor" />
              <rect x="16" y="16" width="6" height="6" rx="1" fill="currentColor" />
            </svg>
          </span>
          <div>
            <div className="brand__name">Attendo</div>
            <div className="brand__sub mono">FACE ID SYSTEM</div>
          </div>
        </div>

        <nav className="nav">
          {NAV.map((item) => (
            <button
              key={item.id}
              className={`nav__item ${view === item.id ? "nav__item--active" : ""}`}
              onClick={() => setView(item.id)}
            >
              <span className="nav__label">{item.label}</span>
              <span className="nav__hint">{item.hint}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar__footer mono">v1.0 · local engine</div>
      </aside>

      <main className="main">
        {view === "scan" && <ScanView />}
        {view === "register" && <RegisterView />}
        {view === "records" && <RecordsView />}
      </main>
    </div>
  );
}

export default App;
