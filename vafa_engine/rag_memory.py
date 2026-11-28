"""
VafaVectorStore — Local SQLite-backed TF-IDF & Cosine Similarity RAG Memory.
Retrieves architectural patterns, security rules, and past user feedback corrections
with zero external vector database API calls.
"""

import math
from collections import Counter
from typing import Dict, List

from .db import get_conn
from .tokenizer import pre_tokenize


def _tf_vector(text: str) -> Dict[str, float]:
    tokens = pre_tokenize(text.lower())
    if not tokens:
        return {}
    counts = Counter(tokens)
    total = len(tokens)
    return {tok: cnt / total for tok, cnt in counts.items()}


def _cosine_sim(v1: Dict[str, float], v2: Dict[str, float]) -> float:
    if not v1 or not v2:
        return 0.0
    common = set(v1.keys()) & set(v2.keys())
    if not common:
        return 0.0
    dot = sum(v1[k] * v2[k] for k in common)
    n1 = math.sqrt(sum(val * val for val in v1.values()))
    n2 = math.sqrt(sum(val * val for val in v2.values()))
    if n1 == 0.0 or n2 == 0.0:
        return 0.0
    return dot / (n1 * n2)


def query_rag(query: str, top_k: int = 3) -> List[Dict[str, object]]:
    conn = get_conn()
    rows = conn.execute(
        "SELECT id, title, domain, language, content, tags FROM rag_documents"
    ).fetchall()
    feedback_rows = conn.execute(
        "SELECT id, prompt, domain, stack, correction_note FROM feedback_samples WHERE approved_for_training = 1 AND correction_note != '' ORDER BY id DESC LIMIT 20"
    ).fetchall()
    conn.close()

    q_vec = _tf_vector(query)
    scored: List[Dict[str, object]] = []

    for row in rows:
        doc_text = f"{row['title']} {row['domain']} {row['tags']} {row['content']}"
        score = _cosine_sim(q_vec, _tf_vector(doc_text))
        if score > 0.02:
            scored.append(
                {
                    "id": row["id"],
                    "title": row["title"],
                    "domain": row["domain"],
                    "language": row["language"],
                    "content": row["content"],
                    "score": round(score, 4),
                    "source": "rag_knowledge",
                }
            )

    for fb in feedback_rows:
        fb_text = f"{fb['prompt']} {fb['domain']} {fb['stack']} {fb['correction_note']}"
        score = _cosine_sim(q_vec, _tf_vector(fb_text))
        if score > 0.05:
            scored.append(
                {
                    "id": f"feedback_{fb['id']}",
                    "title": f"Learned Feedback ({fb['domain']})",
                    "domain": fb["domain"],
                    "language": fb["stack"],
                    "content": fb["correction_note"],
                    "score": round(score, 4),
                    "source": "feedback_memory",
                }
            )

    scored.sort(key=lambda x: float(x["score"]), reverse=True)
    return scored[:top_k]
