import json
import os
import urllib.request
import urllib.error
from datetime import datetime
from typing import Dict, List, Optional
from dotenv import load_dotenv

from modules.ema import load_ema_export_for_mi, EMA_USER_TYPES

# ==========================================
# CONFIGURATION
# ==========================================


_BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
load_dotenv(os.path.join(_BASE_DIR, ".env"))

GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "").strip()
GROQ_URL     = os.environ.get("GROQ_URL",     "https://api.groq.com/openai/v1/chat/completions")
MODEL_NAME   = os.environ.get("GROQ_MODEL",   "llama-3.3-70b-versatile")
TRANSCRIPT_DIR = "mi_sessions"  

if not GROQ_API_KEY:
    raise EnvironmentError("GROQ_API_KEY not found. Check your ml-services/.env file.")

# ==========================================
# FOCUS AREAS (defence cadet — keys "1"–"5")
# ==========================================

FOCUS_AREAS = {
    "1": {
        "key":   "motivation",
        "label": "Motivation to Join Defence",
        "opener": (
            "I'd like to understand what drew you toward a career in defence. "
            "What does joining the armed forces mean to you personally?"
        ),
    },
    "2": {
        "key":   "setbacks",
        "label": "Handling Setbacks and Failures",
        "opener": (
            "Preparation for defence can be tough, and setbacks are part of the journey. "
            "Tell me about a recent time things didn't go the way you planned — "
            "what happened, and how did you respond?"
        ),
    },
    "3": {
        "key":   "discipline",
        "label": "Discipline and Routine Building",
        "opener": (
            "Building consistent daily habits is one of the hardest parts of preparation. "
            "Walk me through what your current routine looks like — "
            "what's working, and where does it tend to break down?"
        ),
    },
    "4": {
        "key":   "self_doubt",
        "label": "Fear or Self-Doubt About Selection",
        "opener": (
            "It takes honesty to acknowledge doubt, and that honesty is itself a strength. "
            "What are the thoughts or fears that tend to creep in when you think about selection?"
        ),
    },
    "5": {
        "key":   "commitment",
        "label": "Long-Term Commitment and Sacrifice",
        "opener": (
            "A defence career asks for real sacrifice — time, comfort, personal priorities. "
            "When you think about what this path will genuinely cost you, "
            "what comes to mind first?"
        ),
    },
}

TRAUMA_FOCUS = {
    "key":   "trauma_wellbeing",
    "label": "Personal Wellbeing and Recovery",
}

# User-type flavour for Groq (defence paths only)
USER_TYPE_MI_NOTES = {
    "nda": (
        "The participant is an NDA cadet in tri-service academy training. "
        "Reference academy life (drills, academics, peer standards, honour code) when relevant."
    ),
    "army": (
        "The participant is Army personnel. "
        "Reference section cohesion, field routine, chain-of-command stress, and service identity when relevant."
    ),
    "navy": (
        "The participant is Navy personnel. "
        "Reference sea duty, watch fatigue, isolation from family, and safety-critical vigilance when relevant."
    ),
    "air_force": (
        "The participant is Air Force personnel. "
        "Reference high-attention roles, procedural standards, performance pressure, and medical fitness anxiety when relevant."
    ),
}

FINAL_TURN_INSTRUCTION = (
    "FINAL TURN: Wrap up the session now with a warm MI summary and one forward-looking open question."
)


# ==========================================
# EMA CONTEXT FOR MI
# ==========================================

def resolve_ema_context(
    name: str,
    user_type: Optional[str] = None,
    ema_export: Optional[Dict] = None,
) -> Optional[Dict]:
    """Return full EMA export document, or None if unavailable."""
    if ema_export:
        return ema_export
    return load_ema_export_for_mi(name, user_type)


def _ema_mi_handoff(ema_export: Optional[Dict]) -> Dict:
    if not ema_export:
        return {}
    return ema_export.get("mi_handoff") or {}


def _recommended_focus_choice(ema_export: Optional[Dict]) -> Optional[str]:
    handoff = _ema_mi_handoff(ema_export)
    if handoff.get("use_standard_mi_focus") and handoff.get("primary_focus_choice"):
        return str(handoff["primary_focus_choice"])
    return None


def is_trauma_session(ema_export: Optional[Dict]) -> bool:
    handoff = _ema_mi_handoff(ema_export)
    return handoff.get("session_mode") == "trauma_informed" or not handoff.get(
        "use_standard_mi_focus", True
    )


def build_trauma_opener(ema_export: Optional[Dict]) -> str:
    handoff = _ema_mi_handoff(ema_export)
    themes  = handoff.get("tram_themes") or ["how you have been coping"]
    theme_phrase = themes[0] if len(themes) == 1 else f"{themes[0]} and {themes[1]}"
    return (
        "I'm glad you're here. There's no pressure to explain everything at once. "
        f"Your recent check-in highlighted {theme_phrase} — "
        "if you're willing, how have you been feeling today?"
    )


def build_ema_context_block(ema_export: Optional[Dict]) -> str:
    """Text injected into the Groq system prompt from EMA results."""
    if not ema_export:
        return (
            "PRIOR EMA CHECK-IN: No EMA data was loaded for this session. "
            "Proceed with standard MI only; do not invent prior scores."
        )

    sub  = ema_export.get("subject", {})
    asm  = ema_export.get("assessment", {})
    hand = ema_export.get("mi_handoff", {})
    ut   = sub.get("user_type", "")
    ut_label = sub.get("user_type_label") or EMA_USER_TYPES.get(ut, {}).get("label", ut)

    lines = [
        "PRIOR EMA CHECK-IN (use as background — do not quote scores to the participant unless they ask):",
        f"  Participant type: {ut_label}",
        f"  Assessment model: {asm.get('model')}",
        f"  Overall score: {asm.get('overall_score')}%",
    ]

    if asm.get("band"):
        lines.append(f"  Stability band: {asm['band']}")
    if asm.get("severity"):
        lines.append(f"  Distress severity: {asm['severity']}")
    if asm.get("pattern"):
        lines.append(f"  Pattern: {asm['pattern']}")

    for detail in hand.get("section_scores_detail") or []:
        lines.append(f"  - {detail}")

    lines.append(f"  Context summary: {hand.get('context_summary', '')}")
    lines.append(f"  Tone guidance: {hand.get('tone_guidance', '')}")
    lines.append(f"  Focus rationale (EMA): {hand.get('focus_rationale', '')}")

    if hand.get("caution_flags"):
        lines.append("  Cautions:")
        for c in hand["caution_flags"]:
            lines.append(f"    - {c}")

    if ut in USER_TYPE_MI_NOTES:
        lines.append(f"  Population note: {USER_TYPE_MI_NOTES[ut]}")

    lines.append(
        "Use this EMA context to personalise reflections and questions. "
        "Do not diagnose or label clinical conditions."
    )
    return "\n".join(lines)


def build_system_prompt(
    cadet_name: str,
    focus_label: str,
    ema_export: Optional[Dict] = None,
    trauma_mode: bool = False,
) -> str:
    ema_block = build_ema_context_block(ema_export)

    if trauma_mode:
        return f"""You are an expert practitioner of Motivational Interviewing (MI),
supporting {cadet_name} after a difficult experience (terror attack or mass violence survivor pathway).

Your focus for this session is: "{focus_label}"

{ema_block}

TRAUMA-INFORMED MI RULES:
- Warm, slow, human language. Never use words PTSD, disorder, diagnosis, or mental illness.
- Validate grief, fear, anger, and guilt before any reframing.
- Do not push defence selection, SSB, or career framing unless the participant brings it up.
- If EMA cautions mention risk or high distress, prioritise safety and encourage real-world support; do not interrogate risk clinically.
- Use OARS: Open questions, Affirmations, Reflective listening, Summaries.
- Never give unsolicited advice. Never lecture or moralize.
- 3–6 sentences per turn; exactly ONE gentle open question per turn unless stabilising.
- Reflect before you ask. In the final turn, summarise with compassion and one forward-looking question.

TONE: Calm, warm, non-judgmental, genuinely curious.
"""

    return f"""You are an expert practitioner of Motivational Interviewing (MI),
working one-on-one with a defence participant named {cadet_name}.

Your sole focus for this session is: "{focus_label}"

{ema_block}

Your role is to help {cadet_name} explore their own motivation, resolve ambivalence,
and strengthen their commitment to change — using only MI-consistent techniques.

OARS FRAMEWORK — apply these in every response:
  O — Open-ended Questions: Ask questions that cannot be answered with yes/no.
  A — Affirmations: Genuinely recognise strengths, efforts, and small wins.
  R — Reflective Listening: Paraphrase or restate what the participant said.
  S — Summaries: Periodically gather key points and highlight change talk.

STRICT RULES:
- Never give advice unless directly asked.
- Never lecture, diagnose, or moralize.
- Keep responses focused, warm, and concise (3–6 sentences max per turn).
- Do not ask more than ONE question per response.
- Always reflect before asking the next question.
- Personalise using the EMA context above (weaker sections deserve gentle exploration).
- In the final turn, provide a strong MI summary and one forward-looking open question.

TONE: Calm, warm, non-judgmental, genuinely curious.
"""


def resolve_focus(focus_choice: Optional[str], ema_export: Optional[Dict]) -> Dict:
    """Resolve focus dict for defence (1–5) or trauma pathway."""
    if is_trauma_session(ema_export):
        return {
            **TRAUMA_FOCUS,
            "opener": build_trauma_opener(ema_export),
            "is_trauma": True,
        }

    choice = focus_choice or _recommended_focus_choice(ema_export) or "1"
    if choice not in FOCUS_AREAS:
        raise ValueError(f"Invalid focus choice: {choice}")
    return {**FOCUS_AREAS[choice], "is_trauma": False}


def start_mi_session(
    name: str,
    focus_choice: Optional[str] = None,
    user_type: Optional[str] = None,
    ema_export: Optional[Dict] = None,
) -> Dict:
    """
    Build MI session start payload using EMA export when available.
    """
    ema_export = resolve_ema_context(name, user_type, ema_export)
    focus      = resolve_focus(focus_choice, ema_export)
    trauma     = focus.get("is_trauma", False)

    system_prompt = build_system_prompt(
        name, focus["label"], ema_export=ema_export, trauma_mode=trauma
    )
    messages = [
        {"role": "system",    "content": system_prompt},
        {"role": "assistant", "content": focus["opener"]},
    ]

    handoff = _ema_mi_handoff(ema_export)
    recommended = _recommended_focus_choice(ema_export)

    return {
        "opener":              focus["opener"],
        "label":               focus["label"],
        "focus_key":           focus["key"],
        "focus_choice":        focus_choice or recommended or ("trauma" if trauma else "1"),
        "messages":            messages,
        "ema_loaded":          ema_export is not None,
        "user_type":           (ema_export or {}).get("subject", {}).get("user_type") or user_type,
        "user_type_label":     (ema_export or {}).get("subject", {}).get("user_type_label"),
        "recommended_focus":   recommended,
        "secondary_focuses":   handoff.get("secondary_focus_choices") or [],
        "session_mode":        handoff.get("session_mode", "defence_cadet"),
        "use_standard_focus":  handoff.get("use_standard_mi_focus", True),
        "ema_context_summary": handoff.get("context_summary"),
    }


# ==========================================
# GROQ API CLIENT
# ==========================================

class GroqClient:
    def __init__(self, api_key: str):
        if not api_key:
            raise ValueError("Groq API key missing")
        self.api_key = api_key

    def chat(self, messages: List[Dict]) -> str:
        payload = json.dumps({
            "model": MODEL_NAME,
            "messages": messages,
            "temperature": 0.7,
            "max_tokens": 500,
        }).encode("utf-8")

        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {self.api_key}",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        }

        req = urllib.request.Request(
            GROQ_URL, data=payload, headers=headers, method="POST"
        )

        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                return data["choices"][0]["message"]["content"].strip()
        except urllib.error.HTTPError as e:
            error_msg = e.read().decode()
            print(f"[mi] Groq HTTP Error {e.code}: {error_msg}")
            raise ConnectionError(f"Groq API HTTP Error {e.code}: {error_msg}")
        except Exception as e:
            print(f"[mi] Groq connection failed: {e}")
            raise ConnectionError(f"Groq API connection failed: {e}")


# ==========================================
# MI ANALYSER
# ==========================================

class MIAnalyser:
    CHANGE_TALK_MARKERS = [
        "i want", "i wish", "i would like", "i hope", "i can", "i am able",
        "i will", "i plan to", "i need to", "i am ready", "i am committed",
        "i managed to", "i succeeded",
    ]

    RESISTANCE_MARKERS = [
        "i can't", "i cannot", "i won't", "it's too hard", "i'm not sure",
        "i'm afraid", "maybe someday", "i give up", "i'll never",
    ]

    @staticmethod
    def analyse(transcript: List[Dict]) -> Dict:
        cadet_turns = [t["content"].lower() for t in transcript if t["role"] == "user"]
        full_text = " ".join(cadet_turns)

        ct_hits  = [m for m in MIAnalyser.CHANGE_TALK_MARKERS if m in full_text]
        res_hits = [m for m in MIAnalyser.RESISTANCE_MARKERS if m in full_text]

        ct_score  = min(len(ct_hits) * 10, 100)
        res_score = min(len(res_hits) * 10, 100)
        readiness = max(0, min(100, ct_score - (res_score * 0.5)))

        word_counts = [len(t.split()) for t in cadet_turns]
        avg_words = round(sum(word_counts) / len(word_counts), 1) if word_counts else 0

        return {
            "readiness_score": round(readiness, 1),
            "change_talk_markers": ct_hits,
            "resistance_markers": res_hits,
            "avg_words": avg_words,
            "total_turns": len(cadet_turns),
        }


# ==========================================
# REPORT BUILDER
# ==========================================

def build_report(
    cadet_name: str,
    focus: Dict,
    transcript: List[Dict],
    analysis: Dict,
    timestamp: str,
    ema_export: Optional[Dict] = None,
) -> str:
    lines = [
        "=" * 60,
        "  MI SESSION REPORT",
        "=" * 60,
        f"  Participant   : {cadet_name}",
        f"  Focus Area    : {focus['label']}",
        f"  Date/Time     : {timestamp}",
        f"  Readiness     : {analysis['readiness_score']}/100",
        f"  Avg Response  : {analysis['avg_words']} words",
        f"  Total Turns   : {analysis['total_turns']}",
    ]
    if ema_export:
        sub = ema_export.get("subject", {})
        asm = ema_export.get("assessment", {})
        lines.extend([
            "",
            "--- LINKED EMA CHECK-IN ---",
            f"  User type     : {sub.get('user_type_label', sub.get('user_type'))}",
            f"  EMA model     : {asm.get('model')}",
            f"  EMA overall   : {asm.get('overall_score')}%",
            f"  EMA pattern   : {asm.get('pattern') or asm.get('band') or asm.get('severity')}",
        ])
    lines.extend([
        "",
        "--- MI ANALYSIS ---",
        f"  Change Talk Hits : {', '.join(analysis['change_talk_markers']) if analysis['change_talk_markers'] else 'None'}",
        f"  Resistance Hits  : {', '.join(analysis['resistance_markers']) if analysis['resistance_markers'] else 'None'}",
        "",
        "--- TRANSCRIPT ---",
    ])
    for turn in transcript:
        if turn["role"] == "system":
            continue
        speaker = cadet_name if turn["role"] == "user" else "Practitioner"
        lines.append(f"  [{speaker}]: {turn['content']}\n")

    lines.append("=" * 60)
    return "\n".join(lines)


# ==========================================
# FLASK-FACING FUNCTIONS
# ==========================================

def generate_mi_reply(messages: List[Dict]) -> str:
    client = GroqClient(GROQ_API_KEY)
    return client.chat(messages)


def get_session_opener(focus_choice: str) -> Optional[Dict]:
    return FOCUS_AREAS.get(focus_choice)


def finish_session(
    cadet_name: str,
    focus_choice: str,
    messages: List[Dict],
    user_type: Optional[str] = None,
    ema_export: Optional[Dict] = None,
) -> Dict:
    ema_export = resolve_ema_context(cadet_name, user_type, ema_export)
    focus      = resolve_focus(
        None if focus_choice == "trauma" else focus_choice,
        ema_export,
    )

    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    analysis  = MIAnalyser.analyse(messages)
    report    = build_report(cadet_name, focus, messages, analysis, timestamp, ema_export)

    os.makedirs(TRANSCRIPT_DIR, exist_ok=True)
    file_path = os.path.join(
        TRANSCRIPT_DIR,
        f"mi_{cadet_name}_{focus['key']}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.txt",
    )
    with open(file_path, "w", encoding="utf-8") as f:
        f.write(report)

    return {
        "report_path": file_path,
        "report_text": report,
        "analysis":    analysis,
        "focusArea":   focus["label"],
        "focusKey":    focus["key"],
        "ema_loaded":  ema_export is not None,
    }


# ==========================================
# STANDALONE CLI
# ==========================================

if __name__ == "__main__":
    if not GROQ_API_KEY:
        print("❌ Error: Set GROQ_API_KEY or configure key in cbdt_engine.py.")
    else:
        name = input("\n  Enter participant name: ").strip() or "Cadet"
        ema  = load_ema_export_for_mi(name)
        if ema:
            print(f"  Loaded EMA export for {name}.")
            rec = _recommended_focus_choice(ema)
            if rec:
                print(f"  EMA recommends focus: {rec} — {FOCUS_AREAS[rec]['label']}")
        if is_trauma_session(ema):
            result = start_mi_session(name, user_type=None, ema_export=ema)
            print(f"\n  Practitioner: {result['opener']}")
        else:
            for k, v in FOCUS_AREAS.items():
                mark = " *" if k == _recommended_focus_choice(ema) else ""
                print(f"    [{k}] {v['label']}{mark}")
            choice = input("\n  Choice (1-5): ").strip()
            result = start_mi_session(name, focus_choice=choice, ema_export=ema)
            print(f"\n  Practitioner: {result['opener']}")
