import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const API = `${import.meta.env.VITE_API_BASE_URL}`;

export default function EMA() {
  const navigate = useNavigate();

  const [questions, setQuestions]   = useState([]);
  const [current, setCurrent]       = useState(0);
  const [answers, setAnswers]       = useState([]);
  const [userType, setUserType]     = useState("nda"); // default; adjust to your flow

  const token = localStorage.getItem("token");

  // Fetch questions — uses user_type param so backend routes to correct model
  useEffect(() => {
    fetch(`${API}/ema/questions?user_type=${userType}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(res => res.json())
      .then(data => {
        const list = [];
        Object.keys(data.sections).forEach(section => {
          data.sections[section].forEach(q => {
            list.push({ section, question: q });
          });
        });
        setQuestions(list);
      })
      .catch(err => console.error("Failed to load questions", err));
  }, [token, userType]);

  const handleAnswer = (value) => {
    const updated = [...answers];
    updated[current] = value;
    setAnswers(updated);
  };

  const nextQuestion = () => {
    if (!answers[current]) {
      alert("Please select a score (1-5)");
      return;
    }
    if (current < questions.length - 1) {
      setCurrent(current + 1);
    } else {
      submitAssessment();
    }
  };

  const submitAssessment = async () => {
    // Group flat answers back into sections
    const grouped = {};
    questions.forEach((q, index) => {
      if (!grouped[q.section]) grouped[q.section] = [];
      grouped[q.section].push(answers[index]);
    });

    try {
      const res = await fetch(`${API}/ema/submit`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          user_type: userType,
          answers:   grouped,
        }),
      });

      const data = await res.json();
      console.log("EMA Result:", data);

      // ── Persist for Chat.jsx to consume ──────────────────────
      localStorage.setItem("emaResult",    JSON.stringify(data));
      localStorage.setItem("emaCompleted", "true");
      localStorage.setItem("emaUserType",  data.user_type || userType);

      // MI handoff — used by Chat.jsx to personalise focus and tone
      if (data.mi_handoff) {
        localStorage.setItem("emaMiHandoff", JSON.stringify(data.mi_handoff));
      }

      // Full EMA export document — passed to /api/mi/start & /finish
      if (data.ema_export) {
        localStorage.setItem("emaExport", JSON.stringify(data.ema_export));
      }
      // ─────────────────────────────────────────────────────────

      navigate("/chat");
    } catch (error) {
      console.error("Submission error:", error);
    }
  };

  if (questions.length === 0) {
    return (
      <div className="min-h-screen bg-[#050b18] text-white flex items-center justify-center">
        Loading Assessment...
      </div>
    );
  }

  const q = questions[current];

  return (
    <div className="min-h-screen bg-[#050b18] text-white flex items-center justify-center">
      <div className="w-[650px] bg-[#0b1226] p-10 rounded-xl border border-blue-900/40">

        <h2 className="text-xl font-semibold mb-4">EMA Assessment</h2>

        <p className="text-sm text-gray-400 mb-6">
          Question {current + 1} of {questions.length}
        </p>

        <p className="text-lg mb-8">{q.question}</p>

        {/* Rating Buttons */}
        <div className="flex justify-between mb-8">
          {[1, 2, 3, 4, 5].map(num => (
            <button
              key={num}
              onClick={() => handleAnswer(num)}
              className={`w-12 h-12 rounded-lg border transition ${
                answers[current] === num
                  ? "bg-blue-600 border-blue-400"
                  : "border-gray-600 hover:border-blue-400"
              }`}
            >
              {num}
            </button>
          ))}
        </div>

        {/* Next / Submit Button */}
        <button
          onClick={nextQuestion}
          className="w-full bg-blue-600 hover:bg-blue-700 py-3 rounded-lg font-semibold"
        >
          {current === questions.length - 1 ? "Submit Assessment" : "Next Question"}
        </button>

      </div>
    </div>
  );
}