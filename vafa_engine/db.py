"""
SQLite Persistence Layer for Vafa Code AI & Vafa AI Coding Engine.
Manages users, sessions, projects, files, version snapshots, conversations,
RAG documents, feedback samples, security audit logs, and model training runs.
"""

import hashlib
import json
import os
import secrets
import sqlite3
import time
from pathlib import Path
from typing import Any, Dict, List, Optional

BASE_DIR = Path(__file__).resolve().parent.parent
DB_PATH = BASE_DIR / "vafa_code.db"


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA foreign_keys=ON;")
    return conn


def hash_password(password: str, salt: Optional[str] = None) -> str:
    if salt is None:
        salt = secrets.token_hex(16)
    dk = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt.encode("utf-8"),
        n=16384,
        r=8,
        p=1,
        dklen=32,
    )
    return f"{salt}:{dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        salt, expected_hex = stored_hash.split(":", 1)
        computed = hash_password(password, salt)
        return secrets.compare_digest(computed, f"{salt}:{expected_hex}")
    except Exception:
        return False


def init_db() -> None:
    conn = get_conn()
    cur = conn.cursor()

    cur.executescript(
        """
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            email TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'architect',
            password_hash TEXT NOT NULL,
            preferred_lang TEXT NOT NULL DEFAULT 'fa',
            created_at REAL NOT NULL
        );

        CREATE TABLE IF NOT EXISTS sessions (
            token TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            expires_at REAL NOT NULL,
            created_at REAL NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS projects (
            id TEXT PRIMARY KEY,
            user_id TEXT,
            name TEXT NOT NULL,
            description TEXT NOT NULL,
            domain TEXT NOT NULL,
            primary_language TEXT NOT NULL,
            stack_json TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'ready',
            last_test_report TEXT DEFAULT '',
            last_security_report TEXT DEFAULT '',
            created_at REAL NOT NULL,
            updated_at REAL NOT NULL
        );

        CREATE TABLE IF NOT EXISTS project_files (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            project_id TEXT NOT NULL,
            path TEXT NOT NULL,
            language TEXT NOT NULL,
            content TEXT NOT NULL,
            sha256 TEXT NOT NULL,
            updated_at REAL NOT NULL,
            UNIQUE(project_id, path),
            FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS project_versions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            project_id TEXT NOT NULL,
            version_tag TEXT NOT NULL,
            summary TEXT NOT NULL,
            snapshot_json TEXT NOT NULL,
            created_at REAL NOT NULL,
            FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            project_id TEXT,
            role TEXT NOT NULL,
            content TEXT NOT NULL,
            agent_trace_json TEXT DEFAULT '[]',
            created_at REAL NOT NULL
        );

        CREATE TABLE IF NOT EXISTS feedback_samples (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            prompt TEXT NOT NULL,
            domain TEXT NOT NULL,
            stack TEXT NOT NULL,
            rating INTEGER NOT NULL,
            correction_note TEXT DEFAULT '',
            approved_for_training INTEGER NOT NULL DEFAULT 1,
            created_at REAL NOT NULL
        );

        CREATE TABLE IF NOT EXISTS rag_documents (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            domain TEXT NOT NULL,
            language TEXT NOT NULL,
            content TEXT NOT NULL,
            tags TEXT NOT NULL,
            created_at REAL NOT NULL
        );

        CREATE TABLE IF NOT EXISTS security_events (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            event_type TEXT NOT NULL,
            severity TEXT NOT NULL,
            target TEXT NOT NULL,
            detail TEXT NOT NULL,
            created_at REAL NOT NULL
        );

        CREATE TABLE IF NOT EXISTS model_runs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            model_name TEXT NOT NULL,
            epochs INTEGER NOT NULL,
            samples_count INTEGER NOT NULL,
            final_loss REAL NOT NULL,
            vocab_size INTEGER NOT NULL,
            params_count INTEGER NOT NULL,
            duration_ms REAL NOT NULL,
            created_at REAL NOT NULL
        );

        CREATE TABLE IF NOT EXISTS ai_providers (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            provider_type TEXT NOT NULL,
            model_id TEXT NOT NULL,
            endpoint TEXT DEFAULT '',
            task_role TEXT NOT NULL DEFAULT 'general',
            is_default INTEGER NOT NULL DEFAULT 0,
            is_enabled INTEGER NOT NULL DEFAULT 1,
            api_key_masked TEXT DEFAULT '',
            api_key_hash TEXT DEFAULT '',
            total_tokens INTEGER NOT NULL DEFAULT 0,
            updated_at REAL NOT NULL
        );

        CREATE TABLE IF NOT EXISTS token_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            provider_id TEXT NOT NULL,
            task_name TEXT NOT NULL,
            prompt_tokens INTEGER NOT NULL,
            completion_tokens INTEGER NOT NULL,
            created_at REAL NOT NULL
        );

        CREATE TABLE IF NOT EXISTS notifications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            body TEXT NOT NULL,
            level TEXT NOT NULL DEFAULT 'info',
            is_read INTEGER NOT NULL DEFAULT 0,
            created_at REAL NOT NULL
        );
        """
    )

    # Safe schema migrations for existing DB files
    for alter_sql in (
        "ALTER TABLE projects ADD COLUMN is_favorite INTEGER NOT NULL DEFAULT 0",
        "ALTER TABLE projects ADD COLUMN is_archived INTEGER NOT NULL DEFAULT 0",
    ):
        try:
            cur.execute(alter_sql)
        except sqlite3.OperationalError:
            pass

    now = time.time()

    # Seed built-in AI Providers if empty
    cur.execute("SELECT COUNT(*) FROM ai_providers")
    if cur.fetchone()[0] == 0:
        providers_seed = [
            ("prov_vafa_native", "Vafa AI Coding Engine (Built-in)", "vafa-native", "vafa-micro-transformer-v1", "http://127.0.0.1:8765", "all", 1, 1),
            ("prov_ollama_qwen", "Ollama Local (Qwen2.5-Coder)", "ollama-local", "qwen2.5-coder:7b", "http://127.0.0.1:11434/api/tags", "coding", 0, 1),
            ("prov_vllm_deepseek", "vLLM Server (DeepSeek-Coder-V2)", "vllm-open", "deepseek-ai/DeepSeek-Coder-V2-Lite-Instruct", "http://127.0.0.1:8001/v1/models", "architecture", 0, 1),
        ]
        for pid, pname, ptype, mid, ep, role, is_def, is_en in providers_seed:
            cur.execute(
                """
                INSERT INTO ai_providers (id, name, provider_type, model_id, endpoint, task_role, is_default, is_enabled, api_key_masked, api_key_hash, total_tokens, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', '', 0, ?)
                """,
                (pid, pname, ptype, mid, ep, role, is_def, is_en, now),
            )

    cur.execute("SELECT COUNT(*) FROM notifications")
    if cur.fetchone()[0] == 0:
        cur.execute(
            "INSERT INTO notifications (title, body, level, is_read, created_at) VALUES (?, ?, 'info', 0, ?)",
            ("Vafa AI Engine Ready", "Independent 12-stage Vibe Coding orchestrator initialized with SQLite.", now),
        )

    # Seed default local architect account (password: VafaCode2026!)
    cur.execute("SELECT id FROM users WHERE email = ?", ("architect@vafacode.local",))
    if not cur.fetchone():
        cur.execute(
            """
            INSERT INTO users (id, email, name, role, password_hash, preferred_lang, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                "user_vafa_admin",
                "architect@vafacode.local",
                "Vafa Lead Architect",
                "architect",
                hash_password("VafaCode2026!"),
                "fa",
                now,
            ),
        )

    # Seed starter RAG knowledge documents if empty
    cur.execute("SELECT COUNT(*) FROM rag_documents")
    if cur.fetchone()[0] == 0:
        seed_docs = [
            (
                "rag_sec_sql",
                "Parameterized SQLite & PostgreSQL Queries",
                "security",
                "python",
                "Always bind parameters using '?' in sqlite3 or '%s' in psycopg2. Never concatenate f-strings into SQL execute calls.",
                "sql,injection,security,sqlite,postgres",
            ),
            (
                "rag_sec_xss",
                "XSS Prevention & Output Encoding",
                "security",
                "javascript",
                "Use textContent instead of innerHTML for untrusted user strings. Escape HTML entities and enforce Content-Security-Policy headers.",
                "xss,dom,javascript,html,security",
            ),
            (
                "rag_arch_ecom",
                "E-Commerce Storefront + Admin Architecture",
                "ecommerce",
                "fullstack",
                "Separate product catalog, cart state, checkout validation, order ledger, and admin inventory CRUD endpoints behind session authentication.",
                "ecommerce,shop,cart,admin,payment,فروشگاه,سبد خرید",
            ),
            (
                "rag_arch_android",
                "Jetpack Compose Clean MVVM Architecture",
                "mobile",
                "kotlin",
                "Organize Android screens with Material 3 Navy/ElectricBlue theme, RTL LayoutDirection support, ViewModel StateFlow, and Retrofit/OkHttp backend bridge.",
                "android,kotlin,compose,rtl,mobile,اندروید",
            ),
            (
                "rag_arch_fastapi",
                "FastAPI / Express REST Service Pattern",
                "api",
                "python",
                "Structure REST backends with health checks, Pydantic/JSON schema validation, rate limiting middleware, and structured JSON error responses.",
                "api,fastapi,express,backend,rest,سرور",
            ),
        ]
        for doc_id, title, domain, lang, content, tags in seed_docs:
            cur.execute(
                """
                INSERT INTO rag_documents (id, title, domain, language, content, tags, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (doc_id, title, domain, lang, content, tags, now),
            )

    # Seed an initial sample project if empty
    cur.execute("SELECT COUNT(*) FROM projects")
    if cur.fetchone()[0] == 0:
        demo_id = "proj_vafa_starter"
        demo_files = [
            (
                "index.html",
                "html",
                """<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>فروشگاه نمونه وفا</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <header class="topbar">
    <h1>فروشگاه دیجیتال وفا</h1>
    <button id="cart-btn" type="button">سبد خرید (<span id="cart-count">0</span>)</button>
  </header>
  <main class="grid" id="product-grid"></main>
  <script src="app.js"></script>
</body>
</html>
""",
            ),
            (
                "styles.css",
                "css",
                """body { margin: 0; font-family: system-ui, sans-serif; background: #0f172a; color: #f8fafc; }
.topbar { display: flex; justify-content: space-between; align-items: center; padding: 16px 24px; border-bottom: 1px solid #1e293b; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; padding: 24px; }
.card { background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 16px; }
button { background: #2563eb; color: #fff; border: 0; padding: 8px 14px; border-radius: 8px; cursor: pointer; }
""",
            ),
            (
                "app.js",
                "javascript",
                """const products = [
  { id: 1, name: 'کیبورد مکانیکی مهندسی', price: 4200000 },
  { id: 2, name: 'مانیتور ۴کی برنامه‌نویسی', price: 18500000 },
  { id: 3, name: 'هدفون استودیویی بی‌سیم', price: 6900000 }
];
let cartCount = 0;
const grid = document.getElementById('product-grid');
const countEl = document.getElementById('cart-count');
products.forEach((p) => {
  const card = document.createElement('article');
  card.className = 'card';
  const title = document.createElement('h3');
  title.textContent = p.name;
  const price = document.createElement('p');
  price.textContent = p.price.toLocaleString('fa-IR') + ' تومان';
  const btn = document.createElement('button');
  btn.textContent = 'افزودن به سبد';
  btn.addEventListener('click', () => {
    cartCount += 1;
    countEl.textContent = String(cartCount);
  });
  card.append(title, price, btn);
  grid.appendChild(card);
});
""",
            ),
        ]
        cur.execute(
            """
            INSERT INTO projects (id, user_id, name, description, domain, primary_language, stack_json, status, last_test_report, last_security_report, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                demo_id,
                "user_vafa_admin",
                "Vafa Digital Storefront",
                "نمونه پروژه فروشگاه اینترنتی دو زبانه تولیدشده توسط موتور Vafa AI",
                "ecommerce",
                "html-js",
                json.dumps(["HTML5", "CSS3", "JavaScript"]),
                "verified",
                json.dumps({"passed": 2, "failed": 0, "summary": "DOM & syntax checks passed"}),
                json.dumps({"issues": 0, "score": "Clean", "checked_files": 3}),
                now,
                now,
            ),
        )
        for path, lang, content in demo_files:
            sha = hashlib.sha256(content.encode("utf-8")).hexdigest()
            cur.execute(
                """
                INSERT INTO project_files (project_id, path, language, content, sha256, updated_at)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (demo_id, path, lang, content, sha, now),
            )
        cur.execute(
            """
            INSERT INTO project_versions (project_id, version_tag, summary, snapshot_json, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                demo_id,
                "v1.0.0",
                "Initial storefront generation by Vafa Multi-Agent Engine",
                json.dumps([{"path": p, "language": l, "content": c} for p, l, c in demo_files]),
                now,
            ),
        )

    cur.execute("SELECT COUNT(*) FROM security_events")
    if cur.fetchone()[0] == 0:
        cur.execute(
            """
            INSERT INTO security_events (event_type, severity, target, detail, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                "engine_boot",
                "info",
                "vafa_engine",
                "Independent Vafa AI Coding Engine initialized with zero external AI API keys",
                now,
            ),
        )

    conn.commit()
    conn.close()


def log_security_event(event_type: str, severity: str, target: str, detail: str) -> None:
    conn = get_conn()
    conn.execute(
        """
        INSERT INTO security_events (event_type, severity, target, detail, created_at)
        VALUES (?, ?, ?, ?, ?)
        """,
        (event_type, severity, target, detail, time.time()),
    )
    conn.commit()
    conn.close()
