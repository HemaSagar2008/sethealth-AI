"""Red-flag-first symptom comparison service backed by the uploaded PDF guide.

Source: SetHealth AI Disease & Symptom Reference Guide (English edition, 22 Dec 2026, v1.0.0)
Safety rules enforced:
1. Check emergency red flags FIRST. If present, stop routine scoring and return urgent 112/108 guidance.
2. Never present overlap rankings as confirmed diagnoses or fabricated disease probabilities.
3. Weight distinctive symptom patterns higher than nonspecific symptoms (fever, fatigue, headache).
4. Include age-group/pregnancy caution and exact care guidance from the reference PDF.
"""

from __future__ import annotations

import json
import math
import re
from functools import lru_cache
from pathlib import Path
from typing import Any

DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "disease_symptom_reference.json"

STOPWORDS = {
    "a", "an", "and", "are", "as", "at", "be", "been", "being", "by", "can",
    "for", "from", "have", "has", "i", "in", "is", "it", "may", "me", "my",
    "of", "on", "or", "some", "that", "the", "this", "to", "very", "was",
    "with", "feel", "feeling", "having", "get", "getting", "since", "last",
    "days", "day", "week", "weeks", "also", "been", "much", "bad", "like",
    "not", "no", "often", "sometimes", "usually", "after", "when", "during",
    "more", "less", "than", "about", "what", "could", "might", "disease",
    "condition", "symptom", "symptoms",
}

SYNONYM_MAP = {
    "shortness of breath": "breathlessness breathing difficulty",
    "short of breath": "breathlessness breathing difficulty",
    "trouble breathing": "breathlessness breathing difficulty",
    "can't breathe": "severe difficulty breathing",
    "cannot breathe": "severe difficulty breathing",
    "diarrhea": "diarrhoea",
    "anemia": "anaemia",
    "apnea": "apnoea",
    "aging": "ageing",
    "behavior": "behaviour",
    "center": "centre",
    "colors": "colours",
    "yellow eyes": "yellow skin eyes jaundice",
    "yellow skin": "yellow skin eyes jaundice",
    "jaundice": "yellow skin eyes jaundice",
    "peeing": "urination urine",
    "frequent peeing": "frequent urination",
    "burning pee": "burning urination",
    "eye pain": "pain behind eyes",
    "behind eyes": "pain behind eyes",
    "stomach pain": "abdominal pain",
    "belly pain": "abdominal pain",
    "tummy pain": "abdominal pain",
    "loose motion": "diarrhoea watery diarrhoea",
    "loose motions": "diarrhoea watery diarrhoea",
    "tired": "tiredness fatigue",
    "exhausted": "fatigue tiredness weakness",
    "sugar": "diabetes thirst frequent urination",
    "bp": "blood pressure hypertension",
    "ringworm": "ring shaped rash itchy scaly rash",
    "heart racing": "palpitations rapid heartbeat",
    "fast heartbeat": "palpitations rapid heartbeat",
}

# Nonspecific symptoms flagged per page 14 ("Avoid one-to-one symptom matching")
NONSPECIFIC_TOKENS = {"fever", "headache", "fatigue", "tiredness", "weakness", "nausea", "pain", "cough"}

FREE_TEXT_RED_FLAGS = (
    ("chest_pressure", ("chest pain", "chest pressure", "chest tightness", "squeezing chest", "heart attack")),
    ("severe_breathing", ("can't breathe", "cannot breathe", "severe difficulty breathing", "blue lips", "grey lips", "unable to speak")),
    ("stroke_signs", ("face droop", "facial droop", "arm weakness", "slurred speech", "speech difficulty", "sudden vision loss", "stroke")),
    ("unconscious_seizure", ("unconscious", "fainted", "seizure", "convulsion", "new severe confusion")),
    ("severe_bleeding_shock", ("vomiting blood", "black tar", "black stool", "severe bleeding", "coughing blood", "coffee-ground vomit")),
    ("meningitis_signs", ("stiff neck", "light sensitivity", "non-blanching rash", "meningitis")),
    ("severe_allergy", ("tongue swelling", "throat swelling", "anaphylaxis", "wheezing throat")),
    ("severe_dehydration", ("very little urine", "no urine", "severe dehydration", "cannot keep fluids")),
)

CURATED_SYMPTOM_CHIPS: list[str] = [
    "Fever",
    "Sudden high fever",
    "Chills",
    "Sweating",
    "Headache",
    "Pain behind the eyes",
    "Sore throat",
    "Runny nose",
    "Cough",
    "Cough lasting 2–3 weeks or longer",
    "Breathlessness",
    "Wheezing",
    "Muscle/joint pain",
    "Fatigue",
    "Nausea",
    "Vomiting",
    "Diarrhoea",
    "Constipation",
    "Abdominal pain",
    "Bloating",
    "Burning behind breastbone",
    "Dark urine",
    "Yellow skin/eyes (jaundice)",
    "Burning urination",
    "Frequent/urgent urination",
    "Excessive thirst",
    "Blurred vision",
    "Slow-healing wounds",
    "Unexplained weight loss",
    "Weight gain",
    "Palpitations",
    "Dizziness",
    "Pale skin",
    "Swollen ankles/legs",
    "One-sided leg swelling",
    "Rash",
    "Itchy scaly rash",
    "Ring-shaped rash",
    "Joint swelling and warmth",
    "Morning stiffness",
    "Snoring",
    "Persistent low mood",
    "Excessive worry/fear",
    "Irregular or absent periods",
    "Pelvic pain",
    "Sensitivity to light/sound",
]

CONTEXT_OPTIONS = [
    {"id": "mosquito", "label": "Mosquito-bite area / recent dengue or malaria exposure"},
    {"id": "food_water", "label": "Possible unsafe food or water exposure"},
    {"id": "travel", "label": "Recent travel to an endemic region"},
    {"id": "close_contact", "label": "Close contact with a sick person"},
    {"id": "smoking", "label": "Smoking / heavy air-pollution exposure"},
    {"id": "family_history", "label": "Family history of similar condition"},
    {"id": "pregnant", "label": "Pregnant or postpartum"},
    {"id": "immobility", "label": "Recent surgery or prolonged immobility"},
]


def _normalize_text(text: str) -> str:
    s = text.lower().strip()
    for src, dst in SYNONYM_MAP.items():
        if src in s:
            s = s + " " + dst
    s = re.sub(r"[^a-z0-9\s/]+", " ", s)
    s = s.replace("/", " ")
    return re.sub(r"\s+", " ", s).strip()


def _tokenize(text: str) -> set[str]:
    norm = _normalize_text(text)
    tokens = set()
    for tok in norm.split():
        if len(tok) < 2 or tok in STOPWORDS:
            continue
        # Light stemming
        if len(tok) > 5 and tok.endswith("ing"):
            tok = tok[:-3]
        elif len(tok) > 4 and tok.endswith("es"):
            tok = tok[:-2]
        elif len(tok) > 4 and tok.endswith("s") and not tok.endswith("ss"):
            tok = tok[:-1]
        tokens.add(tok)
    return tokens


@lru_cache(maxsize=1)
def load_reference() -> dict[str, Any]:
    return json.loads(DATA_PATH.read_text(encoding="utf-8"))


@lru_cache(maxsize=1)
def _build_index() -> tuple[list[dict[str, Any]], dict[str, float]]:
    ref = load_reference()
    conditions = ref["conditions"]
    df: dict[str, int] = {}
    indexed: list[dict[str, Any]] = []

    for cond in conditions:
        sym_tokens = _tokenize(" ".join(cond["symptoms"]) + " " + cond["symptoms_text"])
        for t in sym_tokens:
            df[t] = df.get(t, 0) + 1
        indexed.append(
            {
                "condition": cond,
                "symptom_tokens": sym_tokens,
                "symptom_phrases": [s.lower() for s in cond["symptoms"]],
                "name_tokens": _tokenize(cond["condition_name"]),
            }
        )

    n = max(1, len(conditions))
    idf: dict[str, float] = {}
    for tok, freq in df.items():
        weight = math.log((n + 1) / (freq + 1)) + 1.0
        if tok in NONSPECIFIC_TOKENS:
            weight *= 0.6
        idf[tok] = round(weight, 4)

    return indexed, idf


def get_catalog() -> dict[str, Any]:
    ref = load_reference()
    categories = list(dict.fromkeys(c["category"] for c in ref["conditions"]))
    return {
        "metadata": ref["metadata"],
        "emergency_red_flags": ref["emergency_red_flags"],
        "categories": categories,
        "suggested_symptoms": CURATED_SYMPTOM_CHIPS,
        "context_options": CONTEXT_OPTIONS,
        "total_conditions": len(ref["conditions"]),
    }


def list_conditions(q: str | None = None, category: str | None = None) -> list[dict[str, Any]]:
    ref = load_reference()
    items = ref["conditions"]
    if category and category != "All":
        items = [c for c in items if c["category"] == category]
    if q and q.strip():
        needle = q.strip().lower()
        items = [
            c
            for c in items
            if needle in c["condition_name"].lower()
            or needle in c["category"].lower()
            or needle in c["symptoms_text"].lower()
            or needle in c["risk_factors"].lower()
        ]
    return items


def compare_symptoms(
    selected_symptoms: list[str],
    free_text: str = "",
    red_flag_ids: list[str] | None = None,
    duration: str = "Not specified",
    severity: str = "Moderate",
    age_group: str = "Adult (18–64)",
    context_tags: list[str] | None = None,
    top_k: int = 6,
) -> dict[str, Any]:
    ref = load_reference()
    red_flag_lookup = {rf["id"]: rf["label"] for rf in ref["emergency_red_flags"]}

    triggered_flags: list[str] = []
    for fid in red_flag_ids or []:
        if fid in red_flag_lookup:
            triggered_flags.append(red_flag_lookup[fid])

    combined_raw = " ; ".join(selected_symptoms + ([free_text] if free_text.strip() else []))
    lowered_raw = combined_raw.lower()

    for fid, keywords in FREE_TEXT_RED_FLAGS:
        if any(kw in lowered_raw for kw in keywords):
            label = red_flag_lookup.get(fid, fid)
            if label not in triggered_flags:
                triggered_flags.append(label)

    # RED-FLAG-FIRST RULE (PDF Page 2): Stop routine scoring immediately if any red flag is present.
    if triggered_flags:
        return {
            "triage_level": "emergency",
            "routine_scoring_stopped": True,
            "emergency_warning": (
                "Emergency warning signs were detected. Routine symptom comparison has been stopped "
                "for your safety. In India, call 112 or 108 immediately or go to the nearest emergency "
                "department. Do not drive yourself if severely unwell."
            ),
            "triggered_red_flags": triggered_flags,
            "possible_conditions": [],
            "uncertainty_note": (
                "Urgent evaluation by emergency clinicians takes priority over any educational symptom comparison."
            ),
            "special_population_note": _population_note(age_group, context_tags or []),
            "source_metadata": ref["metadata"],
            "disclaimer": ref["metadata"]["safety_note"],
        }

    if not combined_raw.strip():
        return {
            "triage_level": "insufficient_input",
            "routine_scoring_stopped": False,
            "emergency_warning": None,
            "triggered_red_flags": [],
            "possible_conditions": [],
            "uncertainty_note": "Please select or describe at least one symptom to compare against the reference guide.",
            "special_population_note": _population_note(age_group, context_tags or []),
            "source_metadata": ref["metadata"],
            "disclaimer": ref["metadata"]["safety_note"],
        }

    user_tokens = _tokenize(combined_raw)
    ctx_set = set(context_tags or [])
    if age_group == "Older adult (65+)":
        ctx_set.add("older_adult")
    if duration in ("2–3+ weeks", "Months / gradual"):
        ctx_set.update({"persistent", "chronic"})
    elif duration in ("< 24 hours", "1–3 days"):
        ctx_set.add("acute")

    indexed, idf = _build_index()
    scored: list[tuple[float, dict[str, Any], list[str], list[str]]] = []

    for entry in indexed:
        cond = entry["condition"]
        sym_tokens = entry["symptom_tokens"]
        overlap_tokens = user_tokens & sym_tokens
        name_overlap = user_tokens & entry["name_tokens"]

        if not overlap_tokens and not name_overlap:
            continue

        # Weighted token score prioritizing distinctive symptoms
        raw_score = sum(idf.get(t, 1.0) for t in overlap_tokens)
        raw_score += sum(2.0 for _ in name_overlap)

        # Phrase-level bonus when user symptom matches a listed PDF symptom closely
        matched_symptoms: list[str] = []
        unmatched_symptoms: list[str] = []
        user_sel_lower = {s.lower() for s in selected_symptoms}

        for sym_label in cond["symptoms"]:
            sl = sym_label.lower()
            s_toks = _tokenize(sl)
            phrase_hit = sl in user_sel_lower or sl in lowered_raw
            tok_hit = bool(s_toks) and (len(s_toks & user_tokens) / len(s_toks)) >= 0.5
            if phrase_hit or tok_hit:
                matched_symptoms.append(sym_label)
                if phrase_hit:
                    raw_score += 1.8
            else:
                unmatched_symptoms.append(sym_label)

        # Context alignment boost (small, educational only)
        cond_ctx = set(cond.get("context_tags", []))
        ctx_matches = len(cond_ctx & ctx_set)
        raw_score += ctx_matches * 0.7

        if raw_score <= 0:
            continue

        scored.append((raw_score, cond, matched_symptoms, unmatched_symptoms))

    scored.sort(key=lambda item: (-item[0], -len(item[2]), item[1]["condition_name"]))
    top_matches = scored[:top_k]

    max_score = top_matches[0][0] if top_matches else 1.0
    results: list[dict[str, Any]] = []

    for score, cond, matched_s, unmatched_s in top_matches:
        matched_count = len(matched_s)
        if matched_count >= 3 or (matched_count >= 2 and score >= max(6.5, max_score * 0.78)):
            overlap_level = "strong"
            overlap_label = "Stronger symptom overlap"
        elif matched_count >= 2 or score >= 4.0:
            overlap_level = "moderate"
            overlap_label = "Moderate symptom overlap"
        else:
            overlap_level = "low"
            overlap_label = "Low / nonspecific overlap"

        results.append(
            {
                "condition_id": cond["condition_id"],
                "condition_name": cond["condition_name"],
                "category": cond["category"],
                "overlap_level": overlap_level,
                "overlap_label": overlap_label,
                "matched_symptoms": matched_s[:6],
                "other_typical_symptoms": unmatched_s[:5],
                "typical_onset_duration": cond["typical_onset_duration"],
                "risk_factors": cond["risk_factors"],
                "red_flags": cond["red_flags"],
                "complications": cond["complications"],
                "care_guidance": cond["care_guidance"],
                "source": cond["source"],
                "reviewed_on": cond["reviewed_on"],
                "version": cond["version"],
            }
        )

    # Triage guidance level (never claim diagnosis!)
    triage_level = "urgent_review" if severity == "Severe" else "routine_clinical_review"

    return {
        "triage_level": triage_level,
        "routine_scoring_stopped": False,
        "emergency_warning": None,
        "triggered_red_flags": [],
        "input_summary": {
            "selected_symptoms": selected_symptoms,
            "free_text": free_text.strip(),
            "duration": duration,
            "severity": severity,
            "age_group": age_group,
            "context_tags": list(context_tags or []),
        },
        "possible_conditions": results,
        "uncertainty_note": (
            "These ranked entries are educational possibilities based strictly on symptom overlap with "
            "the 64-condition SetHealth AI Disease & Symptom Reference Guide. The same symptom can occur "
            "in many unrelated conditions, and this ranking is NOT a diagnosis or a probability percentage. "
            "Please consult a qualified clinician for assessment."
        ),
        "special_population_note": _population_note(age_group, context_tags or []),
        "source_metadata": ref["metadata"],
        "disclaimer": ref["metadata"]["safety_note"],
    }


def _population_note(age_group: str, context_tags: list[str]) -> str | None:
    notes: list[str] = []
    if age_group == "Child (<18)":
        notes.append("Children can have different presentations and lower urgency thresholds — consult a paediatrician promptly.")
    elif age_group == "Older adult (65+)":
        notes.append("Older adults may present with subtler symptoms (such as confusion or fatigue) — seek earlier medical review.")
    if "pregnant" in context_tags:
        notes.append("Because pregnancy/postpartum status was noted, consult an obstetrician or clinician directly with lower urgency thresholds.")
    return " ".join(notes) if notes else None


def find_reference_snippets_for_chat(user_message: str, max_items: int = 3) -> list[dict[str, Any]]:
    """Lightweight helper used by the AI Health Assistant chatbot to ground replies in the PDF."""
    result = compare_symptoms(selected_symptoms=[], free_text=user_message, top_k=max_items)
    if result.get("triage_level") == "emergency":
        return []
    return [
        c for c in result.get("possible_conditions", [])
        if c["overlap_level"] in ("strong", "moderate") or len(c["matched_symptoms"]) >= 1
    ][:max_items]
