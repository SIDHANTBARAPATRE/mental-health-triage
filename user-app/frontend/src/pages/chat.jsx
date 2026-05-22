import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";

const MAX_TURNS = 8;
const API = `${import.meta.env.VITE_API_BASE_URL}/mi`;

const FOCUS_LABELS = {
  "1": "Motivation to Join Defence",
  "2": "Handling Setbacks and Failures",
  "3": "Discipline and Routine Building",
  "4": "Fear or Self-Doubt About Selection",
  "5": "Long-Term Commitment and Sacrifice",
};

// ── Read EMA context written by EMA.jsx after submission ──
function loadEmaContext() {
  try {
    const handoff    = JSON.parse(localStorage.getItem("emaMiHandoff") || "null");
    const ema_export = JSON.parse(localStorage.getItem("emaExport")    || "null");
    const user_type  = localStorage.getItem("emaUserType");
    return { handoff, ema_export, user_type };
  } catch {
    return { handoff: null, ema_export: null, user_type: null };
  }
}

export default function Chat() {
  const navigate = useNavigate();
  const emaCtx   = loadEmaContext(); // read once at mount

  const [messages, setMessages]     = useState([
    { role: "assistant", content: "Please enter your name." },
  ]);
  const [apiMessages, setApiMessages] = useState([]);
  const [input, setInput]             = useState("");
  const [phase, setPhase]             = useState("name");
  const [focusChoice, setFocusChoice] = useState("");
  const [turnCount, setTurnCount]     = useState(0);
  const [loading, setLoading]         = useState(false);

  const apiMessagesRef = useRef([]);
  const focusChoiceRef = useRef("");
  const emaCtxRef      = useRef(emaCtx); // stable ref so async callbacks always see latest
  const bottomRef      = useRef(null);
  const inputRef       = useRef(null);

  useEffect(() => { apiMessagesRef.current = apiMessages; },  [apiMessages]);
  useEffect(() => { focusChoiceRef.current = focusChoice; },  [focusChoice]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);
  useEffect(() => {
    if (!loading && phase !== "done" && phase !== "finishing") inputRef.current?.focus();
  }, [loading, phase]);

  const token = localStorage.getItem("token");
  const authHeaders = {
    "Content-Type":  "application/json",
    "Authorization": `Bearer ${token}`,
  };

  const pushAssistant = (content) =>
    setMessages(prev => [...prev, { role: "assistant", content }]);
  const pushUser = (content) =>
    setMessages(prev => [...prev, { role: "user", content }]);

  // Build body for /api/mi/start — always include EMA context
  const miStartBody = (focus_choice) => ({
    focus_choice,
    user_type:  emaCtxRef.current.user_type,
    ema_export: emaCtxRef.current.ema_export,
  });

  // Shared helper: call /api/mi/start and transition to "chat"
  const startMiSession = async (focus_choice) => {
    const res  = await fetch(`${API}/start`, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify(miStartBody(focus_choice)),
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error);

    setApiMessages(data.messages);
    apiMessagesRef.current = data.messages;

    const fc = data.focus_choice || focus_choice;
    setFocusChoice(fc);
    focusChoiceRef.current = fc;

    pushAssistant(data.opener);
    setPhase("chat");
  };

  const finishSession = async (finalMessages) => {
    try {
      const res = await fetch(`${API}/finish`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({
          focus_choice: focusChoiceRef.current,
          messages:     finalMessages,
          user_type:    emaCtxRef.current.user_type,
          ema_export:   emaCtxRef.current.ema_export,
        }),
      });
      if (!res.ok) throw new Error("Finish failed");
    } catch (err) {
      console.error("finishSession error:", err);
    } finally {
      pushAssistant("Your response has been recorded. Thank you.");
      setPhase("done");
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userInput = input.trim();
    setInput("");
    pushUser(userInput);

    // ── Phase: name ───────────────────────────────────────────
    if (phase === "name") {
      const trauma = emaCtxRef.current.handoff?.session_mode === "trauma_informed";

      if (trauma) {
        // Trauma pathway — skip focus menu, go straight to MI
        pushAssistant(
          `Hello ${userInput}. Your wellbeing check-in will guide this conversation.\n\n` +
          "Starting a supportive session now..."
        );
        setLoading(true);
        try {
          await startMiSession("trauma");
        } catch {
          pushAssistant("Error starting session. Please try again.");
        } finally {
          setLoading(false);
        }
        return;
      }

      // Defence pathway — show focus menu with optional EMA recommendation
      const rec = emaCtxRef.current.handoff?.primary_focus_choice;
      let focusText =
        `Hello ${userInput}. Select a focus area for this MI session:\n\n` +
        Object.entries(FOCUS_LABELS)
          .map(([k, v]) => {
            const tag = k === String(rec) ? "  ← recommended from your EMA check-in" : "";
            return `${k}. ${v}${tag}`;
          })
          .join("\n");

      if (emaCtxRef.current.handoff?.context_summary) {
        focusText += `\n\n(From your check-in: ${emaCtxRef.current.handoff.context_summary})`;
      }

      pushAssistant(focusText);
      setPhase("focus");
      return;
    }

    // ── Phase: focus ──────────────────────────────────────────
    if (phase === "focus") {
      if (!FOCUS_LABELS[userInput]) {
        pushAssistant("Please choose a number between 1 and 5.");
        return;
      }
      setLoading(true);
      try {
        await startMiSession(userInput);
      } catch {
        pushAssistant("Error starting session. Please try again.");
      } finally {
        setLoading(false);
      }
      return;
    }

    // ── Phase: chat ───────────────────────────────────────────
    if (phase === "chat") {
      const newTurn = turnCount + 1;
      const isFinal = newTurn >= MAX_TURNS;
      const updated = [...apiMessagesRef.current, { role: "user", content: userInput }];
      setLoading(true);
      try {
        const res  = await fetch(`${API}/chat`, {
          method: "POST",
          headers: authHeaders,
          body: JSON.stringify({ messages: updated, is_final: isFinal }),
        });
        const data = await res.json();
        if (data.error) throw new Error(data.error);

        setApiMessages(data.messages);
        apiMessagesRef.current = data.messages;
        setTurnCount(newTurn);
        pushAssistant(data.reply);

        if (isFinal) {
          setPhase("finishing");
          await finishSession(data.messages);
        }
      } catch {
        pushAssistant("Error connecting to AI service.");
      } finally {
        setLoading(false);
      }
      return;
    }

    // ── Phase: done / finishing ───────────────────────────────
    if (phase === "done" || phase === "finishing") {
      pushAssistant("This session has ended. Refresh the page to start a new one.");
    }
  };

  const handleEndSession = async () => {
    if (phase !== "chat" || loading) return;
    setPhase("finishing");
    setLoading(true);
    await finishSession(apiMessagesRef.current);
    setLoading(false);
  };

const handleKeyDown = (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
    // Reset height after send
    e.target.style.height = "auto";
  }
};

  const isDone = phase === "done" || phase === "finishing";

  const handleInput = (e) => {
  setInput(e.target.value);
  e.target.style.height = "auto";
  e.target.style.height = e.target.scrollHeight + "px";
};
  return (
    <div className="bg-[#050b18] text-white flex flex-col overflow-hidden" style={{ height: "calc(100vh - 56px)" }}>

      {/* ── Header ── */}
      <div className="border-b border-blue-900/30 px-8 py-4 flex items-center justify-between shrink-0">
        <span className="text-blue-400 font-semibold tracking-widest text-sm uppercase">
          Assessment 1 — MI
        </span>
        {phase === "chat" && (
          <div className="flex items-center gap-4">
            <span className="text-xs text-blue-500">Turn {turnCount} / {MAX_TURNS}</span>
            {emaCtx.handoff && (
              <span className="text-xs text-green-500/80">EMA linked</span>
            )}
            <button
              onClick={handleEndSession}
              className="text-xs text-red-400 border border-red-800 px-3 py-1 rounded-lg hover:bg-red-900/30 transition"
            >
              End Session
            </button>
          </div>
        )}
      </div>

      {/* ── Messages ── */}
      <div className="flex-1 p-8 overflow-y-auto space-y-4">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`px-4 py-3 rounded-2xl max-w-xl whitespace-pre-line text-sm leading-relaxed
              ${m.role === "user"
                ? "bg-blue-700/70 text-white rounded-br-sm"
                : "bg-[#0c1528] border border-blue-900/40 text-blue-100 rounded-bl-sm"}`}>
              {m.content}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="bg-[#0c1528] border border-blue-900/40 px-4 py-3 rounded-2xl rounded-bl-sm text-blue-400 text-sm animate-pulse">
              Thinking...
            </div>
          </div>
        )}

        {phase === "done" && (
          <div className="flex justify-center mt-6">
            <button
              onClick={() => navigate("/bae")}
              className="bg-blue-600 hover:bg-blue-500 transition text-white text-sm font-semibold px-8 py-3 rounded-xl"
            >
              Move to Assessment 2
            </button>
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
            disabled={isDone || loading}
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