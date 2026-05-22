"""
cbdt_report_generator.py
Generates the 4-panel CBDT Psychological Profile PNG report.
Supports all 5 modes: nda, army, navy, air_force, terror_survivor
Place in ml-services/modules/
"""

import io
import numpy as np
import matplotlib
matplotlib.use("Agg")   # non-interactive backend — required for Flask
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches


# Mode-specific accent colours for the radar chart
MODE_ACCENT_COLORS = {
    "nda":             "#58a6ff",   # blue
    "army":            "#39d353",   # green
    "navy":            "#4fc3f7",   # cyan
    "air_force":       "#b39ddb",   # purple
    "terror_survivor": "#f48fb1",   # warm pink
}

def _get_accent(mode_label: str) -> str:
    """Derive accent colour from mode_label string (fallback to blue)."""
    ml = mode_label.lower()
    if "nda" in ml:            return MODE_ACCENT_COLORS["nda"]
    if "army" in ml:           return MODE_ACCENT_COLORS["army"]
    if "navy" in ml:           return MODE_ACCENT_COLORS["navy"]
    if "air force" in ml:      return MODE_ACCENT_COLORS["air_force"]
    if "terror" in ml or "survivor" in ml or "care" in ml:
        return MODE_ACCENT_COLORS["terror_survivor"]
    return MODE_ACCENT_COLORS["nda"]


def generate_cbdt_report_png(
    subject_name: str,
    mode_label: str,
    distortion_counts: dict,
    risk_flags: list,
    session_turns: int,
    timestamp: str,
) -> bytes:
    """
    Generates the 4-panel CBDT profile chart.
    Returns PNG bytes (ready for Flask Response or base64 encoding).
    """

    fig = plt.figure(figsize=(20, 14), facecolor="#0d1117")
    fig.suptitle(
        f"CBDT PSYCHOLOGICAL PROFILE\n"
        f"{subject_name}  |  {mode_label}  |  {timestamp}",
        fontsize=16, fontweight="bold", color="white", y=0.98,
    )

    # ── Colour palette ───────────────────────────────────────
    BG       = "#0d1117"
    PANEL_BG = "#161b22"
    RED      = "#ff4b4b"
    ORANGE   = "#ff9933"
    YELLOW   = "#ffd700"
    GREEN    = "#39d353"
    ACCENT   = _get_accent(mode_label)
    WHITE    = "#e6edf3"
    GREY     = "#8b949e"

    # ── PANEL 1: Distortion Frequency (top-left) ─────────────
    ax1 = fig.add_axes([0.04, 0.54, 0.42, 0.38])
    ax1.set_facecolor(PANEL_BG)

    if distortion_counts:
        labels = list(distortion_counts.keys())
        values = list(distortion_counts.values())
        max_v  = max(values) if values else 1

        colors = []
        for v in values:
            ratio = v / max_v
            if ratio >= 0.75:   colors.append(RED)
            elif ratio >= 0.5:  colors.append(ORANGE)
            elif ratio >= 0.25: colors.append(YELLOW)
            else:               colors.append(GREEN)

        bars = ax1.barh(labels, values, color=colors, edgecolor="none", height=0.6)
        ax1.set_xlim(0, max_v + 1)
        for bar, val in zip(bars, values):
            ax1.text(
                bar.get_width() + 0.05,
                bar.get_y() + bar.get_height() / 2,
                str(val), va="center", color=WHITE, fontsize=9, fontweight="bold",
            )
    else:
        ax1.text(
            0.5, 0.5, "No distortions\ndetected",
            ha="center", va="center", color=GREY, fontsize=12,
            transform=ax1.transAxes,
        )

    ax1.set_title("DISTORTION FREQUENCY", color=WHITE, fontsize=11,
                  fontweight="bold", pad=10)
    ax1.tick_params(colors=WHITE, labelsize=8)
    for spine in ax1.spines.values():
        spine.set_color("#30363d")
    ax1.set_xlabel("Occurrences", color=GREY, fontsize=9)
    ax1.xaxis.label.set_color(GREY)
    ax1.tick_params(axis="x", colors=GREY)

    legend_patches = [
        mpatches.Patch(color=RED,    label="Critical"),
        mpatches.Patch(color=ORANGE, label="High"),
        mpatches.Patch(color=YELLOW, label="Moderate"),
        mpatches.Patch(color=GREEN,  label="Low"),
    ]
    ax1.legend(handles=legend_patches, loc="lower right",
               facecolor=BG, labelcolor=WHITE, fontsize=8, framealpha=0.8)

    # ── PANEL 2: Radar Chart (top-right) ─────────────────────
    domains = [
        "Emotional\nRegulation", "Cognitive\nFlexibility",
        "Distress\nTolerance",   "Behavioural\nActivation",
        "Self-\nEfficacy",       "Social\nConnectedness",
    ]
    num_domains = len(domains)
    angles      = np.linspace(0, 2 * np.pi, num_domains, endpoint=False).tolist()
    angles     += angles[:1]

    def domain_score(base, penalty_distortions):
        penalty = sum(distortion_counts.get(d, 0) for d in penalty_distortions)
        return max(10, min(100, base - (penalty * 12)))

    radar_scores = [
        domain_score(80, ["Emotional Reasoning", "Labeling", "Magnification"]),
        domain_score(75, ["All-or-Nothing Thinking", "Overgeneralization", "Mental Filter"]),
        domain_score(70, ["Catastrophizing", "Fortune Telling"]),
        domain_score(75, ["Labeling", "Should Statements"]),
        domain_score(80, ["Personalization", "Mind Reading", "Labeling"]),
        domain_score(75, ["Transference", "Mind Reading", "Overgeneralization"]),
    ]
    radar_scores += radar_scores[:1]

    ax2 = fig.add_axes([0.52, 0.50, 0.44, 0.46], polar=True)
    ax2.set_facecolor(PANEL_BG)
    ax2.plot(angles, radar_scores, color=ACCENT, linewidth=2)
    ax2.fill(angles, radar_scores, color=ACCENT, alpha=0.25)
    ax2.set_xticks(angles[:-1])
    ax2.set_xticklabels(domains, color=WHITE, fontsize=8)
    ax2.set_ylim(0, 100)
    ax2.set_yticks([20, 40, 60, 80, 100])
    ax2.set_yticklabels(["20", "40", "60", "80", "100"], color=GREY, fontsize=7)
    ax2.spines["polar"].set_color("#30363d")
    ax2.grid(color="#30363d", linewidth=0.8)
    ax2.set_title("PSYCHOLOGICAL DOMAIN RADAR", color=WHITE,
                  fontsize=11, fontweight="bold", pad=20)

    for angle, score in zip(angles[:-1], radar_scores[:-1]):
        color = GREEN if score >= 65 else (YELLOW if score >= 40 else RED)
        ax2.annotate(
            f"{int(score)}",
            xy=(angle, score), xytext=(angle, score + 8),
            color=color, fontsize=8, fontweight="bold", ha="center",
        )

    # ── PANEL 3: Risk Flags (bottom-left) ────────────────────
    ax3 = fig.add_axes([0.04, 0.06, 0.42, 0.40])
    ax3.set_facecolor(PANEL_BG)
    ax3.axis("off")
    ax3.set_title("RISK FLAG SUMMARY", color=WHITE, fontsize=11,
                  fontweight="bold", pad=10)

    if risk_flags:
        ax3.text(
            0.02, 0.92,
            f"⚠  {len(risk_flags)} RISK FLAG(S) DETECTED — CLINICAL REVIEW REQUIRED",
            color=RED, fontsize=10, fontweight="bold", transform=ax3.transAxes,
        )
        for i, flag in enumerate(risk_flags[:6]):
            y = 0.76 - (i * 0.13)
            ax3.text(0.02, y, f"[{i+1}] {flag['flag'].upper()}",
                     color=ORANGE, fontsize=9, fontweight="bold",
                     transform=ax3.transAxes)
            ax3.text(0.04, y - 0.07,
                     f"Trigger: \"{flag['trigger']}\" — {flag['text_excerpt'][:60]}...",
                     color=WHITE, fontsize=7.5, transform=ax3.transAxes)
    else:
        ax3.text(0.5, 0.55, "✓  No risk flags detected in this session.",
                 color=GREEN, fontsize=11, fontweight="bold",
                 ha="center", transform=ax3.transAxes)
        ax3.text(0.5, 0.42,
                 "Continued monitoring recommended.\nRisk can emerge in subsequent sessions.",
                 color=GREY, fontsize=9, ha="center", transform=ax3.transAxes)

    # ── PANEL 4: Session Summary (bottom-right) ───────────────
    ax4 = fig.add_axes([0.52, 0.06, 0.44, 0.40])
    ax4.set_facecolor(PANEL_BG)
    ax4.axis("off")
    ax4.set_title("SESSION SUMMARY", color=WHITE, fontsize=11,
                  fontweight="bold", pad=10)

    total_distortions   = sum(distortion_counts.values()) if distortion_counts else 0
    dominant_distortion = (
        max(distortion_counts, key=distortion_counts.get)
        if distortion_counts else "None detected"
    )
    avg_domain_score = int(np.mean(radar_scores[:-1]))

    if avg_domain_score >= 65:
        mental_state = ("STABLE",            GREEN)
    elif avg_domain_score >= 45:
        mental_state = ("MODERATE DISTRESS", YELLOW)
    else:
        mental_state = ("HIGH DISTRESS",     RED)

    summary_items = [
        ("Protocol",             mode_label,                WHITE),
        ("Session Turns",        str(session_turns),        WHITE),
        ("Distortions Detected", str(total_distortions),
         RED if total_distortions > 5 else YELLOW if total_distortions > 2 else GREEN),
        ("Dominant Distortion",  dominant_distortion,       ORANGE),
        ("Risk Flags",           str(len(risk_flags)),
         RED if risk_flags else GREEN),
        ("Avg Domain Score",     f"{avg_domain_score} / 100",
         GREEN if avg_domain_score >= 65 else YELLOW if avg_domain_score >= 45 else RED),
        ("Mental State",         mental_state[0],           mental_state[1]),
    ]

    for i, (label, value, color) in enumerate(summary_items):
        y = 0.88 - (i * 0.12)
        ax4.text(0.02, y, f"{label}:", color=GREY, fontsize=9,
                 transform=ax4.transAxes)
        ax4.text(0.52, y, value, color=color, fontsize=9,
                 fontweight="bold", transform=ax4.transAxes)

    # ── Save to bytes ─────────────────────────────────────────
    plt.tight_layout(rect=[0, 0, 1, 0.96])
    buf = io.BytesIO()
    plt.savefig(buf, format="png", dpi=150, bbox_inches="tight",
                facecolor=BG)
    plt.close(fig)
    buf.seek(0)
    return buf.read()