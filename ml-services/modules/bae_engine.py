import os
import json
import random
import textwrap
from datetime import datetime
from collections import Counter
from dotenv import load_dotenv

# ==========================================
# LOAD ENV
# ==========================================

# Walk up from modules/ to ml-services/ to find .env
_BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
load_dotenv(os.path.join(_BASE_DIR, ".env"))

# ==========================================
# CONFIGURATION
# ==========================================

GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "")
GROQ_URL     = os.environ.get("GROQ_URL",     "https://api.groq.com/openai/v1/chat/completions")
GROQ_MODEL   = os.environ.get("GROQ_MODEL",   "llama-3.3-70b-versatile")

if not GROQ_API_KEY:
    raise EnvironmentError("GROQ_API_KEY not found. Check your ml-services/.env file.")



import urllib.request, urllib.error

class GroqClient:
    def __init__(self, api_key):
        self.api_key = api_key

    def complete(self, messages, max_tokens=600, temperature=0.3):
        payload = json.dumps({
            "model":       GROQ_MODEL,
            "messages":    messages,
            "max_tokens":  max_tokens,
            "temperature": temperature
        }).encode("utf-8")
        headers = {
            "Content-Type":  "application/json",
            "Authorization": f"Bearer {self.api_key}",
            "User-Agent":    "Mozilla/5.0"
        }
        req = urllib.request.Request(GROQ_URL, data=payload, headers=headers, method="POST")
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                return data["choices"][0]["message"]["content"].strip()
        except Exception as e:
            raise ConnectionError(f"Groq error: {e}")

groq = GroqClient(GROQ_API_KEY)

# ==========================================
# CONTENT BANKS
# ==========================================

OLQ_LIST = [
    "Initiative", "Decision Making", "Leadership", "Integrity", "Empathy",
    "Adaptability", "Resilience", "Responsibility", "Courage", "Communication",
    "Self-Confidence", "Team Cohesion", "Sense of Duty", "Emotional Stability",
    "Social Awareness"
]

TAT_SCENE_DESCRIPTIONS = [
    "A young officer stands alone at the edge of a flooded village. Villagers are stranded on rooftops.",
    "Cadets on a mountain expedition. One has badly twisted his ankle. Weather is closing in.",
    "A cadet failed selection for the third time. Batch-mates all cleared. He sits alone.",
    "A senior officer is about to brief a patrol with incorrect map data. A junior cadet sees the error.",
    "Two team members in open conflict during a group task. Deadline in 45 minutes.",
    "A cadet called for an impromptu speech before 200 senior officers. 5 minutes notice.",
    "A cadet from a rural background is subtly excluded from group conversations at the academy.",
    "36-hour field exercise. A cadet is completely exhausted. Assigned night watch at 3am.",
    "Key communications equipment fails mid-operation. Backup plan also unavailable.",
    "Cadet receives urgent family news during the most critical week of training.",
    "A cadet must convince a demoralised platoon to attempt a task they think is impossible.",
    "[BLANK CARD] — An empty white card. Create your own dramatic scene from scratch."
]

WAT_WORDS = [
    "Courage","Failure","Enemy","Alone","Command","Fear","Victory",
    "Weak","Mission","Pain","Leader","Doubt","Sacrifice","Stress",
    "Discipline","Blame","Trust","Darkness","Honour","Obstacle",
    "Fight","Pressure","Home","Regret","Strength","Confusion",
    "Duty","Mistake","Unity","Anger","Protect","Shame","Advance",
    "Crisis","Loyalty","Panic","Order","Loss","Resolve","Tired",
    "Responsibility","Conflict","Serve","Burden","Initiative",
    "Risk","Adapt","Inferior","Integrity","Hardship","Persist",
    "Unknown","Prepare","Isolation","Act","Defeat","Overcome",
    "Silence","Challenge","Nation"
]

SRT_SITUATIONS = [
    {"id":1,  "olq":"Initiative",      "s":"You are on a bus that breaks down on a deserted highway at night. Driver is helpless. Passengers are panicking."},
    {"id":2,  "olq":"Decision Making", "s":"On a trek you find an injured civilian. Tight schedule. Nearest hospital is 3 hours away."},
    {"id":3,  "olq":"Leadership",      "s":"Your team is demoralised after harsh public criticism from a senior. Deadline is tomorrow."},
    {"id":4,  "olq":"Integrity",       "s":"You find a wallet with Rs 15,000 and an ID card near your academy. No one saw you pick it up."},
    {"id":5,  "olq":"Empathy",         "s":"A junior cadet is sitting alone behind the barracks crying softly. He says everything is fine."},
    {"id":6,  "olq":"Adaptability",    "s":"Your entire plan fails at the halfway point of a group task. The group looks at you."},
    {"id":7,  "olq":"Resilience",      "s":"Rejected from the sports team you trained 6 months for. Your friends all made it."},
    {"id":8,  "olq":"Responsibility",  "s":"Your error caused a scheduling problem affecting 50 people. Your senior does not know it was you."},
    {"id":9,  "olq":"Courage",         "s":"You witness seniors ragging a junior, clearly crossing the line. You are alone."},
    {"id":10, "olq":"Communication",   "s":"A team member's habit affects group performance. He is senior in age but junior in rank to you."},
    {"id":11, "olq":"Initiative",      "s":"During the morning run you notice a water pipe has burst near the electrical room."},
    {"id":12, "olq":"Decision Making", "s":"You are the only person who knows your best friend cheated on a test determining his future."},
    {"id":13, "olq":"Leadership",      "s":"Two best team members refuse to work together. It is slowing the entire team."},
    {"id":14, "olq":"Empathy",         "s":"A fellow cadet is mocked for his accent and food. He laughs it off but looks hurt."},
    {"id":15, "olq":"Resilience",      "s":"You fail the physical fitness test for the second time. All batch-mates have cleared it."},
    {"id":16, "olq":"Adaptability",    "s":"You are transferred to a unit in a region where the local language is unfamiliar."},
    {"id":17, "olq":"Integrity",       "s":"You are accidentally given access to the question paper of an upcoming test."},
    {"id":18, "olq":"Courage",         "s":"A speaker is stating factually incorrect information to a large crowd. You know the truth."},
    {"id":19, "olq":"Communication",   "s":"Your commanding officer has made a decision you genuinely believe is wrong."},
    {"id":20, "olq":"Responsibility",  "s":"Midway through a critical operation you realise you gave the team incorrect instructions."},
    {"id":21, "olq":"Initiative",      "s":"The training schedule has a recurring 2-hour gap wasted daily. You are the most junior."},
    {"id":22, "olq":"Decision Making", "s":"Two injured people need urgent attention but you can fully help only one immediately."},
    {"id":23, "olq":"Leadership",      "s":"Your team wins a major award but all credit goes only to you. Team members are upset."},
    {"id":24, "olq":"Empathy",         "s":"A senior officer publicly humiliates a junior in front of the entire unit."},
    {"id":25, "olq":"Resilience",      "s":"You are publicly accused of something you did not do. Evidence appears against you."},
    {"id":26, "olq":"Adaptability",    "s":"Mid-operation you receive conflicting orders from two senior officers. Act in 2 minutes."},
    {"id":27, "olq":"Integrity",       "s":"Your team has been submitting inflated progress numbers. They ask you to stay quiet."},
    {"id":28, "olq":"Courage",         "s":"A training exercise requires you to jump from a height that genuinely frightens you. Everyone is watching."},
    {"id":29, "olq":"Communication",   "s":"You must break very difficult news to a grieving family on behalf of the institution."},
    {"id":30, "olq":"Responsibility",  "s":"You are last to leave the training hall and notice the security door has been left unlocked."},
]

SDT_PERSPECTIVES = [
    {"id":1, "perspective":"Your Parents",
     "prompt":"How would your parents describe you — your qualities, your weaknesses, how you handle difficulty? Be honest.",
     "olq_focus":["Responsibility","Emotional Stability","Sense of Duty"]},
    {"id":2, "perspective":"Your Teachers / Mentors",
     "prompt":"How would your teachers or coaches describe your conduct, attitude under pressure, approach to learning?",
     "olq_focus":["Initiative","Discipline","Communication"]},
    {"id":3, "perspective":"Your Close Friends",
     "prompt":"How would your closest friends describe you — socially, under stress, in conflict? Greatest quality and biggest blind spot.",
     "olq_focus":["Social Awareness","Leadership","Team Cohesion"]},
    {"id":4, "perspective":"Yourself",
     "prompt":"How do you honestly see yourself? Strengths, weaknesses, what drives you, what kind of officer you intend to become.",
     "olq_focus":["Self-Confidence","Adaptability","Resilience"]}
]

BA_PATTERNS = [
    {"id":"A", "pattern":"Task Approach",
     "q":"When you face a training task that is difficult or uncertain, what do you typically do first?"},
    {"id":"B", "pattern":"Social Engagement",
     "q":"When you feel stressed or low, do you tend to engage more with your peers, or pull back from them?"},
    {"id":"C", "pattern":"Error Response",
     "q":"When you make a visible mistake in front of others, what is your immediate behavioural response?"},
    {"id":"D", "pattern":"Effort Under Uncertainty",
     "q":"When the outcome of your effort feels highly uncertain, how does that affect how hard you try?"},
    {"id":"E", "pattern":"Mastery Scheduling",
     "q":"Name one activity you currently do regularly purely to build mastery — not because you are forced to."}
]

# ==========================================
# RULE-BASED FALLBACK ASSESSOR
# ==========================================

def rule_based_assess(text):
    t  = text.lower()
    wc = len(t.split())
    action_kw  = ["i would","i will","i immediately","i decided","i took","i organised",
                  "i called","i informed","i ensured","i stepped","i led","i acted",
                  "i volunteered","i reported","i spoke","i helped","i addressed"]
    passive_kw = ["someone else","not my problem","i would wait","ignore","nothing i can do"]
    pos_kw     = ["opportunity","grow","resolve","achieve","forward","solution","overcome"]
    neg_kw     = ["cant","impossible","hopeless","afraid","give up"]
    ah = sum(1 for k in action_kw  if k in t)
    ph = sum(1 for k in passive_kw if k in t)
    po = sum(1 for k in pos_kw     if k in t)
    ne = sum(1 for k in neg_kw     if k in t)
    action_s = min(10, ah * 2 + 3) if ah else (2 if ph == 0 else 1)
    depth_s  = 10 if wc >= 90 else 8 if wc >= 55 else 6 if wc >= 30 else 4 if wc >= 15 else 2
    pos_s    = min(10, max(1, 5 + po - ne * 2))
    overall  = max(1, min(10, round(action_s * 0.4 + depth_s * 0.2 + pos_s * 0.4)))
    ba       = "approach" if ah >= 2 and ph == 0 else ("avoidance" if ph >= 2 else "neutral")
    strengths = []
    dev_areas = []
    if ah >= 2: strengths.append("Action-oriented language detected")
    if po >= 2: strengths.append("Positive forward-focused framing")
    if wc >= 55: strengths.append("Good depth and elaboration")
    if ah == 0: dev_areas.append("Use specific first-person actions: 'I would…'")
    if wc < 30:  dev_areas.append("Add more detail and specific reasoning")
    if ne >= 2:  dev_areas.append("Replace helplessness framing with realistic optimism")
    if not strengths: strengths = ["Response recorded — keep developing"]
    if not dev_areas: dev_areas = ["Continue building response depth"]
    base = max(1, min(10, overall))
    return {
        "overall_score": overall,
        "olq_scores": {k: base for k in ["Initiative","Decision Making","Leadership",
            "Resilience","Integrity","Communication","Adaptability","Courage",
            "Responsibility","Emotional Stability"]},
        "strengths":         strengths[:3],
        "development_areas": dev_areas[:3],
        "ba_signal":         ba,
        "assessor_note":     f"Rule-based assessment. Score: {overall}/10. Words: {wc}."
    }

# ==========================================
# GROQ ASSESSORS
# ==========================================

SYSTEM_SINGLE = """You are an expert SSB psychologist for the Indian Armed Forces.
Assess the candidate response. Return ONLY a valid JSON object:
{
  "overall_score": <integer 1-10>,
  "olq_scores": {
    "Initiative": <1-10>, "Decision Making": <1-10>, "Leadership": <1-10>,
    "Resilience": <1-10>, "Integrity": <1-10>, "Communication": <1-10>,
    "Adaptability": <1-10>, "Courage": <1-10>, "Responsibility": <1-10>,
    "Emotional Stability": <1-10>
  },
  "strengths": ["<strength 1>", "<strength 2>"],
  "development_areas": ["<area 1>", "<area 2>"],
  "ba_signal": "<approach|avoidance|neutral>",
  "assessor_note": "<2-3 sentences as SSB psychologist>"
}
No preamble. No markdown. Return ONLY the JSON object."""

SYSTEM_WAT = """You are an SSB psychologist assessing Word Association Test responses.
Return ONLY valid JSON:
{
  "overall_positivity": <1-10>,
  "approach_tendency": <1-10>,
  "emotional_stability": <1-10>,
  "stress_word_reframing": <1-10>,
  "pattern_summary": "<2 sentence summary>",
  "concerning_responses": ["<word>"],
  "strong_responses": ["<word>"],
  "assessor_note": "<2-3 sentences>"
}
Return ONLY JSON."""

SYSTEM_BA = """You are a Behavioural Activation specialist assessing military cadet patterns.
Return ONLY valid JSON:
{
  "overall_approach_score": <1-10>,
  "approach_count": <0-5>,
  "avoidance_count": <0-5>,
  "neutral_count": <0-5>,
  "domain_results": {
    "A": {"orientation": "<approach|avoidance|neutral>", "score": <1-10>},
    "B": {"orientation": "<approach|avoidance|neutral>", "score": <1-10>},
    "C": {"orientation": "<approach|avoidance|neutral>", "score": <1-10>},
    "D": {"orientation": "<approach|avoidance|neutral>", "score": <1-10>},
    "E": {"orientation": "<approach|avoidance|neutral>", "score": <1-10>}
  },
  "primary_avoidance_domains": ["<domain letters>"],
  "ba_prescription": "<specific 2-3 sentence activation plan>",
  "assessor_note": "<2-3 sentences as BA specialist>"
}
Return ONLY JSON."""


def groq_assess_single(text, context="SSB response"):
    try:
        raw = groq.complete([
            {"role": "system", "content": SYSTEM_SINGLE},
            {"role": "user",   "content": f"Context: {context}\n\nCandidate response:\n{text}"}
        ], max_tokens=600)
        raw = raw.replace("```json","").replace("```","").strip()
        return json.loads(raw)
    except Exception:
        return rule_based_assess(text)


def groq_assess_wat(responses):
    """responses: list of {word, response}"""
    batch = "\n".join(f"Word: {r['word']} | Response: {r['response']}" for r in responses)
    try:
        raw = groq.complete([
            {"role": "system", "content": SYSTEM_WAT},
            {"role": "user",   "content": f"WAT responses:\n{batch}"}
        ], max_tokens=600)
        raw = raw.replace("```json","").replace("```","").strip()
        return json.loads(raw)
    except Exception:
        return {
            "overall_positivity": 6, "approach_tendency": 6,
            "emotional_stability": 6, "stress_word_reframing": 5,
            "pattern_summary": "Rule-based fallback active.",
            "concerning_responses": [], "strong_responses": [],
            "assessor_note": "Connect Groq for full AI-powered WAT analysis."
        }


def groq_assess_ba(responses):
    """responses: list of {id, pattern, question, response}"""
    texts = [f"[{r['id']}] {r['pattern']}: {r['response']}" for r in responses]
    try:
        raw = groq.complete([
            {"role": "system", "content": SYSTEM_BA},
            {"role": "user",   "content": "\n".join(texts)}
        ], max_tokens=600)
        raw = raw.replace("```json","").replace("```","").strip()
        return json.loads(raw)
    except Exception:
        return {
            "overall_approach_score": 6, "approach_count": 3,
            "avoidance_count": 1, "neutral_count": 1,
            "domain_results": {d: {"orientation":"neutral","score":5} for d in "ABCDE"},
            "primary_avoidance_domains": [],
            "ba_prescription": "Build approach behaviours consistently across all domains.",
            "assessor_note": "Rule-based fallback — connect Groq for full analysis."
        }

# ==========================================
# SESSION BUILDER  (pure data, no I/O)
# ==========================================

def new_session(name, target, attempt):
    return {
        "subject_name": name,
        "target":       target,
        "attempt":      attempt,
        "timestamp":    datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "olq_scores":   {o: [] for o in OLQ_LIST},
        "tat": [], "wat": [], "srt": [], "sdt": [],
        "wat_assessment": {}, "ba_assessment": {}, "ba_groq": {}
    }


def record_tat(session, picture_num, story, scene_desc):
    """Assess one TAT story and append to session. Returns assessment dict."""
    context    = f"TAT Story — Picture {picture_num}. Scene: {scene_desc}."
    assessment = groq_assess_single(story, context=context)
    for olq, sc in assessment.get("olq_scores", {}).items():
        session["olq_scores"].setdefault(olq, []).append(sc)
    session["tat"].append({
        "picture":    picture_num,
        "scene":      scene_desc,
        "story":      story,
        "assessment": assessment
    })
    return assessment


def record_wat(session, responses):
    """Assess full WAT batch. Returns assessment dict."""
    wa = groq_assess_wat(responses)
    session["wat"]            = responses
    session["wat_assessment"] = wa
    session["olq_scores"].setdefault("Emotional Stability", []).append(wa.get("emotional_stability", 5))
    session["olq_scores"].setdefault("Adaptability",        []).append(wa.get("stress_word_reframing", 5))
    return wa


def record_srt(session, sit_id, response):
    """Assess one SRT situation. Returns assessment dict."""
    sit = next((s for s in SRT_SITUATIONS if s["id"] == sit_id), None)
    if not sit:
        raise ValueError(f"Invalid SRT situation id: {sit_id}")
    context    = f"SRT — OLQ: {sit['olq']}. Situation: {sit['s']}"
    assessment = groq_assess_single(response, context=context)
    for olq, sc in assessment.get("olq_scores", {}).items():
        session["olq_scores"].setdefault(olq, []).append(sc)
    session["srt"].append({
        "id": sit_id, "olq": sit["olq"],
        "situation": sit["s"], "response": response, "assessment": assessment
    })
    return assessment


def record_sdt(session, perspective_id, response):
    """Assess one SDT perspective. Returns assessment dict."""
    p = next((x for x in SDT_PERSPECTIVES if x["id"] == perspective_id), None)
    if not p:
        raise ValueError(f"Invalid SDT perspective id: {perspective_id}")
    context    = f"SDT — Perspective: {p['perspective']}. OLQ focus: {', '.join(p['olq_focus'])}"
    assessment = groq_assess_single(response, context=context)
    for olq, sc in assessment.get("olq_scores", {}).items():
        session["olq_scores"].setdefault(olq, []).append(sc)
    session["sdt"].append({
        "perspective": p["perspective"], "response": response,
        "wc": len(response.split()), "assessment": assessment
    })
    return assessment


def record_ba(session, responses):
    """Assess all BA patterns. Returns groq result dict."""
    ba = groq_assess_ba(responses)
    session["ba_assessment"] = {r["id"]: r for r in responses}
    session["ba_groq"]       = ba
    return ba


def compute_summary(session):
    """Compute composite score and readiness label from session data."""
    import statistics
    olq_sc  = session["olq_scores"]
    ba_sum  = session["ba_groq"]
    all_vals = [v for vl in olq_sc.values() for v in vl]
    avg_olq  = (sum(all_vals) / len(all_vals)) * 10 if all_vals else 50
    ba_ratio = ba_sum.get("overall_approach_score", 5) / 10
    composite = avg_olq * 0.70 + ba_ratio * 100 * 0.30

    if composite >= 78:   readiness = "HIGH READINESS"
    elif composite >= 62: readiness = "MODERATE READINESS"
    elif composite >= 47: readiness = "DEVELOPING"
    else:                 readiness = "FOUNDATIONAL"

    oa   = {k: (sum(v) / len(v)) * 10 for k, v in olq_sc.items() if v}
    top3 = sorted(oa.items(), key=lambda x: -x[1])[:3]
    weak3= sorted(oa.items(), key=lambda x:  x[1])[:3]

    return {
        "composite":    round(composite, 1),
        "readiness":    readiness,
        "avg_olq":      round(avg_olq, 1),
        "ba_ratio":     round(ba_ratio * 100, 1),
        "olq_averages": {k: round(v, 1) for k, v in oa.items()},
        "top_strengths":    [{"olq": k, "score": round(v,1)} for k,v in top3],
        "top_development":  [{"olq": k, "score": round(v,1)} for k,v in weak3],
        "ba_prescription":  ba_sum.get("ba_prescription", ""),
        "ba_assessor_note": ba_sum.get("assessor_note", "")
    }