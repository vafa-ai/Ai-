"""
Modular Inference Adapter Layer for Vafa AI Coding Engine.
Allows swapping seamlessly between:
  1. VafaMicroTransformer (Built-in CPU pure-Python engine, zero external deps)
  2. Local llama.cpp GGUF server (http://127.0.0.1:8081/completion)
  3. Local vLLM OpenAI-compatible open-weight server (http://127.0.0.1:8001/v1)
"""

import json
import urllib.request
from typing import Dict, Optional


class LocalInferenceAdapter:
    def __init__(self, backend: str = "vafa-micro", endpoint: Optional[str] = None) -> None:
        self.backend = backend
        self.endpoint = endpoint

    def health_check(self) -> Dict[str, object]:
        if self.backend == "vafa-micro":
            return {"backend": "vafa-micro", "status": "online", "mode": "cpu-local"}
        if not self.endpoint:
            return {"backend": self.backend, "status": "unconfigured"}
        try:
            with urllib.request.urlopen(self.endpoint, timeout=1.5) as resp:
                return {"backend": self.backend, "status": "online", "http_code": resp.status}
        except Exception as exc:
            return {"backend": self.backend, "status": "offline", "error": str(exc)}

    def generate_gguf(self, prompt: str, max_tokens: int = 512) -> Optional[str]:
        if not self.endpoint:
            return None
        req = urllib.request.Request(
            f"{self.endpoint.rstrip('/')}/completion",
            data=json.dumps({"prompt": prompt, "n_predict": max_tokens, "temperature": 0.2}).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=30) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
            return payload.get("content")
