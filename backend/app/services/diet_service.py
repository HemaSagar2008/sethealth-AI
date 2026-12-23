from __future__ import annotations

from typing import Any

GENERAL_MEALS: dict[str, dict[str, list[dict[str, Any]]]] = {
    "vegetarian": {
        "breakfast": [
            {
                "name": "Moong Dal Chilla with Mint Chutney",
                "notes": "High-fiber savory lentil pancake paired with green chutney and cucumber slices.",
                "tags": ["high-fiber", "protein"],
                "allergens": ["optional peanuts/mustard"],
            },
            {
                "name": "Vegetable Poha with Roasted Chana",
                "notes": "Light flattened rice cooked with peas, carrots, curry leaves, and roasted Bengal gram.",
                "tags": ["balanced", "quick"],
                "allergens": ["peanuts (skip if allergic)"],
            },
            {
                "name": "Idli with Vegetable-Rich Sambar",
                "notes": "Steamed fermented batter served with lentil-and-drumstick sambar instead of excess chutney.",
                "tags": ["south-indian", "fermented"],
                "allergens": [],
            },
        ],
        "lunch": [
            {
                "name": "Jowar/Wheat Phulka, Dal Tadka & Seasonal Sabzi",
                "notes": "Pair 2 rotis with yellow/masoor dal, sautéed greens (bhindi/palak/lauki), and plain curd.",
                "tags": ["balanced", "indian-classic"],
                "allergens": ["gluten (use jowar/bajra if avoiding)", "dairy (curd)"],
            },
            {
                "name": "Rajma or Chole with Small Portion Brown Rice & Salad",
                "notes": "Fill half the plate with kachumber salad (cucumber, tomato, onion, lemon) and legumes.",
                "tags": ["high-fiber", "plant-protein"],
                "allergens": [],
            },
            {
                "name": "Millet Khichdi with Vegetables & Chaas",
                "notes": "Foxtail or barnyard millet cooked with moong dal and mixed vegetables.",
                "tags": ["light", "whole-grain"],
                "allergens": ["dairy (chaas)"],
            },
        ],
        "dinner": [
            {
                "name": "Palak Paneer / Tofu with 1–2 Multigrain Rotis",
                "notes": "Leafy greens with moderate low-oil paneer (or firm tofu for dairy-free diets).",
                "tags": ["protein", "dinner-light"],
                "allergens": ["dairy (paneer)", "soy (tofu)", "gluten (roti)"],
            },
            {
                "name": "Vegetable Daliya & Sprouts Bowl",
                "notes": "Savory broken wheat porridge alongside lightly steamed moong sprouts.",
                "tags": ["high-fiber", "light"],
                "allergens": ["gluten (daliya)"],
            },
            {
                "name": "Bottle Gourd (Lauki) Dal Soup & Stir-Fried Beans",
                "notes": "Comforting, lower-refined-carb evening option ideal 2–3 hours before sleep.",
                "tags": ["hydrating", "light"],
                "allergens": [],
            },
        ],
    },
    "non_vegetarian": {
        "breakfast": [
            {
                "name": "Vegetable Masala Omelette with Multigrain Toast",
                "notes": "Two eggs folded with spinach, onion, tomato, and coriander.",
                "tags": ["protein", "savory"],
                "allergens": ["eggs", "gluten (toast)"],
            },
            {
                "name": "Ragi or Besan Chilla with Boiled Egg Whites",
                "notes": "Balances complex carbs with lean morning protein.",
                "tags": ["balanced", "protein"],
                "allergens": ["eggs"],
            },
            {
                "name": "Moong Dal Idli with Sambar (or Egg Bhurji)",
                "notes": "Gentle fermented start paired with a protein side.",
                "tags": ["south-indian", "balanced"],
                "allergens": ["eggs (if included)"],
            },
        ],
        "lunch": [
            {
                "name": "Grilled Chicken Tikka, Phulka & Cucumber Raita",
                "notes": "Lightly spiced tandoori/pan-grilled chicken with whole-grain roti and fresh salad.",
                "tags": ["lean-protein", "indian-classic"],
                "allergens": ["dairy (raita)", "gluten (roti)"],
            },
            {
                "name": "Home-Style Fish Curry with Moderate Brown Rice & Greens",
                "notes": "Regional fish curry (low oil) paired with sautéed beans or spinach.",
                "tags": ["omega-3", "balanced"],
                "allergens": ["fish"],
            },
            {
                "name": "Egg Curry with Jowar Bhakri & Salad",
                "notes": "Wholesome protein paired with high-fiber millet flatbread.",
                "tags": ["high-fiber", "protein"],
                "allergens": ["eggs"],
            },
        ],
        "dinner": [
            {
                "name": "Clear Chicken & Vegetable Soup with Sautéed Greens",
                "notes": "Warm, light, hydrating evening meal with steady protein.",
                "tags": ["light", "hydrating"],
                "allergens": [],
            },
            {
                "name": "Tandoori/Steamed Fish with Roasted Cauliflower & Zucchini",
                "notes": "Minimal oil preparation alongside colorful non-starchy vegetables.",
                "tags": ["omega-3", "light"],
                "allergens": ["fish"],
            },
            {
                "name": "Pepper Chicken Stir-Fry with Dal & Small Roti",
                "notes": "Focus half the plate on steamed or sautéed seasonal vegetables.",
                "tags": ["protein", "balanced"],
                "allergens": ["gluten (roti)"],
            },
        ],
    },
}


def build_recommendations(
    diet_preference: str = "vegetarian",
    allergies_text: str = "",
) -> dict[str, Any]:
    pref_key = "non_vegetarian" if diet_preference == "non_vegetarian" else "vegetarian"
    allergy_tokens = [
        a.strip().lower()
        for a in allergies_text.replace(";", ",").split(",")
        if a.strip()
    ]

    def annotate_and_filter(meals: list[dict[str, Any]]) -> list[dict[str, Any]]:
        results = []
        for meal in meals:
            allergen_str = " ".join(meal["allergens"]).lower()
            matched_allergens = [tok for tok in allergy_tokens if tok in allergen_str]
            results.append(
                {
                    **meal,
                    "allergy_warning": (
                        f"Check ingredients for: {', '.join(matched_allergens)}"
                        if matched_allergens
                        else None
                    ),
                }
            )
        return results

    raw = GENERAL_MEALS[pref_key]
    return {
        "diet_preference": diet_preference,
        "allergies_checked": allergy_tokens,
        "meals": {
            "breakfast": annotate_and_filter(raw["breakfast"]),
            "lunch": annotate_and_filter(raw["lunch"]),
            "dinner": annotate_and_filter(raw["dinner"]),
        },
        "physical_activity": [
            "Aim for regular moderate movement such as brisk walking, cycling, or swimming as cleared by your physician.",
            "Try brief 10–15 minute walks after meals to support everyday energy and post-meal comfort.",
            "Include gentle strength or resistance exercises twice a week alongside daily stretching.",
            "Start slowly and stop if you notice dizziness, chest pain, or unusual breathlessness.",
        ],
        "sleep_and_hydration": [
            "Keep a regular sleep and wake schedule — aim for restful sleep each night in a quiet, dark room.",
            "Drink plain water regularly throughout the day; unsweetened chaas (buttermilk) or lime water are refreshing alternatives.",
            "Limit sugary packaged juices, colas, and sweetened teas.",
        ],
        "healthy_habits": [
            "Fill roughly half your lunch/dinner plate with non-starchy vegetables and salads.",
            "Prefer whole grains (millets, oats, whole wheat) and pulses over heavily refined snacks.",
            "Pair meals with routine check-ups and lab tests as advised by your healthcare provider.",
            "Manage stress with breathing exercises, outdoor breaks, or social connection.",
        ],
        "safety_note": (
            "These are general educational lifestyle suggestions — not a medical prescription. "
            "No food or diet cures diabetes. Always check for personal allergies and consult "
            "a qualified doctor or registered dietitian before major dietary changes."
        ),
    }
