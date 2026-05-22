import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";

const API = `${import.meta.env.VITE_API_BASE_URL}/bae`;

const ts = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const PHASE_LABEL = {
  init:       "Initialising",
  setup:      "Session Setup",
  tat_intro:  "TAT — Instructions",
  tat:        "TAT — Thematic Apperception Test",
  wat_intro:  "WAT — Instructions",
  wat:        "WAT — Word Association Test",
  srt_intro:  "SRT — Instructions",
  srt:        "SRT — Situation Reaction Test",
  sdt_intro:  "SDT — Instructions",
  sdt:        "SDT — Self Description Test",
  ba_intro:   "BA  — Instructions",
  ba:         "BA  — Behavioural Activation",
  done:       "Assessment Complete"
};

export default function Bae() {
  const navigate  = useNavigate();
  const bottomRef = useRef(null);
  const inputRef  = useRef(null);

  const [messages,   setMessages]   = useState([]);
  const [input,      setInput]      = useState("");
  const [loading,    setLoading]    = useState(false);
  const [phase,      setPhase]      = useState("setup");
  const [progress,   setProgress]   = useState("");

  const [sessionId,  setSessionId]  = useState(null);
  const sessionIdRef = useRef(null);
  const [setupStep,  setSetupStep]  = useState("name");
  const [setupData,  setSetupData]  = useState({ name: "", target: "", attempt: "" });

  const [tatPicture, setTatPicture] = useState(1);
  const [useImages,  setUseImages]  = useState(true);
  const useImagesRef = useRef(true);
  const [tatScene,   setTatScene]   = useState(null);

  const [watWords,   setWatWords]   = useState([]);
  const [watIndex,   setWatIndex]   = useState(0);
  const [watBatch,   setWatBatch]   = useState([]);

  const [srtList,    setSrtList]    = useState([]);
  const [srtIndex,   setSrtIndex]   = useState(0);

  const [sdtList,    setSdtList]    = useState([]);
  const [sdtIndex,   setSdtIndex]   = useState(0);

  const [baList,     setBaList]     = useState([]);
  const [baIndex,    setBaIndex]    = useState(0);
  const [baBatch,    setBaBatch]    = useState([]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);
  useEffect(() => {
    if (!loading && phase !== "done") inputRef.current?.focus();
  }, [loading, phase, tatScene, watIndex, srtIndex, sdtIndex, baIndex]);

  const pushBot = (text, extra = {}) =>
    setMessages(prev => [...prev, { role: "bot", text, time: ts(), ...extra }]);

  // Guard against React 18 Strict Mode double-invoke
  const initRef = useRef(false);
  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;
    pushBot("BAE Engine initialising.\n\nPlease enter your full name to begin.");
  }, []);

  const pushUser = (text) =>
    setMessages(prev => [...prev, { role: "user", text, time: ts() }]);

  const pushAssessment = (a) => {
    const bar = "█".repeat(a.overall_score) + "░".repeat(10 - a.overall_score);
    const sig = a.ba_signal?.toUpperCase() || "—";
    const str = a.strengths?.join("  ·  ") || "—";
    const dev = a.development_areas?.join("  ·  ") || "—";
    pushBot(
      `Score: ${a.overall_score}/10  ${bar}   Signal: ${sig}\n\n✅ ${str}\n📌 ${dev}\n\n${a.assessor_note || ""}`,
      { variant: "assessment" }
    );
  };

  const token = localStorage.getItem("token");
  const authH = { "Content-Type": "application/json", "Authorization": `Bearer ${token}` };

  const apiPost = async (path, body) => {
    const r = await fetch(`${API}${path}`, { method: "POST", headers: authH, body: JSON.stringify(body) });
    return r.json();
  };

  const apiGet = async (path) => {
    const r = await fetch(`${API}${path}`, { headers: { "Authorization": `Bearer ${token}` } });
    return r.json();
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const val = input.trim();
    setInput("");
    pushUser(val);

    if (phase === "setup") {
      if (setupStep === "name") {
        setSetupData(d => ({ ...d, name: val }));
        setSetupStep("target");
        pushBot(`Hello ${val}.\n\nWhat is your target service? (e.g. NDA, CDS, AFCAT, SSB)`);
        return;
      }
      if (setupStep === "target") {
        setSetupData(d => ({ ...d, target: val }));
        setSetupStep("attempt");
        pushBot("Which attempt is this? (enter a number, e.g. 1)");
        return;
      }
      if (setupStep === "attempt") {
        const finalData = { ...setupData, attempt: val };
        setSetupData(finalData);
        setLoading(true);
        try {
          const data = await apiPost("/session/start", {
            name: finalData.name, target: finalData.target, attempt: finalData.attempt
          });
          setSessionId(data.session_id);
          sessionIdRef.current = data.session_id;
          pushBot(
            `Session created.\n\nName: ${finalData.name}  |  Target: ${finalData.target}  |  Attempt: ${finalData.attempt}\n\n` +
            `You will now complete 5 assessments:\n` +
            `  1. TAT — Thematic Apperception Test  (12 pictures)\n` +
            `  2. WAT — Word Association Test  (60 words)\n` +
            `  3. SRT — Situation Reaction Test  (30 situations)\n` +
            `  4. SDT — Self Description Test  (4 perspectives)\n` +
            `  5. BA  — Behavioural Activation  (5 patterns)\n\n` +
            `Before TAT begins — TAT images are available on the server.\n\nType  yes  to use images with descriptions, or  skip  to use text descriptions only.`
          );
          setPhase("tat_upload");
        } catch (e) {
          pushBot("Error creating session. Please refresh and try again.");
        } finally {
          setLoading(false);
        }
        return;
      }
    }

    if (phase === "tat_upload") {
      if (val.toLowerCase() === "yes") {
        setUseImages(true); useImagesRef.current = true;
        setPhase("tat_intro");
        pushBot("Images enabled.\n\nType  start  to begin TAT.");
      } else if (val.toLowerCase() === "skip") {
        setUseImages(false); useImagesRef.current = false;
        setPhase("tat_intro");
        pushBot("Text descriptions only.\n\nType  start  to begin TAT.");
      } else {
        pushBot("Please type  yes  to use images or  skip  for text descriptions only.");
      }
      return;
    }

    if (phase === "tat_intro") {
      if (val.toLowerCase() !== "start") { pushBot("Type  start  to begin TAT."); return; }
      pushBot(
        `TAT — THEMATIC APPERCEPTION TEST\n\n` +
        `You will see 12 picture descriptions. For each, write a DRAMATIC story covering:\n` +
        `  1. Current Situation\n  2. Preceding Events\n  3. Thoughts & Feelings\n  4. Outcome\n\n` +
        `Make your story as dramatic as possible. Press Enter to submit each story.\n\nLoading Picture 1...`
      );
      setPhase("tat"); setTatPicture(1); setProgress("1 / 12");
      await loadTatScene(1, sessionIdRef.current, useImagesRef.current);
      return;
    }

    if (phase === "tat") {
      setLoading(true);
      try {
        const data = await apiPost("/tat/submit", { session_id: sessionIdRef.current, picture: tatPicture, story: val });
        pushAssessment(data.assessment);
        const next = tatPicture + 1;
        if (next <= 12) {
          setTatPicture(next); setProgress(`${next} / 12`);
          await loadTatScene(next, sessionIdRef.current, useImagesRef.current);
        } else {
          pushBot("✅ TAT Complete.\n\nType  start  to begin WAT — Word Association Test.");
          setPhase("wat_intro"); setProgress("");
        }
      } catch (e) { pushBot("Error submitting story. Please try again.");
      } finally { setLoading(false); }
      return;
    }

    if (phase === "wat_intro") {
      if (val.toLowerCase() !== "start") { pushBot("Type  start  to begin WAT."); return; }
      setLoading(true);
      try {
        const data = await apiGet("/wat/words?mode=full");
        setWatWords(data.words); setWatIndex(0); setWatBatch([]);
        setPhase("wat"); setProgress("1 / " + data.words.length);
        pushBot(`WAT — WORD ASSOCIATION TEST\n\nWrite the FIRST complete sentence that comes to mind for each word.\nBe fast — speed reveals your patterns.\n\nWORD 1 / ${data.words.length}:  ${data.words[0].toUpperCase()}`);
      } catch (e) { pushBot("Error loading WAT words. Please try again.");
      } finally { setLoading(false); }
      return;
    }

    if (phase === "wat") {
      const newBatch = [...watBatch, { word: watWords[watIndex], response: val }];
      setWatBatch(newBatch);
      const next = watIndex + 1;
      if (next < watWords.length) {
        setWatIndex(next); setProgress(`${next + 1} / ${watWords.length}`);
        pushBot(`WORD ${next + 1} / ${watWords.length}:  ${watWords[next].toUpperCase()}`);
      } else {
        setLoading(true);
        try {
          const data = await apiPost("/wat/submit", { session_id: sessionIdRef.current, responses: newBatch });
          const wa = data.assessment;
          pushBot(`✅ WAT Complete.\n\nPositivity: ${wa.overall_positivity}/10  |  Approach: ${wa.approach_tendency}/10\nStability:  ${wa.emotional_stability}/10  |  Reframing: ${wa.stress_word_reframing}/10\n\n${wa.assessor_note || ""}\n\nType  start  to begin SRT — Situation Reaction Test.`);
          setPhase("srt_intro"); setProgress("");
        } catch (e) { pushBot("Error submitting WAT. Please try again.");
        } finally { setLoading(false); }
      }
      return;
    }

    if (phase === "srt_intro") {
      if (val.toLowerCase() !== "start") { pushBot("Type  start  to begin SRT."); return; }
      setLoading(true);
      try {
        const data = await apiGet("/srt/situations?mode=full");
        setSrtList(data.situations); setSrtIndex(0);
        setPhase("srt"); setProgress("1 / " + data.situations.length);
        const s = data.situations[0];
        pushBot(`SRT — SITUATION REACTION TEST\n\nWrite what YOU would ACTUALLY do. Start with "I would..."\n\nSITUATION 1 / ${data.situations.length}  [${s.olq.toUpperCase()}]\n\n${s.s}`);
      } catch (e) { pushBot("Error loading SRT. Please try again.");
      } finally { setLoading(false); }
      return;
    }

    if (phase === "srt") {
      setLoading(true);
      try {
        const sit  = srtList[srtIndex];
        const data = await apiPost("/srt/submit", { session_id: sessionIdRef.current, situation_id: sit.id, response: val });
        pushAssessment(data.assessment);
        const next = srtIndex + 1;
        if (next < srtList.length) {
          setSrtIndex(next); setProgress(`${next + 1} / ${srtList.length}`);
          const ns = srtList[next];
          pushBot(`SITUATION ${next + 1} / ${srtList.length}  [${ns.olq.toUpperCase()}]\n\n${ns.s}`);
        } else {
          pushBot("✅ SRT Complete.\n\nType  start  to begin SDT — Self Description Test.");
          setPhase("sdt_intro"); setProgress("");
        }
      } catch (e) { pushBot("Error submitting response. Please try again.");
      } finally { setLoading(false); }
      return;
    }

    if (phase === "sdt_intro") {
      if (val.toLowerCase() !== "start") { pushBot("Type  start  to begin SDT."); return; }
      setLoading(true);
      try {
        const data = await apiGet("/sdt/perspectives");
        setSdtList(data.perspectives); setSdtIndex(0);
        setPhase("sdt"); setProgress("1 / " + data.perspectives.length);
        const p = data.perspectives[0];
        pushBot(`SDT — SELF DESCRIPTION TEST\n\nAim for 80–120 words. Honesty over idealism.\n\nPERSPECTIVE 1 / ${data.perspectives.length} — ${p.perspective.toUpperCase()}\n\n${p.prompt}`);
      } catch (e) { pushBot("Error loading SDT. Please try again.");
      } finally { setLoading(false); }
      return;
    }

    if (phase === "sdt") {
      setLoading(true);
      try {
        const p    = sdtList[sdtIndex];
        const data = await apiPost("/sdt/submit", { session_id: sessionIdRef.current, perspective_id: p.id, response: val });
        pushAssessment(data.assessment);
        const next = sdtIndex + 1;
        if (next < sdtList.length) {
          setSdtIndex(next); setProgress(`${next + 1} / ${sdtList.length}`);
          const np = sdtList[next];
          pushBot(`PERSPECTIVE ${next + 1} / ${sdtList.length} — ${np.perspective.toUpperCase()}\n\n${np.prompt}`);
        } else {
          pushBot("✅ SDT Complete.\n\nType  start  to begin BA — Behavioural Activation Assessment.");
          setPhase("ba_intro"); setProgress("");
        }
      } catch (e) { pushBot("Error submitting response. Please try again.");
      } finally { setLoading(false); }
      return;
    }

    if (phase === "ba_intro") {
      if (val.toLowerCase() !== "start") { pushBot("Type  start  to begin BA."); return; }
      setLoading(true);
      try {
        const data = await apiGet("/ba/patterns");
        setBaList(data.patterns); setBaIndex(0); setBaBatch([]);
        setPhase("ba"); setProgress("1 / " + data.patterns.length);
        const b = data.patterns[0];
        pushBot(`BA — BEHAVIOURAL ACTIVATION ASSESSMENT\n\nAnswer honestly — not how you wish you behaved.\n\nPATTERN A — ${b.pattern.toUpperCase()}\n\n${b.q}`);
      } catch (e) { pushBot("Error loading BA. Please try again.");
      } finally { setLoading(false); }
      return;
    }

    if (phase === "ba") {
      const b        = baList[baIndex];
      const newBatch = [...baBatch, { id: b.id, pattern: b.pattern, question: b.q, response: val }];
      setBaBatch(newBatch);
      const next = baIndex + 1;
      if (next < baList.length) {
        setBaIndex(next); setProgress(`${next + 1} / ${baList.length}`);
        const nb = baList[next];
        pushBot(`PATTERN ${nb.id} — ${nb.pattern.toUpperCase()}\n\n${nb.q}`);
      } else {
        setLoading(true);
        try {
          await apiPost("/ba/submit", { session_id: sessionIdRef.current, responses: newBatch });
          const fin = await apiPost("/session/finish", { session_id: sessionIdRef.current });
          pushBot("✅ All assessments complete.\n\nGenerating your report...");
          setPhase("done"); setProgress("");
          try {
            await fetch(`${API}/session/report?session_id=${sessionIdRef.current}`, {
              headers: { Authorization: `Bearer ${token}` }
            });
            pushBot("✅ Report saved successfully. Thank you for completing the BAE assessment.");
          } catch { pushBot("Your response has been recorded. Thank you."); }
        } catch (e) { pushBot("Error finishing session. Please try again.");
        } finally { setLoading(false); }
      }
      return;
    }

    if (phase === "done") pushBot("This session has ended. Your results have been saved.");
  };

  const loadTatScene = async (n, sid, showImg = true) => {
    try {
      const data = await apiGet(`/tat/scene/${n}?session_id=${sid}`);
      setTatScene(data);
      pushBot(
        `PICTURE ${n} / 12\n\n${data.description}\n\nWrite your DRAMATIC story covering all 4 elements:\n` +
        `1. Current Situation  2. Preceding Events  3. Thoughts & Feelings  4. Outcome`,
        { image_b64: showImg ? data.image_b64 : null }
      );
    } catch (e) { pushBot(`Error loading picture ${n}. Please type your story anyway.`); }
  };

const handleKeyDown = (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
    // Reset height after send
    e.target.style.height = "auto";
  }
};

  const isDone     = phase === "done";
  const phaseLabel = PHASE_LABEL[phase] || phase;

  const handleInput = (e) => {
  setInput(e.target.value);
  e.target.style.height = "auto";
  e.target.style.height = e.target.scrollHeight + "px";
};

  return (
    <div className="bg-[#050b18] text-white flex flex-col overflow-hidden" style={{height: "calc(100vh - 56px)"}}>

      {/* ── Header ── */}
      <div className="border-b border-blue-900/30 px-8 py-4 flex items-center justify-between shrink-0">
        <span className="text-blue-400 font-semibold tracking-widest text-sm uppercase">
          Assessment 2 — BAE
        </span>
        <div className="flex items-center gap-3 text-xs">
          <span className="text-blue-300">{phaseLabel}</span>
          {progress && (
            <span className="bg-blue-900/40 border border-blue-700/40 px-3 py-1 rounded-full text-blue-300">
              {progress}
            </span>
          )}
        </div>
      </div>

      {/* ── Messages ── */}
      <div className="flex-1 p-8 overflow-y-auto space-y-4">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`px-4 py-3 rounded-2xl max-w-xl whitespace-pre-line text-sm leading-relaxed
              ${m.role === "user"
                ? "bg-blue-700/70 text-white rounded-br-sm"
                : m.variant === "assessment"
                  ? "bg-[#0a1f10] border border-green-800/50 text-green-100 rounded-bl-sm"
                  : "bg-[#0c1528] border border-blue-900/40 text-blue-100 rounded-bl-sm"}`}>

              {m.image_b64 && (
                <img
                  src={`data:image/jpeg;base64,${m.image_b64}`}
                  alt="TAT"
                  className="rounded-xl mb-3 max-w-full max-h-64 object-contain border border-blue-900/30"
                />
              )}

              {m.text}

              <div className="text-[10px] mt-2 opacity-30">{m.time}</div>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="bg-[#0c1528] border border-blue-900/40 px-4 py-3 rounded-2xl rounded-bl-sm text-blue-400 text-sm animate-pulse">
              Analysing...
            </div>
          </div>
        )}

        {isDone && (
          <div className="flex justify-center mt-6">
            <button
              onClick={() => navigate("/cbdt")}
              className="bg-blue-600 hover:bg-blue-500 transition text-white text-sm font-semibold px-8 py-3 rounded-xl"
            >
              Move to Assessment 3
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