"""
VafaProviderLayer — Independent Multi-Model AI Provider Abstraction.
Decouples the UI and Orchestrator from any single model backend.
Defaults to the zero-API built-in Vafa AI Coding Engine, while allowing
optional connection to local open-weight runners (Ollama, llama.cpp, vLLM)
or custom server-side endpoints with masked key storage.
"""

import hashlib
import json
import time
import urllib.request
from typing import Any, Dict, List, Optional

from .db import get_conn


def _mask_key(raw_key: str) -> str:
    if not raw_key or len(raw_key) < 8:
        return ""
    return f"{raw_key[:4]}••••{raw_key[-4:]}"


def list_providers() -> List[Dict[str, Any]]:
    conn = get_conn()
    rows = conn.execute(
        "SELECT id, name, provider_type, model_id, endpoint, task_role, is_default, is_enabled, api_key_masked, total_tokens, updated_at FROM ai_providers ORDER BY is_default DESC, id ASC"
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


def upsert_provider(data: Dict[str, Any]) -> Dict[str, Any]:
    pid = str(data.get("id", "")).strip() or f"prov_{hashlib.md5(str(time.time()).encode()).hexdigest()[:8]}"
    name = str(data.get("name", "Custom Provider")).strip()
    ptype = str(data.get("provider_type", "local-open")).strip()
    model_id = str(data.get("model_id", "qwen2.5-coder:7b")).strip()
    endpoint = str(data.get("endpoint", "")).strip()
    task_role = str(data.get("task_role", "general")).strip()
    raw_key = str(data.get("api_key", "")).strip()
    masked = _mask_key(raw_key)
    now = time.time()

    conn = get_conn()
    existing = conn.execute("SELECT id, api_key_masked, api_key_hash FROM ai_providers WHERE id = ?", (pid,)).fetchone()
    key_hash = hashlib.sha256(raw_key.encode("utf-8")).hexdigest() if raw_key else (existing["api_key_hash"] if existing else "")
    final_masked = masked or (existing["api_key_masked"] if existing else "")

    conn.execute(
        """
        INSERT INTO ai_providers (id, name, provider_type, model_id, endpoint, task_role, is_default, is_enabled, api_key_masked, api_key_hash, total_tokens, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, 0, 1, ?, ?, 0, ?)
        ON CONFLICT(id) DO UPDATE SET
          name=excluded.name,
          provider_type=excluded.provider_type,
          model_id=excluded.model_id,
          endpoint=excluded.endpoint,
          task_role=excluded.task_role,
          api_key_masked=excluded.api_key_masked,
          api_key_hash=excluded.api_key_hash,
          updated_at=excluded.updated_at
        """,
        (pid, name, ptype, model_id, endpoint, task_role, final_masked, key_hash, now),
    )
    conn.commit()
    conn.close()
    return {"id": pid, "name": name, "provider_type": ptype, "model_id": model_id}


def set_default_provider(provider_id: str) -> bool:
    conn = get_conn()
    row = conn.execute("SELECT id FROM ai_providers WHERE id = ?", (provider_id,)).fetchone()
    if not row:
        conn.close()
        return False
    conn.execute("UPDATE ai_providers SET is_default = 0")
    conn.execute("UPDATE ai_providers SET is_default = 1, is_enabled = 1 WHERE id = ?", (provider_id,))
    conn.commit()
    conn.close()
    return True


def record_token_usage(provider_id: str, prompt_tokens: int, completion_tokens: int, task_name: str) -> None:
    total = max(0, prompt_tokens + completion_tokens)
    conn = get_conn()
    conn.execute(
        "UPDATE ai_providers SET total_tokens = total_tokens + ?, updated_at = ? WHERE id = ?",
        (total, time.time(), provider_id),
    )
    conn.execute(
        "INSERT INTO token_logs (provider_id, task_name, prompt_tokens, completion_tokens, created_at) VALUES (?, ?, ?, ?, ?)",
        (provider_id, task_name, prompt_tokens, completion_tokens, time.time()),
    )
    conn.commit()
    conn.close()


def check_provider_health(provider_id: str) -> Dict[str, Any]:
    conn = get_conn()
    row = conn.execute("SELECT * FROM ai_providers WHERE id = ?", (provider_id,)).fetchone()
    conn.close()
    if not row:
        return {"ok": False, "status": "not_found"}
    if row["provider_type"] == "vafa-native":
        return {"ok": True, "status": "online", "detail": "Built-in Vafa AI Coding Engine (CPU local)"}
    endpoint = str(row["endpoint"] or "").strip()
    if not endpoint:
        return {"ok": False, "status": "missing_endpoint"}
    try:
        with urllib.request.urlopen(endpoint, timeout=1.5) as resp:
            return {"ok": resp.status < 400, "status": "online", "http_code": resp.status}
    except Exception as exc:
        return {"ok": False, "status": "unreachable", "detail": str(exc)}
