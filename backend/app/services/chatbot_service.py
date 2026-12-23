from __future__ import annotations

import httpx

from app.config import AI_API_KEY, AI_MODEL, AI_PROVIDER
from app.services.symptom_matcher import find_reference_snippets_for_chat

SYSTEM_PROMPT = """You are SetHealth AI, a careful, empathetic educational health assistance chatbot for users in India.
Strict safety rules:
1. You provide educational information only. NEVER claim or imply a confirmed medical diagnosis.
2. NEVER prescribe medicines, recommend starting/stopping drugs, or change medication doses.
3. For potentially life-threatening symptoms (chest pain, difficulty breathing, fainting, confusion, stroke signs, severe bleeding, suicidal thoughts), immediately tell the user to call 112 or 108 (India) or go to the nearest emergency room. Do NOT delay emergency care.
4. Keep explanations clear, warm, concise, and easy to read.
5. When asked about diet or lifestyle, offer general, safe Indian food and healthy habit suggestions — NEVER claim that any food cures diabetes or disease.
6. Encourage consulting a qualified healthcare professional for diagnosis, lab interpretation, and treatment.
7. Reference official public health portals only when appropriate (WHO: who.int, ICMR: icmr.gov.in, MoHFW: mohfw.gov.in). Do not fabricate specific guidelines or citations.
"""

EMERGENCY_KEYWORDS = (
    "chest pain",
    "chest pressure",
    "can't breathe",
    "cannot breathe",
    "difficulty breathing",
    "shortness of breath",
    "fainting",
    "unconscious",
    "stroke",
    "slurred speech",
    "face drooping",
    "severe bleeding",
    "heart attack",
    "suicidal",
    "kill myself",
    "overdose",
)

EMERGENCY_RESPONSE = (
    "⚠️ **Urgent Medical Warning:** What you described may require immediate emergency medical attention.\n\n"
    "Please **call 112 or 108 (India)** or go to the nearest hospital emergency department right away. "
    "Do not wait for a chatbot response or attempt to manage severe symptoms at home alone."
)


def is_ai_configured() -> bool:
    _, api_key, _ = _resolve_runtime_ai()
    return bool(api_key)


def _detect_emergency(text: str) -> bool:
    lowered = text.lower()
    return any(keyword in lowered for keyword in EMERGENCY_KEYWORDS)


def _safe_educational_fallback(user_message: str) -> str:
    """Honest, safe educational fallback when external AI API is unconfigured or unavailable."""
    q = user_message.lower()

    header = (
        "*(Safe Fallback Mode — Live AI API key is not configured on this server yet, "
        "so this response uses reviewed general educational guidance instead of an LLM.)*\n\n"
    )

    if any(w in q for w in ("fasting glucose", "fasting blood", "sugar level", "blood sugar")):
        return header + (
            "**About Fasting Blood Glucose:**\n"
            "Fasting blood glucose measures blood sugar after at least 8 hours without food (water is usually allowed). "
            "Doctors use it alongside other tests like HbA1c to evaluate how your body handles glucose.\n\n"
            "- Bring your exact lab report and units (`mg/dL` vs `mmol/L`) to a qualified doctor for interpretation.\n"
            "- Hydration, recent illness, stress, and sleep can temporarily affect readings.\n"
            "- Official reference portals: WHO (`who.int`) and ICMR (`icmr.gov.in`)."
        )

    if "hba1c" in q or "a1c" in q:
        return header + (
            "**About HbA1c:**\n"
            "HbA1c reflects your average blood glucose over roughly the past 2–3 months, rather than a single moment in time.\n\n"
            "- It does not require fasting for most lab tests.\n"
            "- Conditions like anemia or certain blood disorders can affect HbA1c readings, so always review results with your physician.\n"
            "- A SetHealth AI risk estimate never replaces a confirmed lab HbA1c evaluation."
        )

    if any(w in q for w in ("blood pressure", "bp", "systolic", "diastolic", "hypertension")):
        return header + (
            "**About Blood Pressure Measurements:**\n"
            "Blood pressure has two numbers (`mmHg`): **systolic** (pressure when the heart beats) and **diastolic** "
            "(pressure when the heart rests between beats).\n\n"
            "- Sit quietly for 5 minutes with feet flat and arm supported at heart level for more consistent home readings.\n"
            "- Single elevated readings can be affected by stress or caffeine — track patterns and discuss them with a doctor.\n"
            "- If high BP comes with chest pain, vision changes, or breathlessness, call **112 / 108** immediately."
        )

    if any(w in q for w in ("diet", "food", "breakfast", "lunch", "dinner", "meal", "vegetarian", "eat", "indian")):
        return header + (
            "**General Balanced Indian Meal Ideas (Educational):**\n"
            "No food cures diabetes, but balanced portions of fiber, protein, and whole grains can support steady everyday energy:\n\n"
            "- **Breakfast:** Vegetable moong dal chilla with mint chutney, or idli/dosa paired with dal-rich sambar, or besan omelette/scrambled eggs if non-vegetarian/eggetarian.\n"
            "- **Lunch:** Phulka/jowar/bajra roti or moderate brown rice with dal/rajma/chole, seasonal sabzi, and curd (or grilled fish/chicken curry for non-veg).\n"
            "- **Dinner:** Lighter plate with vegetable soup or palak dal, sautéed vegetables, and paneer/tofu/egg/lean protein.\n"
            "- Always account for personal food allergies and consult a registered dietitian or physician for individualized plans."
        )

    if any(w in q for w in ("risk", "result", "diabetes", "score", "high risk", "medium risk", "low risk")):
        return header + (
            "**Understanding Your Diabetes Risk Assessment:**\n"
            "SetHealth AI's Type 2 diabetes screening tool uses a calibrated Logistic Regression model trained on the public "
            "Pima Indians Diabetes dataset, with special emphasis on **recall** (sensitivity) so fewer elevated-risk cases are missed.\n\n"
            "- **Low / Medium / High** are statistical risk estimates, NOT a diagnosis.\n"
            "- If your result is **High**, arrange a prompt visit with a qualified doctor for confirmatory lab tests.\n"
            "- Good questions to ask your doctor: *'Should I get a lab fasting glucose and HbA1c test?'* and *'Which lifestyle changes fit my history best?'*"
        )

    if any(w in q for w in ("medicine", "tablet", "dose", "metformin", "insulin", "prescribe", "pill", "drug")):
        return header + (
            "**Important Medication Safety Notice:**\n"
            "SetHealth AI **cannot prescribe medicines, recommend starting or stopping medication, or adjust doses**.\n\n"
            "Please speak directly with your prescribing doctor or a licensed pharmacist before making any changes to medications."
        )

    if any(w in q for w in ("exercise", "walk", "activity", "sleep", "water", "hydrat", "lifestyle")):
        return header + (
            "**General Healthy Lifestyle Habits:**\n"
            "- **Movement:** Regular daily walking (such as short 10–15 minute walks after meals) and safe strength/flexibility exercises if cleared by your doctor.\n"
            "- **Sleep:** Aim for a consistent sleep routine in a cool, dark room.\n"
            "- **Hydration:** Favor plain water, unsweetened buttermilk (chaas), or lemon water over sugar-sweetened drinks.\n"
            "- For individualized exercise limits — especially with heart or joint conditions — consult a doctor."
        )

    # Cross-reference user message against the 64-condition PDF guide
    pdf_matches = find_reference_snippets_for_chat(user_message, max_items=3)
    if pdf_matches:
        lines = [
            "**Possible Educational Matches from SetHealth AI Reference Guide (64 Conditions):**",
            "Symptoms overlap across many conditions — this is **NOT a diagnosis**.",
            "",
        ]
        for match in pdf_matches:
            matched_str = ", ".join(match["matched_symptoms"]) if match["matched_symptoms"] else "General topic match"
            lines.append(
                f"- **{match['condition_name']}** ({match['category']} · *{match['overlap_label']}*): "
                f"Matched: {matched_str}. **When to seek care:** {match['care_guidance']}"
            )
        lines.append("")
        lines.append(
            "Use the **Symptom Checker** to add duration, severity, age group, and check emergency warning signs. "
            "Always consult a qualified doctor for diagnosis and treatment."
        )
        return header + "\n".join(lines)

    return header + (
        "Thank you for your question. Because the live AI API service is not configured yet, I can currently share "
        "general educational guidance on:\n"
        "- Fasting blood glucose & HbA1c basics\n"
        "- Blood pressure readings\n"
        "- Understanding your diabetes risk estimate\n"
        "- Comparing symptoms against the **64-condition SetHealth AI Disease & Symptom Reference Guide**\n"
        "- Balanced Indian vegetarian & non-vegetarian meal ideas\n"
        "- Healthy sleep, hydration & movement habits\n\n"
        "For personalized diagnosis or treatment, please consult a qualified healthcare professional. "
        "Official public health portals: **WHO** (`who.int`), **ICMR** (`icmr.gov.in`), and **MoHFW** (`mohfw.gov.in`).\n"
        "*(To enable full conversational AI responses, add `GEMINI_API_KEY` or `OPENAI_API_KEY` on the backend server.)*"
    )


def _resolve_runtime_ai() -> tuple[str, str, str]:
    """Read current AI provider/key/model dynamically so newly injected env keys work immediately."""
    import os
    gemini_key = os.getenv("GEMINI_API_KEY", "").strip()
    openai_key = os.getenv("OPENAI_API_KEY", "").strip()
    raw_key = os.getenv("AI_API_KEY", "").strip()
    explicit = os.getenv("AI_PROVIDER", "").strip().lower()

    if explicit in ("gemini", "openai"):
        provider = explicit
    elif gemini_key:
        provider = "gemini"
    elif openai_key:
        provider = "openai"
    else:
        provider = AI_PROVIDER

    if provider == "openai":
        key = raw_key or openai_key or AI_API_KEY
        model = os.getenv("AI_MODEL", "gpt-4o-mini" if provider != AI_PROVIDER else AI_MODEL).strip()
    else:
        key = raw_key or gemini_key or AI_API_KEY
        model = os.getenv("AI_MODEL", "gemini-2.5-flash" if provider != AI_PROVIDER else AI_MODEL).strip()

    if key.startswith("replace-with-"):
        key = ""
    return provider, key, model


def _build_pdf_context_for_llm(user_message: str) -> str:
    matches = find_reference_snippets_for_chat(user_message, max_items=3)
    if not matches:
        return ""
    lines = [
        "\n\n[Internal Grounding Context — SetHealth AI Disease & Symptom Reference Guide (v1.0.0, 2026-12-22)]"
    ]
    for m in matches:
        lines.append(
            f"- {m['condition_name']} ({m['category']}): matched={', '.join(m['matched_symptoms'])}; "
            f"risk_factors={m['risk_factors']}; care_guidance={m['care_guidance']}"
        )
    lines.append("[Present only as educational possibilities with uncertainty, never a confirmed diagnosis.]")
    return "\n".join(lines)


LANGUAGE_NAMES: dict[str, str] = {
    "en": "English",
    "hi": "Hindi (हिन्दी)",
    "te": "Telugu (తెలుగు)",
    "ta": "Tamil (தமிழ்)",
    "kn": "Kannada (ಕನ್ನಡ)",
    "ml": "Malayalam (മലയാളം)",
}


async def generate_chat_reply(
    user_message: str,
    history: list[dict[str, str]],
    language: str = "en",
) -> tuple[str, str, str | None]:
    """Return (reply_text, response_mode, safety_flag)."""
    lang_code = (language or "en").split("-")[0].lower()
    lang_name = LANGUAGE_NAMES.get(lang_code, "English")

    if _detect_emergency(user_message):
        return EMERGENCY_RESPONSE, "emergency_guardrail", "emergency"

    # Guardrail for explicit medication dosing requests even when AI key is present
    lowered = user_message.lower()
    medication_flag = None
    if any(w in lowered for w in ("change dose", "increase dose", "decrease dose", "stop taking", "prescribe me")):
        medication_flag = "medication_boundary"

    provider, api_key, model = _resolve_runtime_ai()
    if not api_key:
        note = ""
        if lang_code != "en":
            note = (
                f"\n\n*(Language note: You selected **{lang_name}**. Live {lang_name} translation "
                "activates automatically once `GEMINI_API_KEY` or `OPENAI_API_KEY` is configured on the server; "
                "in Safe Fallback Mode, reference text is shown in English.)*"
            )
        return _safe_educational_fallback(user_message) + note, "safe_fallback", medication_flag

    lang_hint = f"\n\n[Respond clearly in {lang_name}.]" if lang_code != "en" else ""
    grounded_message = user_message + _build_pdf_context_for_llm(user_message) + lang_hint
    try:
        if provider == "gemini":
            reply = await _call_gemini(grounded_message, history, api_key, model)
            return reply, "ai_api_gemini", medication_flag
        else:
            reply = await _call_openai_compatible(grounded_message, history, api_key, model)
            return reply, f"ai_api_{provider}", medication_flag
    except Exception:
        fallback = (
            _safe_educational_fallback(user_message)
            + "\n\n*(The external AI service was temporarily unreachable, so a safe fallback response was shown.)*"
        )
        return fallback, "safe_fallback_error", medication_flag


async def _call_gemini(
    user_message: str,
    history: list[dict[str, str]],
    api_key: str,
    model: str,
) -> str:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    contents = []
    for item in history[-10:]:
        role = "user" if item["sender"] == "user" else "model"
        contents.append({"role": role, "parts": [{"text": item["content"]}]})
    contents.append({"role": "user", "parts": [{"text": user_message}]})

    headers = {"x-goog-api-key": api_key, "Content-Type": "application/json"}
    payload = {
        "system_instruction": {"parts": [{"text": SYSTEM_PROMPT}]},
        "contents": contents,
        "generationConfig": {"temperature": 0.4, "maxOutputTokens": 700},
    }

    async with httpx.AsyncClient(timeout=20.0) as client:
        resp = await client.post(url, headers=headers, json=payload)
        resp.raise_for_status()
        data = resp.json()

    candidates = data.get("candidates") or []
    parts = candidates[0].get("content", {}).get("parts", []) if candidates else []
    text = "".join(part.get("text", "") for part in parts).strip()
    if not text:
        raise ValueError("Empty response from Gemini API.")
    return text


async def _call_openai_compatible(
    user_message: str,
    history: list[dict[str, str]],
    api_key: str,
    model: str,
) -> str:
    url = "https://api.openai.com/v1/chat/completions"
    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    for item in history[-10:]:
        role = "user" if item["sender"] == "user" else "assistant"
        messages.append({"role": role, "content": item["content"]})
    messages.append({"role": "user", "content": user_message})

    headers = {"Authorization": f"Bearer {api_key}"}
    payload = {
        "model": model,
        "messages": messages,
        "temperature": 0.4,
        "max_tokens": 700,
    }

    async with httpx.AsyncClient(timeout=20.0) as client:
        resp = await client.post(url, headers=headers, json=payload)
        resp.raise_for_status()
        data = resp.json()

    text = data["choices"][0]["message"]["content"].strip()
    if not text:
        raise ValueError("Empty response from AI API.")
    return text
