"""
VafaNLP — Bilingual (Persian + English) Natural Language & Requirement Extractor.
Combines VafaMicroTransformer neural intent predictions with lexical/morphological
feature extraction to determine domain, stack, requested features, and edit mode.
"""

import re
from typing import Dict, List

from .neural_lm import VafaMicroTransformer
from .tokenizer import normalize_bilingual

DOMAIN_KEYWORDS = {
    "ecommerce": [
        "فروشگاه", "سبد خرید", "پرداخت", "محصول", "سفارش", "ecommerce", "shop", "store", "cart", "checkout", "product"
    ],
    "crm": [
        "crm", "مشتریان", "مدیریت مشتریان", "سرنخ", "فروش", "معامله", "leads", "deals", "pipeline", "customer"
    ],
    "chatbot": [
        "چتبات", "چت بات", "دستیار گفتگو", "پرسش و پاسخ", "chatbot", "assistant", "conversational", "bot"
    ],
    "ml": [
        "یادگیری ماشین", "مدل یادگیری", "آموزش مدل", "رگرسیون", "داده کاوی", "machine learning", "train model", "regression", "scikit", "pytorch", "dataset"
    ],
    "game3d": [
        "سه بعدی", "سه‌بعدی", "بازی سه بعدی", "3d", "three.js", "webgl", "threejs", "3d game"
    ],
    "dashboard": [
        "داشبورد", "پنل مدیریت", "آمار", "نمودار", "مدیریت", "گزارش", "dashboard", "admin", "analytics", "panel", "chart"
    ],
    "api": [
        "api", "بک اند", "سرور", "سرویس", "rest", "fastapi", "express", "flask", "django", "backend", "microservice", "endpoint"
    ],
    "mobile": [
        "اندروید", "موبایل", "فلاتر", "کاتلین", "اپلیکیشن گوشی", "android", "kotlin", "flutter", "dart", "mobile", "apk", "compose"
    ],
    "game": [
        "بازی", "مار", "پازل", "امتیاز", "کانواس", "game", "arcade", "snake", "tetris", "canvas", "unity", "godot"
    ],
    "portfolio": [
        "پورتفولیو", "رزومه", "نمونه کار", "معرفی شرکت", "لندینگ", "portfolio", "resume", "agency", "landing", "showcase"
    ],
    "blog": [
        "وبلاگ", "بلاگ", "مقاله", "مجله", "خبری", "محتوا", "blog", "cms", "article", "news", "magazine"
    ],
    "auth": [
        "ثبت نام", "ورود", "لاگین", "احراز هویت", "رمز", "پروفایل", "login", "register", "auth", "authentication", "signup"
    ],
    "utility": [
        "ماشین حساب", "تایمر", "پومودورو", "لیست کار", "تبدیل", "calculator", "timer", "todo", "converter", "tool"
    ],
}

STACK_KEYWORDS = {
    "python-fastapi": ["python", "fastapi", "flask", "django", "پایتون", "فست ای پی آی", "جنگو"],
    "node-express": ["node", "express", "typescript", "نود", "اکسپرس", "تایپ اسکریپت"],
    "react": ["react", "next", "ری اکت", "نکست"],
    "flutter": ["flutter", "dart", "فلاتر", "دارت"],
    "kotlin-android": ["kotlin", "android", "compose", "کاتلین", "اندروید"],
    "html-js": ["html", "css", "js", "javascript", "وبسایت", "سایت", "فروشگاه", "داشبورد"],
}

FEATURE_KEYWORDS = {
    "admin_panel": ["پنل مدیریت", "ادمین", "مدیریت محصولات", "admin", "manage"],
    "auth": ["ثبت نام", "ورود", "احراز هویت", "کاربران", "auth", "login", "register", "users"],
    "payment": ["پرداخت", "درگاه", "تسویه", "payment", "checkout", "stripe"],
    "cart": ["سبد خرید", "افزودن به سبد", "cart", "basket"],
    "database": ["دیتابیس", "پایگاه داده", "sqlite", "postgres", "mysql", "mongodb", "database", "sql"],
    "dark_mode": ["حالت شب", "تاریک", "دارک", "dark mode", "dark theme"],
    "search": ["جستجو", "فیلتر", "search", "filter"],
    "charts": ["نمودار", "آمار", "گزارش", "chart", "analytics", "metrics"],
    "rtl": ["فارسی", "راست چین", "rtl", "persian"],
}

EDIT_VERBS = [
    "اضافه کن", "تغییر بده", "ویرایش کن", "اصلاح کن", "رفع کن", "بهبود بده", "حذف کن",
    "همین پروژه", "پروژه فعلی", "قبلی", "add to", "update", "modify", "edit", "fix",
    "change", "refactor", "improve", "remove from", "existing project",
]


def detect_language(text: str) -> str:
    persian_chars = len(re.findall(r"[\u0600-\u06FF]", text))
    latin_chars = len(re.findall(r"[A-Za-z]", text))
    if persian_chars > 0 and persian_chars >= latin_chars * 0.4:
        return "fa"
    return "en"


def parse_user_prompt(
    prompt: str,
    model: VafaMicroTransformer,
    has_active_project: bool = False,
) -> Dict[str, object]:
    norm = normalize_bilingual(prompt.lower())
    lang = detect_language(prompt)
    neural_pred = model.predict_intent(prompt)

    # Combine lexical domain matching with neural model score
    domain_scores: Dict[str, float] = {d: 0.0 for d in DOMAIN_KEYWORDS}
    for domain, kws in DOMAIN_KEYWORDS.items():
        for kw in kws:
            if kw in norm:
                domain_scores[domain] += 2.0 if (" " in kw or len(kw) >= 6) else 1.0

    # Specific disambiguation: 3D game keywords beat generic 2D game
    if any(kw in norm for kw in DOMAIN_KEYWORDS["game3d"]):
        domain_scores["game3d"] += 2.5

    # Boost from neural prediction
    top_neural = str(neural_pred["top_intent"])
    if top_neural in domain_scores:
        domain_scores[top_neural] += float(neural_pred["confidence"]) * 1.5

    best_domain = max(domain_scores.items(), key=lambda x: x[1])[0]
    if domain_scores[best_domain] == 0.0:
        best_domain = top_neural if top_neural != "edit_project" else "utility"

    # Detect edit intent when an active project exists
    is_edit = False
    if has_active_project:
        if any(verb in norm for verb in EDIT_VERBS) or top_neural == "edit_project":
            is_edit = True

    # Detect target stack
    selected_stack = "html-js"
    for stack, kws in STACK_KEYWORDS.items():
        if any(kw in norm for kw in kws):
            selected_stack = stack
            break
    if best_domain == "mobile" and selected_stack == "html-js":
        selected_stack = "kotlin-android"
    if best_domain == "api" and selected_stack == "html-js":
        selected_stack = "python-fastapi"

    # Extract features
    features: List[str] = []
    for feat, kws in FEATURE_KEYWORDS.items():
        if any(kw in norm for kw in kws):
            features.append(feat)
    if lang == "fa" and "rtl" not in features:
        features.append("rtl")
    if best_domain == "ecommerce":
        for req in ("cart", "admin_panel", "payment"):
            if req not in features:
                features.append(req)

    # Derive clean project name
    clean_words = [w for w in re.findall(r"[A-Za-z0-9]+|[\u0600-\u06FF]+", prompt) if len(w) > 1]
    short_title = " ".join(clean_words[:4]) if clean_words else f"Vafa {best_domain.title()} Project"

    return {
        "raw_prompt": prompt,
        "normalized": norm,
        "language": lang,
        "mode": "edit" if is_edit else "create",
        "domain": best_domain,
        "stack": selected_stack,
        "features": features,
        "project_title": short_title,
        "neural_prediction": neural_pred,
    }
