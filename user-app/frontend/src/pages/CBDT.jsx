import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";

const API = `${import.meta.env.VITE_API_BASE_URL}/cbdt`;

const ts = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const MODES = [
  {
    key:   "nda",
    label: "NDA / Defence Cadet",
    sub:   "Vanguard-1 · Tri-Service Protocol",
    icon:  "◈",
    color: "#58a6ff",
  },
  {
    key:   "army",
    label: "Indian Army",
    sub:   "Vanguard-Army · CBT + DBT Integration",
    icon:  "◆",
    color: "#39d353",
  },
  {
    key:   "navy",
    label: "Indian Navy",
    sub:   "Vanguard-Navy · Sea Duty & Isolation Protocol",
    icon:  "◉",
    color: "#4fc3f7",
  },
  {
    key:   "air_force",
    label: "Indian Air Force",
    sub:   "Vanguard-Air · High-Consequence Performance Protocol",
    icon:  "◇",
    color: "#b39ddb",
  },
  {
    key:   "terror_survivor",
    label: "Terror Attack Survivor",
    sub:   "Vanguard-Care · TF-CBT Trauma Protocol",
    icon:  "◎",
    color: "#f48fb1",
  },
];

export default function CBDT() {
  const navigate  = useNavigate();
  const bottomRef = useRef(null);
  const inputRef  = useRef(null);

  const [messages,  setMessages]  = useState([]);
  const [input,     setInput]     = useState("");
  const [loading,   setLoading]   = useState(false);
  const [step,      setStep]      = useState("name");   // name | mode | starting | session | done
  const [name,      setName]      = useState("");
  const [sessionId, setSessionId] = useState(null);
  const [turn,      setTurn]      = useState(0);
  const [riskFlags, setRiskFlags] = useState([]);
  const [modeKey,   setModeKey]   = useState(null);

  const sessionIdRef = useRef(null);
  const token = localStorage.getItem("token");
  const authH = { "Content-Type": "application/json", "Authorization": `Bearer ${token}` };

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);
  useEffect(() => {
    if (!loading && step !== "done" && step !== "mode" && step !== "starting") {
      inputRef.current?.focus();
    }
  }, [loading, step]);

  const pushBot = (text, extra = {}) =>
    setMessages(prev => [...prev, { role: "bot", text, time: ts(), ...extra }]);
  const pushUser = (text) =>
    setMessages(prev => [...prev, { role: "user", text, time: ts() }]);

  // Init
  const initRef = useRef(false);
  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;
    pushBot("CBDT Engine initialising.\n\nWhat is your name?");
  }, []);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const val = input.trim();
    setInput("");
    pushUser(val);

    if (step === "name") {
      setName(val);
      pushBot(`Identity confirmed: ${val}.\n\nSelect your session protocol:`, { variant: "mode-select" });
      setStep("mode");
      return;
    }

    if (step === "session") {
      setLoading(true);
      try {
        const res  = await fetch(`${API}/session/chat`, {
          method: "POST", headers: authH,
          body: JSON.stringify({ session_id: sessionIdRef.current, message: val })
        });
        const data = await res.json();
        if (data.error) throw new Error(data.error);
        pushBot(data.reply);
        setTurn(data.turn);
        if (data.risk_flags?.length) setRiskFlags(f => [...f, ...data.risk_flags]);

        if (data.is_final) {
          await fetch(`${API}/session/finish`, {
            method: "POST", headers: authH,
            body: JSON.stringify({ session_id: sessionIdRef.current })
          });
          pushBot("✅ Session complete. Your psychological profile has been saved.", { variant: "done" });
          setStep("done");
        }
      } catch (e) {
        pushBot("Connection error. Please try again.", { variant: "error" });
      } finally {
        setLoading(false);
      }
    }
  };

  const handleModeSelect = async (key) => {
    const m = MODES.find(x => x.key === key);
    setModeKey(key);
    pushUser(`${m.icon} ${m.label}`);
    pushBot("Initialising session...", { variant: "loading" });
    setStep("starting");

    try {
      const res  = await fetch(`${API}/session/start`, {
        method: "POST", headers: authH,
        body: JSON.stringify({ name, mode: key })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setSessionId(data.session_id);
      sessionIdRef.current = data.session_id;
      setMessages(prev => {
        const filtered = prev.filter(x => x.variant !== "loading");
        return [...filtered, { role: "bot", text: data.opener, time: ts() }];
      });
      setStep("session");
      setTimeout(() => inputRef.current?.focus(), 100);
    } catch (e) {
      setMessages(prev => {
        const filtered = prev.filter(x => x.variant !== "loading");
        return [
          ...filtered,
          { role: "bot", text: "Failed to start session: " + e.message, time: ts(), variant: "error" }
        ];
      });
      setStep("mode");
    }
  };

const handleKeyDown = (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
    // Reset height after send
    e.target.style.height = "auto";
  }
};

  const isDone  = step === "done";
  const modeObj = MODES.find(m => m.key === modeKey);

  // Derive accent colour for progress indicator
  const accentColor = modeObj?.color ?? "#58a6ff";

  const handleInput = (e) => {
  setInput(e.target.value);
  e.target.style.height = "auto";
  e.target.style.height = e.target.scrollHeight + "px";
};
  return (
    <div className="bg-[#050b18] text-white flex flex-col overflow-hidden" style={{ height: "calc(100vh - 56px)" }}>

      {/* ── Internal Header ── */}
      <div className="border-b border-blue-900/30 px-8 py-4 flex items-center justify-between shrink-0">
        <span className="text-blue-400 font-semibold tracking-widest text-sm uppercase">
          Assessment 3 — CBDT
        </span>
        <div className="flex items-center gap-3 text-xs">
          {modeObj && (
            <span style={{ color: modeObj.color }} className="font-medium">
              {modeObj.label}
            </span>
          )}
          {(step === "session" || step === "done") && (
            <span
              className="border px-3 py-1 rounded-full"
              style={{ borderColor: accentColor + "55", color: accentColor, background: accentColor + "18" }}
            >
              Turn {turn} / 7
            </span>
          )}
          {riskFlags.length > 0 && (
            <span className="bg-red-900/30 border border-red-700/40 px-3 py-1 rounded-full text-red-400">
              ⚠ {riskFlags.length} Flag{riskFlags.length > 1 ? "s" : ""}
            </span>
          )}
        </div>
      </div>

      {/* ── Messages ── */}
      <div className="flex-1 p-8 overflow-y-auto space-y-4">
        {messages.map((m, i) => {

          // Mode selector bubble
          if (m.variant === "mode-select") return (
            <div key={i} className="flex justify-start">
              <div className="bg-[#0c1528] border border-blue-900/40 text-blue-100 rounded-2xl rounded-bl-sm px-4 py-3 max-w-xl w-full">
                <p className="text-sm leading-relaxed whitespace-pre-line mb-4">{m.text}</p>
                <div className="flex flex-col gap-2">
                  {MODES.map(mode => (
                    <button
                      key={mode.key}
                      onClick={() => step === "mode" && handleModeSelect(mode.key)}
                      className="flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition-all hover:bg-white/5"
                      style={{ borderColor: mode.color + "44", color: "#e2e8f0" }}
                      onMouseEnter={e => e.currentTarget.style.borderColor = mode.color}
                      onMouseLeave={e => e.currentTarget.style.borderColor = mode.color + "44"}
                    >
                      <span style={{ color: mode.color, fontSize: 18 }}>{mode.icon}</span>
                      <div>
                        <div className="text-sm font-semibold">{mode.label}</div>
                        <div className="text-[10px] text-slate-500 mt-0.5 tracking-widest uppercase">
                          {mode.sub}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
                <div className="text-[10px] mt-3 opacity-30">{m.time}</div>
              </div>
            </div>
          );

          // Loading bubble
          if (m.variant === "loading") return (
            <div key={i} className="flex justify-start">
              <div className="bg-[#0c1528] border border-blue-900/40 px-4 py-3 rounded-2xl rounded-bl-sm text-blue-400 text-sm animate-pulse">
                Initialising...
              </div>
            </div>
          );

          // Done bubble
          if (m.variant === "done") return (
            <div key={i}>
              <div className="flex justify-start">
                <div className="bg-[#0a1f10] border border-green-800/50 text-green-100 rounded-2xl rounded-bl-sm px-4 py-3 max-w-xl text-sm leading-relaxed whitespace-pre-line">
                  {m.text}
                  <div className="text-[10px] mt-2 opacity-30">{m.time}</div>
                </div>
              </div>
              <div className="flex justify-center mt-6">
                <button
                  onClick={() => navigate("/oc")}
                  className="bg-blue-600 hover:bg-blue-500 transition text-white text-sm font-semibold px-8 py-3 rounded-xl"
                >
                  Move to Assessment 4
                </button>
              </div>
            </div>
          );

          // Error bubble
          if (m.variant === "error") return (
            <div key={i} className="flex justify-center">
              <div className="bg-red-900/10 border border-red-700/30 text-red-400 px-4 py-2 rounded-xl text-xs">
                ⚠ {m.text}
              </div>
            </div>
          );

          // User bubble
          if (m.role === "user") return (
            <div key={i} className="flex justify-end">
              <div className="bg-blue-700/70 text-white rounded-2xl rounded-br-sm px-4 py-3 max-w-xl text-sm leading-relaxed whitespace-pre-line">
                {m.text}
              </div>
            </div>
          );

          // Bot bubble (default)
          return (
            <div key={i} className="flex justify-start">
              <div className="bg-[#0c1528] border border-blue-900/40 text-blue-100 rounded-2xl rounded-bl-sm px-4 py-3 max-w-xl text-sm leading-relaxed whitespace-pre-line">
                {m.text}
                <div className="text-[10px] mt-2 opacity-30">{m.time}</div>
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="flex justify-start">
            <div className="bg-[#0c1528] border border-blue-900/40 px-4 py-3 rounded-2xl rounded-bl-sm text-blue-400 text-sm animate-pulse">
              Analysing...
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* ── Input ── */}
      <div className="border-t border-blue-900/30 p-6 shrink-0">
        <div className="flex gap-3 justify-center">
          <textarea
  ref={inputRef}
  value={input}
  onChange={handleInput}
  onKeyDown={handleKeyDown}
  placeholder={isDone ? "Session complete." : "Type your response..."}
  disabled={isDone || loading}
  rows={1}
  className="w-full max-w-2xl bg-[#1b2435] rounded-xl px-4 py-3 text-sm outline-none
             border border-blue-900/40 focus:border-blue-500 transition-all
             placeholder-blue-900 disabled:opacity-40 disabled:cursor-not-allowed
             resize-none overflow-hidden leading-relaxed"
/>
          <button
            onClick={sendMessage}
            disabled={isDone || loading || step === "mode" || step === "starting"}
            className="bg-blue-600 hover:bg-blue-500 transition px-6 py-3 rounded-xl text-sm
                       font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Send
          </button>
        </div>
      </div>

    </div>
  );
}