from flask import Flask, request, jsonify, Response
from flask_cors import CORS
from datetime import datetime
import os, json, base64

from modules.ema import (
    EMA_MODELS, EMA_USER_TYPES,
    process_ema_assessment,
    get_questions_payload,
    list_user_types,
    load_ema_export_for_mi,
    build_mi_handoff,
)
from modules.mi_engine import (
    build_system_prompt, generate_mi_reply,
    get_session_opener, finish_session,
    start_mi_session, FOCUS_AREAS,
    FINAL_TURN_INSTRUCTION,
)
from report_generator import generate_report_png
from modules.bae_engine import (
    new_session, record_tat, record_wat, record_srt, record_sdt,
    record_ba, compute_summary,
    TAT_SCENE_DESCRIPTIONS, WAT_WORDS, SRT_SITUATIONS, SDT_PERSPECTIVES, BA_PATTERNS
)
from modules.cbdt_engine import (
    load_vanguard, cbdt_start_session, cbdt_chat, cbdt_finish_session, cbdt_generate_report
)

app = Flask(__name__)
CORS(app)

# ── Load all 5 Vanguard JSONL datasets ─────────────────────────────────────────
# base_dir is the ml-services root — all vanguard_*.jsonl.txt files live here
VANGUARD_BASE_DIR = os.path.dirname(__file__)
load_vanguard(VANGUARD_BASE_DIR)

BAE_SESSIONS = {}

TAT_UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "uploads", "tat")
os.makedirs(TAT_UPLOAD_DIR, exist_ok=True)


# ==========================================
# EMA ROUTES
# ==========================================

@app.route("/ema/user-types", methods=["GET"])
def get_user_types():
    """Return all available user types with metadata."""
    return jsonify(list_user_types())


@app.route("/ema/questions", methods=["GET"])
def get_questions():
    user_type = request.args.get("user_type")
    model     = request.args.get("model", "DPBM-1")

    try:
        if user_type:
            payload = get_questions_payload(user_type)
        else:
            if model not in EMA_MODELS:
                return jsonify({"error": f"Invalid model: {model}"}), 400
            payload = {
                "model":            model,
                "display_name":     EMA_MODELS[model]["display_name"],
                "scale_label":      EMA_MODELS[model]["scale_label"],
                "intro_message":    EMA_MODELS[model]["intro_message"],
                "sections":         EMA_MODELS[model]["sections"],
                "sections_display": None,
            }
        return jsonify(payload)
    except ValueError as e:
        return jsonify({"error": str(e)}), 400


@app.route("/ema/mi-handoff", methods=["GET"])
def get_mi_handoff():
    name      = request.args.get("name")
    user_type = request.args.get("user_type")

    if not name:
        return jsonify({"error": "name is required"}), 400

    export = load_ema_export_for_mi(name, user_type)
    if not export:
        return jsonify({"error": "No EMA export found for this participant"}), 404

    return jsonify({
        "ema_loaded":      True,
        "mi_handoff":      export.get("mi_handoff"),
        "ema_export":      export,
        "context_summary": (export.get("mi_handoff") or {}).get("context_summary"),
    })


@app.route("/ema/submit", methods=["POST"])
def submit_answers():
    data      = request.json
    name      = data.get("name", "Unknown")
    user_type = data.get("user_type")
    model     = data.get("model")
    answers   = data.get("answers", {})

    try:
        result = process_ema_assessment(
            name=name,
            answers=answers,
            user_type=user_type,
            model=model,
        )
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    return jsonify(result)


# ==========================================
# MI ROUTES
# ==========================================

@app.route("/mi/start", methods=["POST"])
def mi_start():
    data         = request.json
    name         = data.get("name", "Cadet")
    focus_choice = data.get("focus_choice")
    user_type    = data.get("user_type")
    ema_export   = data.get("ema_export")

    try:
        result = start_mi_session(
            name=name,
            focus_choice=focus_choice,
            user_type=user_type,
            ema_export=ema_export,
        )
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    return jsonify(result)


@app.route("/mi/chat", methods=["POST"])
def mi_chat():
    data     = request.json
    name     = data.get("name", "Cadet")
    messages = data.get("messages", [])
    is_final = data.get("is_final", False)

    if not messages:
        return jsonify({"error": "messages array is required"}), 400

    if not any(m["role"] == "system" for m in messages):
        messages.insert(0, {
            "role":    "system",
            "content": build_system_prompt("Motivation to Join Defence", name)
        })

    if is_final:
        messages.append({
            "role":    "system",
            "content": FINAL_TURN_INSTRUCTION
        })

    try:
        reply = generate_mi_reply(messages)
    except ConnectionError as e:
        return jsonify({"error": str(e)}), 502

    messages.append({"role": "assistant", "content": reply})
    return jsonify({"reply": reply, "messages": messages})


@app.route("/mi/finish", methods=["POST"])
def mi_finish():
    data         = request.json
    name         = data.get("name", "Cadet")
    focus_choice = data.get("focus_choice", "1")
    messages     = data.get("messages", [])
    user_type    = data.get("user_type")
    ema_export   = data.get("ema_export")

    if not messages:
        return jsonify({"error": "messages array is required"}), 400

    try:
        result = finish_session(
            cadet_name=name,
            focus_choice=focus_choice,
            messages=messages,
            user_type=user_type,
            ema_export=ema_export,
        )
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    return jsonify({
        "analysis":   result["analysis"],
        "reportText": result["report_text"],
        "focusArea":  result["focusArea"],
        "focusKey":   result["focusKey"],
        "ema_loaded": result.get("ema_loaded", False),
    })


@app.route("/mi/report", methods=["POST"])
def mi_report():
    data         = request.json
    name         = data.get("name", "Cadet")
    focus_choice = data.get("focus_choice", "1")
    messages     = data.get("messages", [])
    user_type    = data.get("user_type")
    ema_export   = data.get("ema_export")

    if not messages:
        return jsonify({"error": "messages array is required"}), 400

    try:
        result = finish_session(
            cadet_name=name,
            focus_choice=focus_choice,
            messages=messages,
            user_type=user_type,
            ema_export=ema_export,
        )
    except ValueError as e:
        return jsonify({"error": str(e)}), 400

    focus    = result.get("focusKey", focus_choice)
    filename = f"MI_Report_{name}_{focus}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.txt"
    return Response(
        result["report_text"],
        mimetype="text/plain",
        headers={
            "Content-Disposition":           f"attachment; filename={filename}",
            "Access-Control-Expose-Headers":  "Content-Disposition"
        }
    )


# ==========================================
# BAE ROUTES
# ==========================================

@app.route("/bae/session/start", methods=["POST"])
def bae_start():
    data       = request.json
    name       = data.get("name", "Cadet")
    target     = data.get("target", "NDA")
    attempt    = data.get("attempt", "1")
    session_id = f"{name}_{datetime.now().strftime('%Y%m%d%H%M%S')}"
    BAE_SESSIONS[session_id] = new_session(name, target, attempt)
    return jsonify({
        "session_id": session_id,
        "message":    f"BAE session started for {name}",
        "tat_total":  12,
        "wat_total":  len(WAT_WORDS),
        "srt_total":  len(SRT_SITUATIONS),
        "sdt_total":  len(SDT_PERSPECTIVES),
        "ba_total":   len(BA_PATTERNS)
    })


@app.route("/bae/tat/upload", methods=["POST"])
def bae_tat_upload():
    session_id = request.form.get("session_id")
    if not session_id or session_id not in BAE_SESSIONS:
        return jsonify({"error": "Invalid session_id"}), 400
    session_dir = os.path.join(TAT_UPLOAD_DIR, session_id)
    os.makedirs(session_dir, exist_ok=True)
    saved = []
    for i in range(1, 13):
        file_obj = request.files.get(f"tat{i}") or request.files.get(f"img{i}")
        if file_obj:
            ext  = file_obj.filename.rsplit(".", 1)[-1].lower()
            path = os.path.join(session_dir, f"img{i:02d}.{ext}")
            file_obj.save(path)
            saved.append(i)
    BAE_SESSIONS[session_id]["_tat_dir"] = session_dir
    return jsonify({"uploaded": saved, "total": len(saved)})


@app.route("/bae/tat/scene/<int:n>", methods=["GET"])
def bae_tat_scene(n):
    session_id = request.args.get("session_id")
    if not session_id or session_id not in BAE_SESSIONS:
        return jsonify({"error": "Invalid session_id"}), 400
    if n < 1 or n > 12:
        return jsonify({"error": "Picture number must be 1-15"}), 400
    scene_desc = TAT_SCENE_DESCRIPTIONS[n - 1]
    image_b64  = None
    fixed_dir  = TAT_UPLOAD_DIR
    candidates = [f"img{n}", f"img{n:02d}", f"tat{n}", f"tat{n:02d}"]
    extensions = ["jpg", "jpeg", "png", "JPG", "JPEG", "PNG"]
    for name_base in candidates:
        for ext in extensions:
            path = os.path.join(fixed_dir, f"{name_base}.{ext}")
            if os.path.exists(path):
                with open(path, "rb") as f:
                    image_b64 = base64.b64encode(f.read()).decode()
                break
        if image_b64:
            break
    return jsonify({
        "picture":     n,
        "total":       15,
        "description": scene_desc,
        "image_b64":   image_b64,
        "has_image":   image_b64 is not None
    })


@app.route("/bae/tat/submit", methods=["POST"])
def bae_tat_submit():
    data       = request.json
    session_id = data.get("session_id")
    picture    = data.get("picture")
    story      = data.get("story", "")
    if not session_id or session_id not in BAE_SESSIONS:
        return jsonify({"error": "Invalid session_id"}), 400
    if picture < 1 or picture > 12:
        return jsonify({"error": "Picture must be 1-12"}), 400
    scene_desc = TAT_SCENE_DESCRIPTIONS[picture - 1]
    assessment = record_tat(BAE_SESSIONS[session_id], picture, story, scene_desc)
    return jsonify({"picture": picture, "assessment": assessment,
                    "tat_done": len(BAE_SESSIONS[session_id]["tat"])})


@app.route("/bae/wat/words", methods=["GET"])
def bae_wat_words():
    mode  = request.args.get("mode", "full")
    words = WAT_WORDS if mode == "full" else WAT_WORDS[:20]
    return jsonify({"words": words, "total": len(words)})


@app.route("/bae/wat/submit", methods=["POST"])
def bae_wat_submit():
    data       = request.json
    session_id = data.get("session_id")
    responses  = data.get("responses", [])
    if not session_id or session_id not in BAE_SESSIONS:
        return jsonify({"error": "Invalid session_id"}), 400
    assessment = record_wat(BAE_SESSIONS[session_id], responses)
    return jsonify({"assessment": assessment})


@app.route("/bae/srt/situations", methods=["GET"])
def bae_srt_situations():
    mode = request.args.get("mode", "full")
    sits = SRT_SITUATIONS if mode == "full" else SRT_SITUATIONS[:10]
    return jsonify({"situations": sits, "total": len(sits)})


@app.route("/bae/srt/submit", methods=["POST"])
def bae_srt_submit():
    data       = request.json
    session_id = data.get("session_id")
    sit_id     = data.get("situation_id")
    response   = data.get("response", "")
    if not session_id or session_id not in BAE_SESSIONS:
        return jsonify({"error": "Invalid session_id"}), 400
    try:
        assessment = record_srt(BAE_SESSIONS[session_id], sit_id, response)
    except ValueError as e:
        return jsonify({"error": str(e)}), 400
    return jsonify({"situation_id": sit_id, "assessment": assessment})


@app.route("/bae/sdt/perspectives", methods=["GET"])
def bae_sdt_perspectives():
    return jsonify({"perspectives": SDT_PERSPECTIVES, "total": len(SDT_PERSPECTIVES)})


@app.route("/bae/sdt/submit", methods=["POST"])
def bae_sdt_submit():
    data           = request.json
    session_id     = data.get("session_id")
    perspective_id = data.get("perspective_id")
    response       = data.get("response", "")
    if not session_id or session_id not in BAE_SESSIONS:
        return jsonify({"error": "Invalid session_id"}), 400
    try:
        assessment = record_sdt(BAE_SESSIONS[session_id], perspective_id, response)
    except ValueError as e:
        return jsonify({"error": str(e)}), 400
    return jsonify({"perspective_id": perspective_id, "assessment": assessment})


@app.route("/bae/ba/patterns", methods=["GET"])
def bae_ba_patterns():
    return jsonify({"patterns": BA_PATTERNS, "total": len(BA_PATTERNS)})


@app.route("/bae/ba/submit", methods=["POST"])
def bae_ba_submit():
    data       = request.json
    session_id = data.get("session_id")
    responses  = data.get("responses", [])
    if not session_id or session_id not in BAE_SESSIONS:
        return jsonify({"error": "Invalid session_id"}), 400
    result = record_ba(BAE_SESSIONS[session_id], responses)
    return jsonify({"ba_result": result})


@app.route("/bae/session/finish", methods=["POST"])
def bae_finish():
    data       = request.json
    session_id = data.get("session_id")
    if not session_id or session_id not in BAE_SESSIONS:
        return jsonify({"error": "Invalid session_id"}), 400
    session = BAE_SESSIONS[session_id]
    summary = compute_summary(session)
    return jsonify({
        "session_id": session_id,
        "name":       session["subject_name"],
        "target":     session["target"],
        "attempt":    session["attempt"],
        "timestamp":  session["timestamp"],
        "summary":    summary
    })


@app.route("/bae/session/report", methods=["GET"])
def bae_report():
    session_id = request.args.get("session_id")
    if not session_id or session_id not in BAE_SESSIONS:
        return jsonify({"error": "Invalid session_id"}), 400
    try:
        png_bytes = generate_report_png(BAE_SESSIONS[session_id])
        name      = BAE_SESSIONS[session_id].get("subject_name", "Cadet")
        ts        = BAE_SESSIONS[session_id].get("timestamp", "").replace(" ", "_").replace(":", "")
        filename  = f"BAE_Report_{name}_{ts}.png"
        return Response(
            png_bytes,
            mimetype="image/png",
            headers={
                "Content-Disposition":           f"attachment; filename={filename}",
                "Access-Control-Expose-Headers":  "Content-Disposition"
            }
        )
    except Exception as e:
        return jsonify({"error": f"Report generation failed: {str(e)}"}), 500


# ==========================================
# CBDT ROUTES
# ==========================================

@app.route("/cbdt/session/start", methods=["POST"])
def cbdt_start():
    data = request.json
    name = data.get("name", "Cadet")
    mode = data.get("mode", "nda")
    try:
        result = cbdt_start_session(name, mode)
        return jsonify(result)
    except ValueError as e:
        return jsonify({"error": str(e)}), 400


@app.route("/cbdt/session/chat", methods=["POST"])
def cbdt_chat_route():
    data       = request.json
    session_id = data.get("session_id")
    message    = data.get("message", "").strip()
    if not session_id or not message:
        return jsonify({"error": "session_id and message are required"}), 400
    try:
        result = cbdt_chat(session_id, message)
        return jsonify(result)
    except ValueError as e:
        return jsonify({"error": str(e)}), 404
    except ConnectionError as e:
        return jsonify({"error": str(e)}), 502


@app.route("/cbdt/session/finish", methods=["POST"])
def cbdt_finish_route():
    data       = request.json
    session_id = data.get("session_id")
    if not session_id:
        return jsonify({"error": "session_id is required"}), 400
    try:
        result = cbdt_finish_session(session_id)
        return jsonify(result)
    except ValueError as e:
        return jsonify({"error": str(e)}), 404


@app.route("/cbdt/session/report", methods=["GET"])
def cbdt_report_route():
    session_id = request.args.get("session_id")
    if not session_id:
        return jsonify({"error": "session_id is required"}), 400
    try:
        png_bytes = cbdt_generate_report(session_id)
        from modules.cbdt_engine import CBDT_SESSIONS
        sess     = CBDT_SESSIONS.get(session_id, {})
        name     = sess.get("name", "Cadet")
        ts       = sess.get("timestamp", "").replace(" ", "_").replace(":", "")
        filename = f"CBDT_Profile_{name}_{ts}.png"
        return Response(
            png_bytes,
            mimetype="image/png",
            headers={
                "Content-Disposition":           f"attachment; filename={filename}",
                "Access-Control-Expose-Headers":  "Content-Disposition",
            }
        )
    except ValueError as e:
        return jsonify({"error": str(e)}), 404
    except Exception as e:
        return jsonify({"error": f"Report generation failed: {str(e)}"}), 500


# ==========================================
# RUN  ← must always be last
# ==========================================

if __name__ == "__main__":
    port  = int(os.getenv("PORT", 5001))
    debug = os.getenv("DEBUG", "false").lower() == "true"
    app.run(port=port, debug=debug)