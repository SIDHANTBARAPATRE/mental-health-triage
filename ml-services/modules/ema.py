# ==========================================
# EMA ENGINE CORE FRAMEWORK v2.1
# Multi-Model Psychological Assessment System
#
# Models:
#   DPBM-1 — Defence Psychological Baseline Model
#   TRAM-1 — Trauma Response Assessment Model
#
# HOW THIS WORKS:
#   The user opens the program, selects their context,
#   enters their own details, and answers all questions.
#   A full report is saved automatically when complete.
#   The report file is reviewed separately by the
#   professional who issued this assessment.
# ==========================================

import random
import json
import os
import re
from datetime import datetime
from typing import Dict, List, Optional, Tuple

EMA_SCHEMA_VERSION = "1.0"
EMA_EXPORT_DIR     = os.path.join(os.path.dirname(os.path.dirname(__file__)), "ema_exports")

# MI focus choice keys — must match mi_engine.FOCUS_AREAS ("1"–"5")
MI_FOCUS_CHOICES = {
    "1": "Motivation to Join Defence",
    "2": "Handling Setbacks and Failures",
    "3": "Discipline and Routine Building",
    "4": "Fear or Self-Doubt About Selection",
    "5": "Long-Term Commitment and Sacrifice",
}

DPBM_SECTION_TO_MI_FOCUS = {
    "discipline": "3",
    "emotional":  "2",
    "initiative": "3",
    "motivation": "1",
}

DPBM_PATTERN_PRIMARY_FOCUS = {
    "Aspiration-Action Gap":                          "3",
    "Externally Structured but Internally Reactive":  "2",
    "Action Without Anchored Identity":               "1",
    "Value Present but Structure Weak":               "3",
    "General Stability Profile":                      "1",
}

TRAM_SECTION_MI_THEMES = {
    "acute_stress":      "body regulation and acute stress coping",
    "ptsd_indicators":   "intrusive memories and grounding",
    "grief_response":    "loss, grief, and hope for the future",
    "social_withdrawal": "connection with others and isolation",
    "safety_perception": "safety, trust, and hypervigilance",
}

# ==========================================
# MODEL REGISTRY
# ==========================================

EMA_MODELS = {

    # ------------------------------------------
    # DPBM-1: Defence Psychological Baseline Model
    # For: Defence cadets
    # ------------------------------------------
    "DPBM-1": {
        "user_type": "defence_cadet",
        "display_name": "Defence Psychological Baseline Model",
        "scale_label": "1 = Strongly Disagree   |   5 = Strongly Agree",
        "intro_message": (
            "This assessment looks at how you have been approaching your preparation "
            "over the past 7 days — your routine, your focus, and your mindset.\n\n"
            "  There are no right or wrong answers.\n"
            "  Answer honestly based on what has actually been true for you.\n"
            "  This takes around 5–8 minutes to complete."
        ),
        "high_risk_triggers": [],
        "sections": {
            "discipline": [
                "I followed my daily routine consistently.",
                "I woke up at my planned time without delay.",
                "I completed physical tasks even when tired.",
                "I avoided unnecessary distractions during study or training.",
                "I maintained sleep discipline and limited screen time."
            ],
            "emotional": [
                "I remained calm when things did not go as planned.",
                "I did not react impulsively when criticised.",
                "I recovered quickly after setbacks or failures.",
                "I handled frustration without losing control of my behaviour.",
                "My emotional state did not interfere with my responsibilities."
            ],
            "initiative": [
                "I took initiative rather than waiting for instruction.",
                "I completed tasks without procrastinating.",
                "I addressed problems directly instead of avoiding them.",
                "I volunteered for responsibility when others hesitated.",
                "I made decisions confidently even under uncertainty."
            ],
            "motivation": [
                "Joining the armed forces feels personally meaningful to me.",
                "I am willing to sacrifice comfort for long-term goals.",
                "My daily actions are aligned with my defence aspirations.",
                "I would continue preparing even without external recognition.",
                "I see service as a responsibility, not a status symbol."
            ]
        }
    },

    # ------------------------------------------
    # TRAM-1: Trauma Response Assessment Model
    # For: Terror attack survivors — acute phase
    # ------------------------------------------
    "TRAM-1": {
        "user_type": "trauma_survivor",
        "display_name": "Personal Wellbeing Check-In",
        "scale_label": "1 = Not at all   |   2 = A little   |   3 = Somewhat   |   4 = Quite a bit   |   5 = Extremely",
        "intro_message": (
            "This check-in is here to understand how you are feeling right now.\n\n"
            "  Please respond based on your experience since the incident.\n"
            "  Take as much time as you need between questions.\n"
            "  You can pause at any point — just let someone nearby know.\n"
            "  There are no right or wrong responses. What you feel is valid.\n\n"
            "  Your responses will be reviewed by a professional who is here to support you."
        ),
        # (section, question_index_0based, flag_reason)
        # Score of 4 or 5 on these questions raises a risk flag in the saved report
        "high_risk_triggers": [
            ("ptsd_indicators",   2, "Dissociation signal detected"),
            ("ptsd_indicators",   4, "Severe avoidance / emotional detachment"),
            ("acute_stress",      3, "Emotional numbing / shutdown signal"),
            ("social_withdrawal", 4, "Possible self-harm or suicidal ideation indicator"),
            ("grief_response",    3, "Hopelessness severity indicator"),
        ],
        "sections": {
            "acute_stress": [
                "Since the incident, I have had difficulty breathing normally or felt tightness in my chest.",
                "I have felt a sense of danger or threat even when I am somewhere safe.",
                "I have been startled easily by sounds, movement, or unexpected contact.",
                "I have felt emotionally shut down — as if I cannot feel anything at all.",
                "I have had sudden physical reactions when reminded of what happened — such as trembling, sweating, or nausea."
            ],
            "ptsd_indicators": [
                "Unwanted memories or images of the incident have come into my mind without warning.",
                "I have had distressing dreams or nightmares related to what happened.",
                "There have been moments where I felt as if the incident was happening again.",
                "I have been trying hard to avoid thinking about the incident or anything that reminds me of it.",
                "I feel cut off from my own thoughts and emotions — like I am watching myself from the outside."
            ],
            "grief_response": [
                "I feel an overwhelming sense of loss that is hard to put into words.",
                "I have been crying unexpectedly, or felt unable to cry even when I wanted to.",
                "I find it difficult to accept that what happened was real.",
                "I feel that things will never be normal again, or that there is no point in trying.",
                "I am finding it hard to think about the future in any concrete way."
            ],
            "social_withdrawal": [
                "I have felt distant from the people around me, even those I trust.",
                "I have avoided talking about what happened, even when I wanted to.",
                "I feel that others cannot truly understand what I went through.",
                "I have lost interest in things that used to matter to me.",
                "I have had thoughts of harming myself, or felt that others would be better off without me."
            ],
            "safety_perception": [
                "I feel unsafe in public spaces, even ones that are familiar to me.",
                "I have been checking my surroundings repeatedly for signs of danger.",
                "I find it hard to trust people I do not know well.",
                "I have been avoiding certain places, people, or situations because of what happened.",
                "I feel that the world is fundamentally more dangerous than I believed before."
            ]
        }
    }
}

# ==========================================
# USER TYPE REGISTRY (maps persona → base model)
# ==========================================

EMA_USER_TYPES = {
    "nda": {
        "model":           "DPBM-1",
        "label":           "NDA Cadet",
        "description":     "Tri-service academy preparation and training",
        "intro_message": (
            "This assessment looks at how you have been approaching academy life "
            "over the past 7 days — routine, focus, and mindset.\n\n"
            "  There are no right or wrong answers.\n"
            "  Answer honestly based on what has actually been true for you.\n"
            "  This takes around 5–8 minutes to complete."
        ),
    },
    "army": {
        "model":           "DPBM-1",
        "label":           "Army Personnel",
        "description":     "Training, field routine, and service readiness",
        "intro_message": (
            "This assessment looks at how you have been functioning over the past 7 days — "
            "discipline, emotional control, initiative, and motivation in your Army context.\n\n"
            "  There are no right or wrong answers.\n"
            "  Answer honestly based on what has actually been true for you.\n"
            "  This takes around 5–8 minutes to complete."
        ),
    },
    "navy": {
        "model":           "DPBM-1",
        "label":           "Navy Personnel",
        "description":     "Sea duty, watch routine, and operational readiness",
        "intro_message": (
            "This assessment looks at how you have been coping over the past 7 days — "
            "routine, stress, initiative, and commitment in your Navy context.\n\n"
            "  There are no right or wrong answers.\n"
            "  Answer honestly based on what has actually been true for you.\n"
            "  This takes around 5–8 minutes to complete."
        ),
    },
    "air_force": {
        "model":           "DPBM-1",
        "label":           "Air Force Personnel",
        "description":     "High-attention roles, standards, and performance pressure",
        "intro_message": (
            "This assessment looks at how you have been functioning over the past 7 days — "
            "structure, composure under pressure, initiative, and purpose in your Air Force context.\n\n"
            "  There are no right or wrong answers.\n"
            "  Answer honestly based on what has actually been true for you.\n"
            "  This takes around 5–8 minutes to complete."
        ),
    },
    "terror_survivor": {
        "model":           "TRAM-1",
        "label":           "Personal Wellbeing Check-In",
        "description":     "Support after a terror attack or mass violence",
        "intro_message":   None,  # uses TRAM-1 default intro from EMA_MODELS
    },
}

TRAM_SECTION_DISPLAY = {
    "acute_stress":      "How Your Body Has Been Responding",
    "ptsd_indicators":   "Thoughts and Memories",
    "grief_response":    "Your Sense of Loss",
    "social_withdrawal": "Connecting with Others",
    "safety_perception": "How Safe You Feel",
}


def list_user_types() -> List[Dict]:
    out = []
    for key, meta in EMA_USER_TYPES.items():
        model = EMA_MODELS[meta["model"]]
        out.append({
            "user_type":     key,
            "model":         meta["model"],
            "label":         meta["label"],
            "description":   meta["description"],
            "question_count": sum(len(qs) for qs in model["sections"].values()),
        })
    return out


def resolve_user_type(user_type: str) -> Dict:
    if user_type not in EMA_USER_TYPES:
        raise ValueError(f"Invalid user_type: {user_type}")
    meta  = EMA_USER_TYPES[user_type]
    model = EMA_MODELS[meta["model"]]
    intro = meta.get("intro_message") or model["intro_message"]
    return {
        "user_type": user_type,
        "model":     meta["model"],
        "label":     meta["label"],
        "config":    model,
        "intro":     intro,
    }


def get_assessment_config(user_type: Optional[str] = None, model: Optional[str] = None) -> Dict:
    """Resolve by user_type (preferred) or legacy model id."""
    if user_type:
        return resolve_user_type(user_type)
    if model and model in EMA_MODELS:
        for ut, meta in EMA_USER_TYPES.items():
            if meta["model"] == model:
                return resolve_user_type(ut)
        return {
            "user_type": EMA_MODELS[model]["user_type"],
            "model":     model,
            "label":     EMA_MODELS[model]["display_name"],
            "config":    EMA_MODELS[model],
            "intro":     EMA_MODELS[model]["intro_message"],
        }
    raise ValueError("user_type or model is required")


def get_questions_payload(user_type: str) -> Dict:
    ctx = resolve_user_type(user_type)
    cfg = ctx["config"]
    sections_display = None
    if ctx["model"] == "TRAM-1":
        sections_display = {
            k: TRAM_SECTION_DISPLAY.get(k, k.replace("_", " ").title())
            for k in cfg["sections"]
        }
    return {
        "user_type":        user_type,
        "model":            ctx["model"],
        "label":            ctx["label"],
        "display_name":     cfg["display_name"],
        "scale_label":      cfg["scale_label"],
        "intro_message":    ctx["intro"],
        "sections":         cfg["sections"],
        "sections_display": sections_display,
    }


def _score_sections(answers: Dict[str, List[int]]) -> Dict[str, float]:
    responses = {}
    for section, vals in answers.items():
        if not vals:
            continue
        responses[section] = sum(vals) * 4
    if not responses:
        raise ValueError("answers must contain at least one section")
    return responses


def _evaluate_tram_risk_flags(model_name: str, answers: Dict[str, List[int]]) -> List[Dict]:
    flags = []
    for section, vals in answers.items():
        for idx, val in enumerate(vals):
            reason = RiskFlagSystem.evaluate(model_name, section, idx, val)
            if reason:
                q_text = EMA_MODELS[model_name]["sections"][section][idx]
                flags.append({
                    "section":  section,
                    "question": q_text,
                    "value":    val,
                    "reason":   reason,
                })
    return flags


# ==========================================
# RISK FLAG SYSTEM (report-side only)
# ==========================================

class RiskFlagSystem:

    @staticmethod
    def evaluate(model_name: str, section: str, q_index: int, value: int) -> Optional[str]:
        triggers = EMA_MODELS.get(model_name, {}).get("high_risk_triggers", [])
        for (trig_section, trig_index, reason) in triggers:
            if trig_section == section and trig_index == q_index and value >= 4:
                return reason
        return None

# ==========================================
# PROGRESS BAR
# ==========================================

def render_progress_bar(current: int, total: int, width: int = 20) -> str:
    filled = int((current / total) * width)
    bar    = "█" * filled + "░" * (width - filled)
    return f"[{bar}] {current}/{total}"

# ==========================================
# DPBM-1 SCORING ENGINE
# ==========================================

class EMAScoringEngine:

    @staticmethod
    def classify_band(score: float) -> str:
        if score >= 85:   return "High Stability"
        elif score >= 75: return "Moderate-High Stability"
        elif score >= 65: return "Mid Range Stability"
        elif score >= 55: return "Lower-Mid Stability"
        else:             return "Low Stability"

    @staticmethod
    def detect_pattern(scores: Dict[str, float]) -> str:
        d = scores["discipline"]
        e = scores["emotional"]
        i = scores["initiative"]
        m = scores["motivation"]

        if m >= 75 and i < 65:           return "Aspiration-Action Gap"
        elif d >= 75 and e < 65:         return "Externally Structured but Internally Reactive"
        elif i >= 75 and m < 65:         return "Action Without Anchored Identity"
        elif d < 65 and m >= 75:         return "Value Present but Structure Weak"
        else:                            return "General Stability Profile"

# ==========================================
# TRAM-1 SCORING ENGINE
# ==========================================

class TRAMScoringEngine:

    @staticmethod
    def classify_severity(score: float) -> str:
        if score >= 80:   return "Severe Acute Distress"
        elif score >= 65: return "High Distress"
        elif score >= 50: return "Moderate Distress"
        elif score >= 35: return "Mild-Moderate Distress"
        else:             return "Mild Distress"

    @staticmethod
    def detect_clinical_pattern(scores: Dict[str, float]) -> str:
        a  = scores["acute_stress"]
        p  = scores["ptsd_indicators"]
        g  = scores["grief_response"]
        sw = scores["social_withdrawal"]
        sp = scores["safety_perception"]

        if p >= 65 and a >= 65:                  return "Acute Traumatic Stress Response"
        elif g >= 65 and sw >= 65:               return "Grief-Dominant Withdrawal"
        elif sp >= 65 and sw >= 65:              return "Hypervigilance with Social Isolation"
        elif a >= 65 and g < 45 and p < 45:      return "Somatic Stress Dominant"
        elif sw >= 65 and p < 45:                return "Relational Disconnection Pattern"
        elif p >= 65 and g >= 65 and sp >= 65:   return "Complex Trauma Load"
        else:                                    return "Distributed Stress Response"

# ==========================================
# DPBM-1 FEEDBACK ENGINE
# ==========================================

class EMAFeedbackEngine:

    BAND_FEEDBACK = {
        "High Stability": [
            (
                "Your behavioural structure reflects strong internal stability — a hallmark of officer-grade composure. "
                "You demonstrate an integrated alignment between discipline, emotional control, and purposeful motivation. "
                "This profile suggests you are psychologically ready to operate under sustained operational demands."
            ),
            (
                "You exhibit the kind of psychological coherence that defence selection environments are designed to identify. "
                "Your responses indicate that structure, initiative, and identity are working together cohesively. "
                "Continue reinforcing this baseline — high performers erode only through neglect of fundamentals."
            ),
        ],
        "Moderate-High Stability": [
            (
                "Your baseline is stable with only minor areas of variability that are well within manageable range. "
                "Discipline and stress management are consistently present, though some situational inconsistency appears. "
                "Focused effort on your weaker dimension will push you firmly into high-stability territory."
            ),
            (
                "You show structured behavioural patterns that reflect genuine preparation and self-awareness. "
                "The foundation is solid — what distinguishes this band from the highest is repeatability under pressure. "
                "Work on making your strongest traits instinctive rather than effortful."
            ),
        ],
        "Mid Range Stability": [
            (
                "There is meaningful aspiration present, but execution shows inconsistency across different conditions. "
                "Your psychological structure has genuine potential but requires more deliberate daily reinforcement. "
                "Mid-range cadets often break into higher bands through targeted routines, not motivational spikes."
            ),
            (
                "Behavioural steadiness varies depending on context, stress, or external feedback. "
                "This is a critical band — the gap between where you are and high stability is closeable with structured effort. "
                "Focus on the dimension with the lowest score as your immediate lever for improvement."
            ),
        ],
        "Lower-Mid Stability": [
            (
                "Discipline and emotional control fluctuate noticeably, which may create visible inconsistency in high-stakes situations. "
                "Your routine structure may hold during calm conditions but tends to weaken under stress or fatigue. "
                "Rebuilding from this band requires addressing behavioural consistency before motivational reinforcement."
            ),
            (
                "Behavioural consistency is not yet reliably present across all four dimensions assessed. "
                "Lower-mid profiles often reflect effort without structured backing — energy is present but not yet harnessed. "
                "Identify one section to stabilise first; systemic improvement follows incremental anchoring."
            ),
        ],
        "Low Stability": [
            (
                "Baseline stability appears structurally inconsistent across discipline, emotion, initiative, and motivation. "
                "Stress appears to significantly influence behaviour in ways that may not yet be fully visible to you. "
                "This result is a diagnostic starting point — not a ceiling. Honest assessment is itself a form of strength."
            ),
            (
                "Motivation and execution are not yet aligned in a way that creates reliable daily performance. "
                "Low stability profiles benefit most from external structure — routines, accountability, and reflection logs. "
                "Begin with discipline as your anchor; emotional and motivational stability tend to follow structured behaviour."
            ),
        ]
    }

    PATTERN_FEEDBACK = {
        "Aspiration-Action Gap": (
            "Motivation is strong — there is a genuine sense of purpose toward defence service. "
            "However, initiative scores indicate that proactive execution hesitates when it counts. "
            "The gap between wanting and doing is the most common obstacle at this stage — "
            "bridge it through small, daily commitments that build action memory."
        ),
        "Externally Structured but Internally Reactive": (
            "Routine discipline is a clear strength — structure is maintained and tasks are followed through. "
            "However, emotional reactivity fluctuates in a way that can undermine the discipline built externally. "
            "The next phase of development is internalising calm — so emotional responses match the structure of behaviour."
        ),
        "Action Without Anchored Identity": (
            "Visible initiative and willingness to act are present — an asset in any high-performance environment. "
            "However, when motivation dips, action risks becoming reactive rather than purposeful. "
            "Anchoring initiative to a clear sense of purpose will convert energy into sustained, directed performance."
        ),
        "Value Present but Structure Weak": (
            "Service identity is genuine — the demands of defence are understood and identified with. "
            "However, structured behavioural discipline is inconsistent, meaning values are not yet expressed through daily action. "
            "Character without conduct is potential — build habits that make values visible under evaluation."
        ),
        "General Stability Profile": (
            "Behavioural and motivational dimensions are reasonably aligned with no sharp imbalances detected. "
            "This profile reflects an integrated baseline — discipline, emotion, initiative, and motivation are working together. "
            "The focus now should be on raising the floor across all sections rather than correcting any single weakness."
        ),
    }

    SECTION_FEEDBACK = {
        "discipline": {
            "high": "Discipline is a core strength — routine adherence reflects genuine self-regulation.",
            "mid":  "Discipline is partially present but benefits from stricter daily anchoring and reduced exception-making.",
            "low":  "Discipline scores are low — rebuilding consistent structure should be the immediate priority before other dimensions."
        },
        "emotional": {
            "high": "Emotional regulation is strong — stress and criticism are managed with composure and recovery speed.",
            "mid":  "Emotional control is inconsistent — work on recognising reactive triggers before they affect performance.",
            "low":  "Emotional scores indicate significant reactivity — stress management techniques and reflective practice are critical right now."
        },
        "initiative": {
            "high": "Initiative is a visible strength — action is taken without prompting and ownership is assumed confidently.",
            "mid":  "Initiative is emerging but tends to hesitate — start with smaller, daily proactive actions to build the habit.",
            "low":  "Initiative scores are low — practice self-directed action in low-stakes contexts to build decision-making confidence."
        },
        "motivation": {
            "high": "Motivational identity is strong — sense of service purpose is clear and internally driven.",
            "mid":  "Motivation is present but inconsistent — reconnect daily with the specific reason this path was chosen.",
            "low":  "Motivational scores suggest identity alignment needs work — reflect on what service means personally, beyond achievement."
        }
    }

    @staticmethod
    def get_section_feedback(section: str, score: float) -> str:
        level = "high" if score >= 75 else ("mid" if score >= 55 else "low")
        return EMAFeedbackEngine.SECTION_FEEDBACK[section][level]

    @staticmethod
    def generate_feedback(band: str, pattern: str, section_scores: Dict[str, float]) -> Dict:
        return {
            "overall":  random.choice(EMAFeedbackEngine.BAND_FEEDBACK[band]),
            "pattern":  EMAFeedbackEngine.PATTERN_FEEDBACK[pattern],
            "sections": {sec: EMAFeedbackEngine.get_section_feedback(sec, score)
                         for sec, score in section_scores.items()}
        }

# ==========================================
# TRAM-1 FEEDBACK ENGINE
# (All notes are for the reviewing professional)
# ==========================================

class TRAMFeedbackEngine:

    SEVERITY_NOTES = {
        "Severe Acute Distress": (
            "CLINICAL NOTE: Self-reported responses indicate severe acute distress across multiple dimensions "
            "within 72 hours of the incident. This profile warrants immediate clinical intervention, "
            "crisis stabilisation protocol, and urgent psychiatric or psychological referral. "
            "The individual should not be left unaccompanied."
        ),
        "High Distress": (
            "CLINICAL NOTE: Responses reflect a high distress load. "
            "The individual is likely experiencing significant psychological disruption across emotional, "
            "cognitive, and physiological domains. Structured therapeutic support should begin promptly. "
            "Monitor for escalation over the next 24–48 hours."
        ),
        "Moderate Distress": (
            "CLINICAL NOTE: Responses indicate a moderate distress profile consistent with acute post-incident trauma. "
            "Stabilisation and psychoeducation are appropriate at this stage. "
            "Schedule a follow-up assessment within 72 hours to monitor trajectory."
        ),
        "Mild-Moderate Distress": (
            "CLINICAL NOTE: Responses suggest mild-to-moderate distress with some areas of preserved functioning. "
            "Watchful monitoring, supportive presence, and grounding techniques are appropriate. "
            "Reassess in 1 week for early PTSD indicators."
        ),
        "Mild Distress": (
            "CLINICAL NOTE: The individual reports relatively mild distress at this stage. "
            "This does not rule out delayed onset responses. "
            "Psychoeducation about normal trauma reactions and a follow-up within 7 days are recommended."
        )
    }

    PATTERN_NOTES = {
        "Acute Traumatic Stress Response": (
            "PATTERN NOTE: Elevated scores across both acute stress and PTSD indicator dimensions suggest "
            "an active traumatic stress response. The individual may be re-experiencing the event in intrusive "
            "and somatic forms. Trauma-Focused CBT and stabilisation techniques are clinically indicated."
        ),
        "Grief-Dominant Withdrawal": (
            "PATTERN NOTE: The dominant picture reflects acute grief combined with social withdrawal. "
            "Loss processing — whether of life, safety, or identity — appears primary. "
            "A grief-sensitive therapeutic approach with careful attention to isolation risk is recommended."
        ),
        "Hypervigilance with Social Isolation": (
            "PATTERN NOTE: Safety perception and withdrawal scores are both elevated, indicating a hypervigilant "
            "state paired with interpersonal disconnection. The individual may be managing perceived threat through "
            "avoidance. Exposure-based and trust-rebuilding interventions should be considered in due course."
        ),
        "Somatic Stress Dominant": (
            "PATTERN NOTE: Acute physical stress markers are prominent while cognitive re-experiencing remains lower. "
            "The individual may be expressing trauma somatically. "
            "Body-oriented trauma approaches such as somatic experiencing and breathing regulation may be beneficial."
        ),
        "Relational Disconnection Pattern": (
            "PATTERN NOTE: Social withdrawal is the dominant feature without significant intrusive symptoms at this stage. "
            "The individual may be struggling with trust, shame, or difficulty communicating the experience. "
            "Building therapeutic rapport and a safe relational space is the immediate clinical priority."
        ),
        "Complex Trauma Load": (
            "PATTERN NOTE: Multiple dimensions show simultaneously elevated distress indicating a complex, layered response. "
            "This profile requires a carefully paced, multi-modal clinical approach. "
            "Avoid single-session debriefing. Structured trauma-informed care over weeks is indicated."
        ),
        "Distributed Stress Response": (
            "PATTERN NOTE: Distress is spread across sections without one dominant pattern. "
            "This may reflect a generalised acute stress response or variability in self-report due to numbing. "
            "Reassessment in 48–72 hours is recommended to identify emerging patterns."
        )
    }

    SECTION_NOTES = {
        "acute_stress": {
            "high": (
                "Acute stress markers are severely elevated. Physical and physiological dysregulation is prominent — "
                "the individual appears to still be in an active threat-response state. "
                "Grounding and nervous system regulation should be administered before any further processing."
            ),
            "mid": (
                "Moderate acute stress signals are present. The individual is experiencing physical manifestations "
                "of stress but retains some capacity for engagement. "
                "Paced, supportive dialogue with frequent grounding checks is appropriate."
            ),
            "low": (
                "Acute somatic stress markers are relatively low. This may reflect genuine physiological stability, "
                "emotional numbing, or dissociation — the reviewing clinician should assess which is present "
                "before drawing conclusions."
            )
        },
        "ptsd_indicators": {
            "high": (
                "Early PTSD indicators are strongly present. Intrusive re-experiencing, avoidance, and dissociative "
                "features appear active. Immediate trauma-stabilisation intervention is required. "
                "Formal PTSD screening at the 4-week mark is essential."
            ),
            "mid": (
                "Some early PTSD markers are present but not yet at clinical threshold severity. "
                "The individual should be monitored closely over the coming weeks. "
                "Psychoeducation about trauma responses and sleep hygiene support are appropriate."
            ),
            "low": (
                "PTSD indicator scores are low at this stage. While reassuring, early symptom presentation "
                "can be masked in the acute phase — a structured follow-up at 2–4 weeks is strongly advised."
            )
        },
        "grief_response": {
            "high": (
                "Grief response is at high intensity. The individual is experiencing profound loss reactions "
                "including disbelief, emotional flooding or numbing, and difficulty imagining the future. "
                "Loss-focused therapeutic presence and validation are the immediate clinical priorities."
            ),
            "mid": (
                "Moderate grief markers are present. The individual is processing loss but shows fluctuation "
                "between engagement and withdrawal. "
                "Allowing space for grief expression without forcing processing is clinically appropriate."
            ),
            "low": (
                "Grief response appears lower at this time. This may reflect genuine resilience, emotional numbing "
                "as a protective response, or grief yet to surface. "
                "Low scores should not be interpreted as an absence of loss impact."
            )
        },
        "social_withdrawal": {
            "high": (
                "Significant social withdrawal and disconnection are present. The individual may feel fundamentally "
                "isolated — including from those actively trying to support them. "
                "Gentle, non-intrusive relational presence is more effective than verbal encouragement at this stage. "
                "Screen carefully for self-harm ideation given the withdrawal severity."
            ),
            "mid": (
                "Moderate withdrawal is present with some preserved capacity for interpersonal contact. "
                "The individual may benefit from structured, low-demand social support rather than open-ended interaction. "
                "Avoid pushing for verbal processing prematurely."
            ),
            "low": (
                "Social withdrawal is not a dominant feature at this stage. "
                "The individual appears to retain some capacity for relational connection — a protective factor "
                "that should be actively encouraged and supported."
            )
        },
        "safety_perception": {
            "high": (
                "Safety perception is severely disrupted. The individual experiences their environment as "
                "fundamentally unsafe even in objectively secure settings. "
                "Environmental safety assurance, predictable routines, and hypervigilance psychoeducation "
                "are clinical priorities before any trauma processing can begin."
            ),
            "mid": (
                "Safety perception is moderately impaired. The individual shows hypervigilant scanning and avoidance "
                "behaviour but retains some ability to distinguish safe from unsafe contexts. "
                "Gradually expanding the sense of safety through grounded routines is appropriate."
            ),
            "low": (
                "Safety perception is relatively preserved. The individual does not appear to be experiencing "
                "severe hypervigilance or environmental threat amplification. "
                "This is a meaningful protective indicator — reinforce current coping where present."
            )
        }
    }

    @staticmethod
    def get_section_note(section: str, score: float) -> str:
        level = "high" if score >= 65 else ("mid" if score >= 40 else "low")
        return TRAMFeedbackEngine.SECTION_NOTES[section][level]

    @staticmethod
    def generate_feedback(severity: str, pattern: str, section_scores: Dict[str, float]) -> Dict:
        return {
            "severity_note": TRAMFeedbackEngine.SEVERITY_NOTES[severity],
            "pattern_note":  TRAMFeedbackEngine.PATTERN_NOTES[pattern],
            "sections":      {sec: TRAMFeedbackEngine.get_section_note(sec, score)
                              for sec, score in section_scores.items()}
        }

# ==========================================
# TREND TRACKER
# ==========================================

class EMATrendTracker:

    @staticmethod
    def get_filepath(name: str, model: str) -> str:
        safe_name  = name.strip().lower().replace(" ", "_")
        safe_model = model.lower()
        return f"ema_results_{safe_model}_{safe_name}.json"

    @staticmethod
    def load_history(name: str, model: str) -> List[Dict]:
        filepath = EMATrendTracker.get_filepath(name, model)
        if os.path.exists(filepath):
            with open(filepath, "r") as f:
                return json.load(f)
        return []

    @staticmethod
    def save_result(name: str, model: str, result: Dict):
        filepath = EMATrendTracker.get_filepath(name, model)
        history  = EMATrendTracker.load_history(name, model)
        history.append(result)
        with open(filepath, "w") as f:
            json.dump(history, f, indent=2)

    @staticmethod
    def display_trend(name: str, model: str, section_keys: List[str]):
        history = EMATrendTracker.load_history(name, model)
        if len(history) < 2:
            return

        print("\n===== YOUR PROGRESS SINCE LAST SESSION =====\n")

        latest   = history[-1]["section_percentages"]
        previous = history[-2]["section_percentages"]

        for sec in section_keys:
            if sec not in latest or sec not in previous:
                continue
            curr  = latest[sec]
            prev  = previous[sec]
            delta = curr - prev
            arrow = "▲" if delta > 0 else ("▼" if delta < 0 else "─")
            label = sec.replace("_", " ").capitalize()
            print(f"  {label:<28} {prev:.0f}% → {curr:.0f}%   {arrow} {abs(delta):.0f}pt")

        prev_o  = history[-2]["overall_score"]
        curr_o  = history[-1]["overall_score"]
        delta_o = curr_o - prev_o
        arrow   = "▲" if delta_o > 0 else ("▼" if delta_o < 0 else "─")
        print(f"\n  {'Overall':<28} {prev_o:.1f}% → {curr_o:.1f}%   {arrow} {abs(delta_o):.1f}pt")
        print()

# ==========================================
# DPBM-1 ENGINE
# ==========================================

class EMAEngine:

    def __init__(self):
        self.model_name = "DPBM-1"
        self.model      = EMA_MODELS["DPBM-1"]

    def conduct_assessment(self) -> Dict:

        # ── User enters their own details ──────────────
        print("\n" + "=" * 55)
        print("  Before we begin, please enter a few details.")
        print("=" * 55)
        subject_name = input("\n  Your name: ").strip() or "Unknown"
        timestamp    = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

        print(f"\n  Welcome, {subject_name}.")
        print(f"\n  {self.model['intro_message']}")
        print(f"\n  Scale: {self.model['scale_label']}\n")
        input("  Press Enter when you are ready to begin...\n")

        responses       = {}
        sections        = list(self.model["sections"].items())
        total_questions = sum(len(qs) for _, qs in sections)
        questions_done  = 0

        for section, questions in sections:
            total = 0
            print(f"\n{'='*55}")
            print(f"  SECTION: {section.replace('_',' ').upper()}")
            print(f"{'='*55}")

            for idx, q in enumerate(questions, start=1):
                questions_done += 1
                bar = render_progress_bar(questions_done, total_questions)
                print(f"\n  Progress {bar}")
                print(f"  Q{idx}. {q}")

                while True:
                    try:
                        val = int(input("  Your rating (1–5): "))
                        if 1 <= val <= 5:
                            break
                    except (ValueError, TypeError):
                        pass
                    print("  ✗ Please enter a number between 1 and 5.")
                total += val

            responses[section] = total * 4

        overall_score = sum(responses.values()) / len(responses)
        band          = EMAScoringEngine.classify_band(overall_score)
        pattern       = EMAScoringEngine.detect_pattern(responses)
        feedback      = EMAFeedbackEngine.generate_feedback(band, pattern, responses)

        return {
            "subject_name":        subject_name,
            "timestamp":           timestamp,
            "ema_model":           self.model_name,
            "user_type":           self.model["user_type"],
            "section_percentages": responses,
            "overall_score":       round(overall_score, 2),
            "stability_band":      band,
            "detected_pattern":    pattern,
            "feedback":            feedback
        }

# ==========================================
# TRAM-1 ENGINE
# ==========================================

class TRAMEngine:

    def __init__(self):
        self.model_name = "TRAM-1"
        self.model      = EMA_MODELS["TRAM-1"]

    def conduct_assessment(self) -> Optional[Dict]:

        # ── User enters their own details ──────────────
        print("\n" + "=" * 55)
        print(f"  {self.model['display_name']}")
        print("=" * 55)
        print(
            "\n  Before we begin, we just need a couple of details.\n"
            "  This helps ensure your responses reach the right person.\n"
        )
        subject_name  = input("  Your name (or leave blank to stay anonymous): ").strip()
        subject_id    = subject_name if subject_name else "Anonymous"
        incident_date = input("  Date of the incident (e.g. 04 Nov 2025): ").strip() or "Not provided"
        timestamp     = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

        print(f"\n  {self.model['intro_message']}")
        print(f"\n  Scale: {self.model['scale_label']}\n")
        input("  Press Enter when you are ready to begin...\n")

        responses      = {}
        risk_flags     = []
        sections       = list(self.model["sections"].items())
        total_questions = sum(len(qs) for _, qs in sections)
        questions_done  = 0

        for section, questions in sections:
            total = 0
            print(f"\n{'='*55}")
            # Subject-facing section names — plain, non-clinical
            section_display = {
                "acute_stress":      "How Your Body Has Been Responding",
                "ptsd_indicators":   "Thoughts and Memories",
                "grief_response":    "Your Sense of Loss",
                "social_withdrawal": "Connecting with Others",
                "safety_perception": "How Safe You Feel"
            }.get(section, section.replace("_", " ").title())
            print(f"  {section_display}")
            print(f"{'='*55}")

            for idx, q in enumerate(questions, start=1):
                questions_done += 1
                bar = render_progress_bar(questions_done, total_questions)
                print(f"\n  Progress {bar}")
                print(f"  Q{idx}. {q}")

                while True:
                    try:
                        val = int(input("  Your response (1–5): "))
                        if 1 <= val <= 5:
                            break
                    except (ValueError, TypeError):
                        pass
                    print("  ✗ Please enter a number between 1 and 5.")

                total += val

                # Silently log risk flags — nothing shown to the user
                risk_reason = RiskFlagSystem.evaluate(self.model_name, section, idx - 1, val)
                if risk_reason:
                    risk_flags.append({
                        "section":  section,
                        "question": q,
                        "value":    val,
                        "reason":   risk_reason
                    })

            responses[section] = total * 4

        overall_score = sum(responses.values()) / len(responses)
        severity      = TRAMScoringEngine.classify_severity(overall_score)
        pattern       = TRAMScoringEngine.detect_clinical_pattern(responses)
        feedback      = TRAMFeedbackEngine.generate_feedback(severity, pattern, responses)

        return {
            "subject_name":        subject_id,
            "incident_date":       incident_date,
            "timestamp":           timestamp,
            "ema_model":           self.model_name,
            "user_type":           self.model["user_type"],
            "section_percentages": responses,
            "overall_score":       round(overall_score, 2),
            "severity_band":       severity,
            "detected_pattern":    pattern,
            "risk_flags":          risk_flags,
            "risk_flag_count":     len(risk_flags),
            "feedback":            feedback
        }

# ==========================================
# REPORT BUILDERS (saved to file, not shown to user)
# ==========================================

def build_dpbm_report(result: Dict) -> str:
    lines = []
    lines.append("=" * 60)
    lines.append("  EMA REPORT — DPBM-1")
    lines.append("  Defence Psychological Baseline Model")
    lines.append("=" * 60)
    lines.append(f"  Subject       : {result['subject_name']}")
    lines.append(f"  Timestamp     : {result['timestamp']}")
    lines.append(f"  Overall Score : {result['overall_score']}%")
    lines.append(f"  Band          : {result['stability_band']}")
    lines.append(f"  Pattern       : {result['detected_pattern']}")
    lines.append("")
    lines.append("--- SECTION SCORES ---")
    for sec, score in result["section_percentages"].items():
        bar = "█" * int(score / 5) + "░" * (20 - int(score / 5))
        lines.append(f"  {sec.capitalize():<16} [{bar}] {score:.0f}%")
    lines.append("")
    lines.append("--- OVERALL ASSESSMENT ---")
    lines.append(f"  {result['feedback']['overall']}")
    lines.append("")
    lines.append("--- PATTERN INSIGHT ---")
    lines.append(f"  {result['feedback']['pattern']}")
    lines.append("")
    lines.append("--- SECTION-SPECIFIC FEEDBACK ---")
    for sec, msg in result["feedback"]["sections"].items():
        lines.append(f"\n  [{sec.upper()}]")
        lines.append(f"  {msg}")
    lines.append("")
    lines.append("=" * 60)
    return "\n".join(lines)

def build_tram_report(result: Dict) -> str:
    lines = []
    lines.append("=" * 60)
    lines.append("  CLINICAL REPORT — TRAM-1")
    lines.append("  Trauma Response Assessment Model — Acute Phase")
    lines.append("  FOR PROFESSIONAL USE ONLY — CONFIDENTIAL")
    lines.append("=" * 60)
    lines.append(f"  Subject Name    : {result['subject_name']}")
    lines.append(f"  Incident Date   : {result['incident_date']}")
    lines.append(f"  Assessment Time : {result['timestamp']}")
    lines.append(f"  Overall Score   : {result['overall_score']}%  (higher = greater distress)")
    lines.append(f"  Severity Band   : {result['severity_band']}")
    lines.append(f"  Clinical Pattern: {result['detected_pattern']}")
    lines.append(f"  Risk Flags      : {result['risk_flag_count']}")
    lines.append("")

    if result["risk_flags"]:
        lines.append("--- ⚠  RISK FLAGS — IMMEDIATE REVIEW REQUIRED ---")
        for i, flag in enumerate(result["risk_flags"], 1):
            lines.append(f"  [{i}] {flag['reason']}")
            lines.append(f"       Section  : {flag['section'].replace('_',' ').upper()}")
            lines.append(f"       Question : {flag['question']}")
            lines.append(f"       Score    : {flag['value']} / 5")
        lines.append("")

    lines.append("--- DISTRESS LOAD BY SECTION ---")
    lines.append("    (higher % = greater self-reported distress)")
    lines.append("")
    for sec, score in result["section_percentages"].items():
        bar   = "█" * int(score / 5) + "░" * (20 - int(score / 5))
        label = sec.replace("_", " ").capitalize()
        lines.append(f"  {label:<28} [{bar}] {score:.0f}%")
    lines.append("")
    lines.append("--- SEVERITY ASSESSMENT ---")
    lines.append(f"  {result['feedback']['severity_note']}")
    lines.append("")
    lines.append("--- CLINICAL PATTERN NOTE ---")
    lines.append(f"  {result['feedback']['pattern_note']}")
    lines.append("")
    lines.append("--- SECTION-BY-SECTION CLINICAL NOTES ---")
    for sec, note in result["feedback"]["sections"].items():
        lines.append(f"\n  [{sec.replace('_',' ').upper()}]")
        lines.append(f"  {note}")
    lines.append("")
    lines.append("=" * 60)
    lines.append("  This report is confidential. It does not constitute")
    lines.append("  a formal psychiatric diagnosis. Handle in accordance")
    lines.append("  with applicable mental health privacy regulations.")
    lines.append("=" * 60)
    return "\n".join(lines)

# ==========================================
# SAVE REPORT
# ==========================================

def save_report(name: str, model: str, result: Dict, report_text: str):
    # Save full JSON record for trend tracking
    EMATrendTracker.save_result(name, model, result)

    # Save human-readable report
    safe_name  = name.strip().lower().replace(" ", "_")
    safe_model = model.lower()
    ts         = datetime.now().strftime("%Y%m%d_%H%M%S")
    report_path = f"report_{safe_model}_{safe_name}_{ts}.txt"

    with open(report_path, "w") as f:
        f.write(report_text)

    return report_path

# ==========================================
# COMPLETION MESSAGE (shown to user)
# ==========================================

def show_completion_dpbm(result: Dict):
    print("\n" + "=" * 55)
    print("  Assessment Complete")
    print("=" * 55)
    print(f"\n  Thank you, {result['subject_name']}.")
    print("\n  Your responses have been recorded successfully.")
    print(f"\n  Overall Score : {result['overall_score']}%")
    print(f"  Band          : {result['stability_band']}")
    print(f"\n  {result['feedback']['overall']}")
    print("\n  A detailed report has been saved for your reviewer.")
    print("\n" + "=" * 55)

def show_completion_tram(result: Dict):
    print("\n" + "=" * 55)
    print("  Check-In Complete")
    print("=" * 55)
    print(
        f"\n  Thank you for taking the time to complete this.\n"
        f"\n  What you shared takes courage, and it matters.\n"
        f"  Your responses have been recorded and will be\n"
        f"  reviewed by a professional who is here to support you.\n"
        f"\n  If at any point you need to speak with someone,\n"
        f"  please reach out to the professional who gave you this.\n"
    )
    print("=" * 55)

# ==========================================
# RUN LOOP
# ==========================================

def run_ema():
    print("\n" + "=" * 55)
    print("     EMA ENGINE v2.1")
    print("     Psychological Assessment System")
    print("=" * 55)
    print("\n  Please select the assessment that applies to you:\n")
    print("    [1] Defence Preparation Assessment  (DPBM-1)")
    print("    [2] Personal Wellbeing Check-In     (TRAM-1)")

    while True:
        choice = input("\n  Enter 1 or 2: ").strip()
        if choice in ("1", "2"):
            break
        print("  ✗ Please enter 1 or 2.")

    # ── DPBM-1 ───────────────────────────────────────────
    if choice == "1":
        engine       = EMAEngine()
        section_keys = list(EMA_MODELS["DPBM-1"]["sections"].keys())

        while True:
            result      = engine.conduct_assessment()
            report_text = build_dpbm_report(result)
            report_path = save_report(result["subject_name"], "DPBM-1", result, report_text)

            # Show trend if prior sessions exist
            EMATrendTracker.display_trend(result["subject_name"], "DPBM-1", section_keys)

            # Show user-facing completion summary
            show_completion_dpbm(result)
            print(f"\n  [Report saved: {report_path}]")

            again = input("\n  Retake assessment? (yes/no): ").strip().lower()
            if again != "yes":
                print(f"\n  Session complete.\n")
                break

    # ── TRAM-1 ───────────────────────────────────────────
    elif choice == "2":
        engine       = TRAMEngine()
        section_keys = list(EMA_MODELS["TRAM-1"]["sections"].keys())

        result      = engine.conduct_assessment()
        report_text = build_tram_report(result)
        report_path = save_report(result["subject_name"], "TRAM-1", result, report_text)

        # Show user-facing completion — warm, no scores, no clinical language
        show_completion_tram(result)
        print(f"\n  [Report saved: {report_path}]")

def _safe_filename_token(value: str) -> str:
    return re.sub(r"[^\w\-]", "_", (value or "unknown").strip().lower())[:64]


def _section_strength_label(score: float, model: str) -> str:
    """DPBM: higher is better. TRAM: higher is more distress."""
    if model == "TRAM-1":
        if score >= 65:
            return "elevated"
        if score >= 40:
            return "moderate"
        return "lower"
    if score >= 75:
        return "strong"
    if score >= 55:
        return "moderate"
    return "needs_attention"


def _rank_sections_for_mi(section_scores: Dict[str, float], model: str) -> List[Tuple[str, float]]:
    """Return sections ordered by priority for MI (weakest DPBM / highest distress TRAM first)."""
    items = list(section_scores.items())
    if model == "TRAM-1":
        return sorted(items, key=lambda x: x[1], reverse=True)
    return sorted(items, key=lambda x: x[1])


def build_mi_handoff(assessment: Dict, ctx: Dict) -> Dict:
    """
    Structured payload for the MI engine to personalise focus and system context.
  """
    model      = assessment["model"]
    ut         = assessment.get("user_type", ctx.get("user_type"))
    ut_meta    = EMA_USER_TYPES.get(ut, {})
    ut_label   = ut_meta.get("label", ut)
    scores     = assessment["section_scores"]
    ranked     = _rank_sections_for_mi(scores, model)

    if model == "DPBM-1":
        pattern = assessment.get("pattern", "General Stability Profile")
        band    = assessment.get("band", "")
        primary = DPBM_PATTERN_PRIMARY_FOCUS.get(pattern, "1")
        weakest_sec, weakest_score = ranked[0]
        if weakest_score < 65 and DPBM_SECTION_TO_MI_FOCUS.get(weakest_sec):
            primary = DPBM_SECTION_TO_MI_FOCUS[weakest_sec]

        secondary = []
        for sec, sc in ranked[1:]:
            choice = DPBM_SECTION_TO_MI_FOCUS.get(sec)
            if choice and choice != primary and choice not in secondary:
                secondary.append(choice)
            if len(secondary) >= 2:
                break

        section_lines = [
            f"{sec.replace('_', ' ').title()}: {sc:.0f}% ({_section_strength_label(sc, model)})"
            for sec, sc in ranked
        ]
        context_summary = (
            f"{ut_label} completed DPBM-1 with overall stability {assessment['overall_score']:.0f}% "
            f"({band}). Dominant pattern: {pattern}. "
            f"Lowest area: {weakest_sec.replace('_', ' ')} ({weakest_score:.0f}%)."
        )
        focus_rationale = (
            f"Primary MI focus '{MI_FOCUS_CHOICES[primary]}' was selected from EMA pattern '{pattern}' "
            f"and section scores (weakest: {weakest_sec}, {weakest_score:.0f}%)."
        )
        tone_guidance = (
            "Use standard defence-cadet MI. Reflect ambivalence about preparation without lecturing. "
            "Affirm effort where EMA shows strength; explore gaps gently where scores are lower."
        )
        if assessment["overall_score"] < 55:
            tone_guidance += " Overall stability is low — prioritise validation and small actionable steps."

        return {
            "session_mode":            "defence_cadet",
            "use_standard_mi_focus":   True,
            "primary_focus_choice":    primary,
            "primary_focus_label":     MI_FOCUS_CHOICES[primary],
            "secondary_focus_choices": secondary,
            "secondary_focus_labels":  [MI_FOCUS_CHOICES[c] for c in secondary],
            "focus_rationale":         focus_rationale,
            "context_summary":         context_summary,
            "tone_guidance":           tone_guidance,
            "section_priority":        [s for s, _ in ranked],
            "section_scores_detail":   section_lines,
            "caution_flags":           [],
        }

    # TRAM-1 — trauma-informed MI (defence focus menu not assumed appropriate)
    severity    = assessment.get("severity", "")
    pattern     = assessment.get("pattern", "")
    top_sec, _  = ranked[0]
    themes      = [TRAM_SECTION_MI_THEMES.get(s, s) for s, _ in ranked[:3]]

    cautions = []
    if assessment.get("risk_flag_count", 0) > 0:
        cautions.append("EMA risk flags present — prioritise safety and professional follow-up in tone.")
    if severity in ("Severe Acute Distress", "High Distress"):
        cautions.append("High distress band — avoid selection or career pressure; stabilise first.")

    context_summary = (
        f"Wellbeing check-in (TRAM-1): overall distress load {assessment['overall_score']:.0f}% "
        f"({severity}). Pattern: {pattern}. "
        f"Highest-load areas: {', '.join(themes[:2])}."
    )
    return {
        "session_mode":            "trauma_informed",
        "use_standard_mi_focus":   False,
        "primary_focus_choice":    None,
        "primary_focus_label":     None,
        "secondary_focus_choices": [],
        "secondary_focus_labels":  [],
        "focus_rationale":         (
            f"Defence selection MI topics are not auto-selected. "
            f"Prioritise themes: {', '.join(themes)} based on TRAM section ranking."
        ),
        "context_summary":         context_summary,
        "tone_guidance":           (
            "Trauma-informed MI: warm, slow, no clinical labels (no PTSD/diagnosis wording). "
            "Validate before exploring change. Do not push career or SSB framing."
        ),
        "section_priority":        [s for s, _ in ranked],
        "section_scores_detail":   [
            f"{TRAM_SECTION_DISPLAY.get(s, s)}: {sc:.0f}% ({_section_strength_label(sc, model)})"
            for s, sc in ranked
        ],
        "tram_themes":             themes,
        "caution_flags":           cautions,
    }


def build_ema_export_document(assessment: Dict, ctx: Dict) -> Dict:
    """Full JSON document written to disk and returned in API for MI integration."""
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    mi        = build_mi_handoff(assessment, ctx)
    fb        = assessment.get("feedback", {})

    doc = {
        "schema_version": EMA_SCHEMA_VERSION,
        "generated_at":   timestamp,
        "subject": {
            "name":            assessment.get("name"),
            "user_type":       assessment.get("user_type"),
            "user_type_label": ctx.get("label"),
        },
        "assessment": {
            "model":           assessment["model"],
            "overall_score":   assessment["overall_score"],
            "section_scores":  assessment["section_scores"],
            "band":            assessment.get("band"),
            "severity":        assessment.get("severity"),
            "pattern":         assessment.get("pattern"),
            "risk_flags":      assessment.get("risk_flags", []),
            "risk_flag_count": assessment.get("risk_flag_count", 0),
        },
        "feedback_snapshot": {
            "overall":  fb.get("overall") or fb.get("severity_note"),
            "pattern":  fb.get("pattern") or fb.get("pattern_note"),
            "sections": fb.get("sections", {}),
        },
        "mi_handoff": mi,
    }
    return doc


def save_ema_export_json(doc: Dict) -> str:
    """Persist JSON export; returns absolute file path."""
    os.makedirs(EMA_EXPORT_DIR, exist_ok=True)
    sub   = doc["subject"]
    ts    = datetime.now().strftime("%Y%m%d_%H%M%S")
    fname = (
        f"ema_{_safe_filename_token(sub.get('user_type'))}_"
        f"{_safe_filename_token(sub.get('name'))}_{ts}.json"
    )
    path = os.path.join(EMA_EXPORT_DIR, fname)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(doc, f, indent=2, ensure_ascii=False)

    latest_name = (
        f"ema_latest_{_safe_filename_token(sub.get('name'))}_"
        f"{_safe_filename_token(sub.get('user_type'))}.json"
    )
    latest_path = os.path.join(EMA_EXPORT_DIR, latest_name)
    with open(latest_path, "w", encoding="utf-8") as f:
        json.dump(doc, f, indent=2, ensure_ascii=False)

    return path


def load_ema_export_for_mi(name: str, user_type: Optional[str] = None) -> Optional[Dict]:
    """Load latest EMA export for MI session (by subject name token)."""
    if not os.path.isdir(EMA_EXPORT_DIR):
        return None
    safe = _safe_filename_token(name)
    if user_type:
        path = os.path.join(
            EMA_EXPORT_DIR,
            f"ema_latest_{safe}_{_safe_filename_token(user_type)}.json",
        )
        if os.path.exists(path):
            with open(path, "r", encoding="utf-8") as f:
                return json.load(f)
    candidates = [
        f for f in os.listdir(EMA_EXPORT_DIR)
        if f.startswith(f"ema_latest_{safe}_") and f.endswith(".json")
    ]
    if not candidates:
        return None
    path = os.path.join(EMA_EXPORT_DIR, sorted(candidates)[-1])
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def process_ema_assessment(
    name: str,
    answers: Dict[str, List[int]],
    user_type: Optional[str] = None,
    model: Optional[str] = None,
) -> Dict:
    """
    Unified scoring for all user types.
    Pass user_type (nda, army, navy, air_force, terror_survivor) or legacy model id.
    Returns assessment scores plus mi_handoff and saves ema_exports/*.json for MI.
    """
    ctx        = get_assessment_config(user_type=user_type, model=model)
    base_model = ctx["model"]
    responses  = _score_sections(answers)
    overall_score = sum(responses.values()) / len(responses)
    timestamp  = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    if base_model == "DPBM-1":
        band     = EMAScoringEngine.classify_band(overall_score)
        pattern  = EMAScoringEngine.detect_pattern(responses)
        feedback = EMAFeedbackEngine.generate_feedback(band, pattern, responses)
        assessment = {
            "name":            name,
            "user_type":       user_type or ctx["user_type"],
            "model":           base_model,
            "timestamp":       timestamp,
            "section_scores":  responses,
            "overall_score":   round(overall_score, 2),
            "band":            band,
            "pattern":         pattern,
            "feedback":        feedback,
            "risk_flags":      [],
            "risk_flag_count": 0,
        }
    elif base_model == "TRAM-1":
        severity   = TRAMScoringEngine.classify_severity(overall_score)
        pattern    = TRAMScoringEngine.detect_clinical_pattern(responses)
        feedback   = TRAMFeedbackEngine.generate_feedback(severity, pattern, responses)
        risk_flags = _evaluate_tram_risk_flags(base_model, answers)
        assessment = {
            "name":            name,
            "user_type":       user_type or "terror_survivor",
            "model":           base_model,
            "timestamp":       timestamp,
            "section_scores":  responses,
            "overall_score":   round(overall_score, 2),
            "severity":        severity,
            "pattern":         pattern,
            "feedback":        feedback,
            "risk_flags":      risk_flags,
            "risk_flag_count": len(risk_flags),
        }
    else:
        raise ValueError(f"Unsupported model: {base_model}")

    export_doc = build_ema_export_document(assessment, ctx)
    json_path  = save_ema_export_json(export_doc)

    assessment["mi_handoff"]       = export_doc["mi_handoff"]
    assessment["ema_export"]       = export_doc
    assessment["json_export_path"] = json_path
    return assessment
