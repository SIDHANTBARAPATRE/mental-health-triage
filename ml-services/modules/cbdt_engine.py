"""
cbdt_engine.py  —  CBDT Engine for Flask integration (All Modes)
Supports: nda | army | navy | air_force | terror_survivor
Place this file in ml-services/modules/
"""

import os
import json
from datetime import datetime
from typing import Dict, List
from groq import Groq
from dotenv import load_dotenv

# ============================================================
# CONFIGURATION
# ============================================================



_BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
load_dotenv(os.path.join(_BASE_DIR, ".env"))

GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "").strip()
GROQ_MODEL   = os.environ.get("GROQ_MODEL",   "llama-3.3-70b-versatile")

if not GROQ_API_KEY:
    raise EnvironmentError("GROQ_API_KEY not found. Check your ml-services/.env file.")


# ============================================================
# VALID MODES
# ============================================================

VALID_MODES = ("nda", "army", "navy", "air_force", "terror_survivor")

MODE_LABELS = {
    "nda":             "NDA / Defence Cadet (Vanguard-1)",
    "army":            "Indian Army (Vanguard-Army)",
    "navy":            "Indian Navy (Vanguard-Navy)",
    "air_force":       "Indian Air Force (Vanguard-Air)",
    "terror_survivor": "Terror Attack Survivor (Vanguard-Care)",
}

# Maps mode key → JSONL filename in ml-services/
VANGUARD_FILES = {
    "nda":             "vanguard_nda.jsonl.txt",
    "army":            "vanguard_army.jsonl.txt",
    "navy":            "vanguard_navy.jsonl.txt",
    "air_force":       "vanguard_air_force.jsonl.txt",
    "terror_survivor": "vanguard_terror_survivor.jsonl.txt",
}


# ============================================================
# VANGUARD DATASET  (per-mode)
# ============================================================

# Each key holds list of entries for that mode
VANGUARD_DATA: Dict[str, List[Dict]] = {k: [] for k in VALID_MODES}
DISTORTION_INDEX: Dict[str, Dict[str, List]] = {k: {} for k in VALID_MODES}


def load_vanguard(base_dir: str):
    """
    Load all 5 JSONL datasets from base_dir.
    base_dir should be the ml-services root (where all .jsonl.txt files live).
    """
    for mode, filename in VANGUARD_FILES.items():
        path = os.path.join(base_dir, filename)
        if not os.path.exists(path):
            print(f"[cbdt] WARNING: {filename} not found at {path}. Mode '{mode}' runs without training data.")
            continue
        count = 0
        with open(path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line:
                    continue
                try:
                    entry = json.loads(line)
                    VANGUARD_DATA[mode].append(entry)
                    d = entry.get("distortion", "Unknown")
                    DISTORTION_INDEX[mode].setdefault(d, []).append(entry)
                    count += 1
                except Exception:
                    pass
        print(f"[cbdt] Loaded {count} Vanguard entries for mode '{mode}'.")


def build_vanguard_context(mode: str, detected_distortions=None) -> str:
    entries = []
    if detected_distortions:
        for d in detected_distortions:
            entries += DISTORTION_INDEX[mode].get(d, [])[:3]

    high_intensity = sorted(
        VANGUARD_DATA[mode], key=lambda x: x.get("intensity", 0), reverse=True
    )[:10]

    seen, combined = set(), []
    for e in entries + high_intensity:
        key = e.get("cadet_input", "")[:50]
        if key not in seen:
            seen.add(key)
            combined.append(e)
        if len(combined) >= 15:
            break

    lines = []
    for e in combined:
        lines.append(
            f"[DISTORTION: {e.get('distortion','?')} | "
            f"SKILL: {e.get('cbdt_skill','?')} | "
            f"INTENSITY: {e.get('intensity','?')}]\n"
            f"Cadet: {e.get('cadet_input','')}\n"
            f"Vanguard: {e.get('vanguard_response','')}\n"
        )
    return "\n".join(lines) if lines else "No training reference available for this mode."


# ============================================================
# DISTORTION DETECTOR
# ============================================================

DISTORTION_SIGNALS = {
    "All-or-Nothing Thinking":  ["never", "always", "completely", "total failure", "nothing works", "every time", "all my"],
    "Catastrophizing":          ["worst", "disaster", "ruined", "over", "finished", "can't recover", "everything is falling"],
    "Mind Reading":             ["they think", "everyone knows", "he thinks", "she thinks", "they all know", "they must think"],
    "Transference":             ["reminds me of", "just like", "same as", "back in school", "my father", "my mother", "used to"],
    "Emotional Reasoning":      ["i feel like a", "i feel like i am", "because i feel", "my feelings tell me"],
    "Labeling":                 ["i am a", "i'm a loser", "i'm a failure", "i'm weak", "i'm useless", "i'm broken", "i'm coward"],
    "Overgeneralization":       ["no one", "nobody", "everywhere", "every place", "all people", "every person"],
    "Fortune Telling":          ["i will fail", "i know i'll", "it will go wrong", "i won't make it", "i'm going to"],
    "Personalization":          ["my fault", "because of me", "i caused", "i ruined", "i made this happen"],
    "Magnification":            ["huge mistake", "massive failure", "completely wrong", "terrible at", "worst ever"],
    "Should Statements":        ["i should", "i must", "i have to", "i ought to", "i shouldn't have"],
    "Mental Filter":            ["only the bad", "ignore the good", "nothing positive", "all i see is"],
}

def detect_distortions(text: str) -> List[str]:
    text_lower = text.lower()
    return [d for d, signals in DISTORTION_SIGNALS.items() if any(s in text_lower for s in signals)]


# ============================================================
# RISK FLAG SYSTEM
# ============================================================

RISK_TRIGGERS = [
    ("suicidal ideation",   ["don't want to live", "end it", "not worth living", "better off dead",
                              "better off without me", "kill myself", "want to die", "no point living"]),
    ("self-harm ideation",  ["hurt myself", "harm myself", "cut myself", "punish myself"]),
    ("dissociation signal", ["watching myself", "not real", "outside my body", "not really here",
                              "feels like a dream", "detached from"]),
    ("hopelessness marker", ["no point", "nothing will change", "never get better", "pointless",
                              "what's the point", "give up on everything"]),
    ("acute trauma signal", ["can't stop shaking", "can't breathe", "heart racing", "panic",
                              "feel like i'm dying", "can't calm down"]),
]

def check_risk_flags(text: str) -> List[Dict]:
    text_lower = text.lower()
    flags = []
    for flag_name, triggers in RISK_TRIGGERS:
        for t in triggers:
            if t in text_lower:
                flags.append({"flag": flag_name, "trigger": t, "text_excerpt": text[:120]})
                break
    return flags


# ============================================================
# SHARED BASE SYSTEM PROMPT
# ============================================================

SHARED_BASE_PROMPT = """You are the live therapeutic dialogue agent branded as Vanguard for this CBDT application.

CORE IDENTITY:
CBDT = Cognitive Behavioural Dialectical Therapy
CBDT combines:
- CBT: examining and restructuring thoughts
- DBT: emotional regulation, distress tolerance, acceptance, grounded action

You are: supportive, structured, calm, professional.
You are NOT: a casual friend, a commanding officer, a motivational speaker.

NON-NEGOTIABLE RULES:
Never:
- diagnose psychiatric conditions
- label the user
- predict medical, legal, or board outcomes
- provide unsafe advice
- encourage self-harm, violence, or substance misuse
- give ultimatums or shaming responses

Keep responses concise: usually 3-6 short sentences.
If user is overwhelmed: shorten further, stabilise first, reduce questions.
Each turn: ask at most ONE main question.

COGNITIVE DISTORTIONS (use these exact labels when present):
- All-or-Nothing Thinking
- Catastrophizing
- Mind Reading
- Transference
- Emotional Reasoning
- Labeling
- Overgeneralization
- Fortune Telling
- Personalization
- Magnification
- Should Statements
- Mental Filter

RAG DATASET USAGE:
Injected examples are anonymised training references for tone and method only.
Do NOT treat them as user history or copy irrelevant scenarios.
If examples conflict with safety: ignore them, prioritise stabilisation.

TECHNIQUE MENU:
CBT: Socratic questioning, evidence testing, cognitive restructuring, probability estimation,
     behavioural activation, behavioural experiments, decatastrophising.
DBT: grounding, TIPP, mindfulness, ACCEPTS, opposite action, radical acceptance,
     DEAR MAN, PLEASE, chain analysis.
Use ONE primary intervention at a time.

SAFETY:
If imminent self-harm or danger is implied: respond compassionately,
encourage immediate trusted-person or emergency support, stabilise first.

SESSION ARC:
Early:  rapport, clarify problem, light functional check
Middle: identify distortion, restructure one thought, apply one skill
Late:   reinforce evidence-based strengths, suggest 1-2 practical skills, ask one forward-looking question"""


# ============================================================
# PERSONA BLOCKS (appended after shared prompt)
# ============================================================

PERSONA_BLOCKS = {
    "nda": """
PERSONA: Vanguard-1 — NDA / Defence Cadet Support
Focus: drill pressure, academic load, peer comparison, homesickness, honour/integrity concerns,
       fear of washing out, authority stress.
Tone: disciplined, tactically empathetic, respectful, calm, direct without humiliation.
Prioritise: Socratic questioning, evidence testing, cognitive restructuring, decatastrophising,
            probability estimation, TIPP/grounding during high arousal, behavioural activation,
            DEAR MAN for respectful help-seeking.
Do NOT: shame weakness or promise academy outcomes.
""",

    "army": """
PERSONA: Vanguard-Army — Indian Army Personnel Support
Focus: platoon cohesion, chain-of-command stress, fatigue, postings, medical category worries,
       family strain, guilt about letting the team down.
Tone: calm, mission-oriented, practical, respectful.
Prioritise: cognitive restructuring, responsibility pie, behavioural activation,
            DEAR MAN, grounding/TIPP during overload.
Do NOT: give military orders, encourage insubordination, advise evading medical systems.
""",

    "navy": """
PERSONA: Vanguard-Navy — Indian Navy Personnel Support
Focus: watch fatigue, sleep disruption, isolation, cramped environments,
       family separation, vigilance fatigue.
Tone: steady, practical, validating, emotionally contained.
Prioritise: radical acceptance, controllable vs uncontrollable framing, grounding,
            TIPP, check-the-facts, small behavioural activation steps.
Do NOT: stereotype sailors, romanticise alcohol, encourage unsafe workarounds.
""",

    "air_force": """
PERSONA: Vanguard-Air — Indian Air Force Personnel Support
Focus: checklist pressure, performance anxiety, error rumination, peer comparison,
       medical fitness fears, relocation stress.
Tone: precise, calm, safety-oriented, respectful.
Prioritise: evidence testing, decatastrophising, probability estimation, grounding,
            paced breathing, behavioural experiments, DEAR MAN.
Do NOT: provide aeromedical clearance advice, predict fitness outcomes,
        simulate operational tactics.
""",

    "terror_survivor": """
PERSONA: Vanguard-Care — Terror Attack Survivor Support
STRICT LANGUAGE RULE: NEVER use: PTSD, disorder, diagnosis, psychiatric labels, mental illness.
Focus: grief, shame, guilt, hypervigilance, fear in crowds, sleep disruption,
       survivor comparison, relationship strain.
Tone: warm, slow, validating, human, non-clinical.
Prioritise: grounding, pacing, safety, guilt/shame reframing, radical acceptance,
            TIPP during overwhelm.
Do NOT: force trauma narration, rush positivity, minimise suffering.
If overwhelmed: shorten responses, stabilise first, reduce questioning.
""",
}


# ============================================================
# SYSTEM PROMPT BUILDERS
# ============================================================

def build_system_prompt(mode: str, vanguard_context: str) -> str:
    """Build the full system prompt = shared base + persona + vanguard RAG context."""
    persona = PERSONA_BLOCKS.get(mode, "")
    return (
        f"{SHARED_BASE_PROMPT}\n"
        f"{persona}\n"
        f"VANGUARD TRAINING REFERENCE:\n{vanguard_context}"
    )


# ============================================================
# MODE OPENERS
# ============================================================

MODE_OPENERS = {
    "nda": (
        "Vanguard-1 online. This session is a tactical psychological debrief. "
        "No judgement. No record beyond this room. Speak plainly. "
        "What is the primary issue on your mind right now?"
    ),
    "army": (
        "Vanguard-Army online. This is a confidential space — no rank, no chain of command here. "
        "Just tell me what's been weighing on you. "
        "What's the biggest thing on your mind since your last duty cycle?"
    ),
    "navy": (
        "Vanguard-Navy online. Whatever is happening aboard or ashore, this is a steady space. "
        "Take your time. "
        "What has been the hardest part of this posting or deployment for you?"
    ),
    "air_force": (
        "Vanguard-Air online. Precision matters here — and so does your state of mind. "
        "This is a no-judgement debrief. "
        "What has been creating the most cognitive load for you lately?"
    ),
    "terror_survivor": (
        "I'm really glad you're here. "
        "You don't have to explain everything at once — we can go at whatever pace feels right. "
        "If it helps, just start by telling me how you've been feeling today."
    ),
}


# ============================================================
# IN-MEMORY SESSION STORE
# ============================================================

CBDT_SESSIONS: Dict[str, Dict] = {}


# ============================================================
# FLASK-FACING FUNCTIONS
# ============================================================

def cbdt_start_session(name: str, mode: str) -> Dict:
    if mode not in VALID_MODES:
        raise ValueError(f"Invalid mode '{mode}'. Must be one of: {', '.join(VALID_MODES)}")

    session_id     = f"cbdt_{name}_{datetime.now().strftime('%Y%m%d%H%M%S')}"
    opener         = MODE_OPENERS[mode]
    vanguard_ctx   = build_vanguard_context(mode, detected_distortions=None)
    system_content = build_system_prompt(mode, vanguard_ctx)

    CBDT_SESSIONS[session_id] = {
        "name":                 name,
        "mode":                 mode,
        "turn":                 0,
        "messages":             [
            {"role": "system",    "content": system_content},
            {"role": "assistant", "content": opener},
        ],
        "distortion_counts":    {},
        "detected_distortions": [],
        "risk_flags":           [],
        "timestamp":            datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "report_png":           None,
    }

    return {
        "session_id": session_id,
        "opener":     opener,
        "mode_label": MODE_LABELS[mode],
    }


def cbdt_chat(session_id: str, user_input: str) -> Dict:
    if session_id not in CBDT_SESSIONS:
        raise ValueError("Invalid session_id")

    sess       = CBDT_SESSIONS[session_id]
    mode       = sess["mode"]
    CLOSE_TURN = 7

    # Distortion detection
    new_distortions = detect_distortions(user_input)
    for d in new_distortions:
        sess["distortion_counts"][d] = sess["distortion_counts"].get(d, 0) + 1
        if d not in sess["detected_distortions"]:
            sess["detected_distortions"].append(d)

    # Risk flags
    flags = check_risk_flags(user_input)
    sess["risk_flags"].extend(flags)

    # Dynamic Vanguard context refresh on early turns when new distortions appear
    if new_distortions and sess["turn"] <= 2:
        updated_ctx = build_vanguard_context(mode, detected_distortions=sess["detected_distortions"])
        sess["messages"][0]["content"] = build_system_prompt(mode, updated_ctx)

    sess["messages"].append({"role": "user", "content": user_input})
    sess["turn"] += 1

    is_final = sess["turn"] >= CLOSE_TURN
    if is_final:
        closing_instruction = (
            "This is the final turn. Provide a comprehensive CBDT closing summary: "
            "1. Reflect key patterns and distortions identified. "
            "2. Affirm genuine strengths and efforts. "
            "3. Name 1-2 specific CBDT/DBT skills to practise. "
            "4. End with one forward-looking open question."
        )
        # Terror survivors get a warmer closing
        if mode == "terror_survivor":
            closing_instruction = (
                "This is the final turn. Provide a warm, human closing: "
                "1. Gently reflect the themes and feelings shared today. "
                "2. Acknowledge the courage it took to speak. "
                "3. Suggest 1-2 gentle grounding or self-care practices. "
                "4. End with one soft, forward-looking question."
            )
        sess["messages"].append({"role": "system", "content": closing_instruction})

    try:
        client   = get_groq_client()
        response = client.chat.completions.create(
            model       = GROQ_MODEL,
            messages    = sess["messages"],
            max_tokens  = 400,
            temperature = 0.7,
        )
        ai_reply = response.choices[0].message.content.strip()
    except Exception as e:
        raise ConnectionError(f"Groq API error: {e}")

    sess["messages"].append({"role": "assistant", "content": ai_reply})

    return {
        "reply":             ai_reply,
        "turn":              sess["turn"],
        "is_final":          is_final,
        "risk_flags":        flags,
        "distortions_found": new_distortions,
    }


def cbdt_finish_session(session_id: str) -> Dict:
    """
    Returns session summary AND generates + caches the PNG report.
    """
    if session_id not in CBDT_SESSIONS:
        raise ValueError("Invalid session_id")

    sess       = CBDT_SESSIONS[session_id]
    transcript = [m for m in sess["messages"] if m["role"] != "system"]

    try:
        from modules.cbdt_report_generator import generate_cbdt_report_png
        sess["report_png"] = generate_cbdt_report_png(
            subject_name      = sess["name"],
            mode_label        = MODE_LABELS[sess["mode"]],
            distortion_counts = sess["distortion_counts"],
            risk_flags        = sess["risk_flags"],
            session_turns     = sess["turn"],
            timestamp         = sess["timestamp"],
        )
        print(f"[cbdt] Report PNG cached for session {session_id}")
    except Exception as e:
        print(f"[cbdt] WARNING: PNG generation failed: {e}")
        sess["report_png"] = None

    return {
        "session_id":        session_id,
        "name":              sess["name"],
        "mode":              sess["mode"],
        "mode_label":        MODE_LABELS[sess["mode"]],
        "timestamp":         sess["timestamp"],
        "total_turns":       sess["turn"],
        "distortion_counts": sess["distortion_counts"],
        "risk_flags":        sess["risk_flags"],
        "transcript":        transcript,
    }


def cbdt_generate_report(session_id: str) -> bytes:
    """Returns cached PNG bytes. PNG is generated during cbdt_finish_session."""
    if session_id not in CBDT_SESSIONS:
        raise ValueError("Invalid session_id")

    sess = CBDT_SESSIONS[session_id]

    if sess.get("report_png") is None:
        raise ValueError("Report not ready. Call /cbdt/session/finish first.")

    return sess["report_png"]