"""
VafaTokenizer — Custom Bilingual (Persian + English + Code) Subword & Token Engine.
Built from scratch with Persian character normalization, code operator splitting,
and learned BPE-style merge vocabulary persisted to JSON.
"""

import json
import re
from collections import Counter
from pathlib import Path
from typing import Dict, List, Tuple

WEIGHTS_DIR = Path(__file__).resolve().parent / "weights"
TOKENIZER_PATH = WEIGHTS_DIR / "tokenizer.json"

SPECIAL_TOKENS = ["<PAD>", "<UNK>", "<BOS>", "<EOS>", "<SEP>", "<CODE>", "<FA>", "<EN>"]

# Persian / Arabic character normalization table
PERSIAN_CHAR_MAP = str.maketrans({
    "ي": "ی",
    "ى": "ی",
    "ك": "ک",
    "ة": "ه",
    "ؤ": "و",
    "إ": "ا",
    "أ": "ا",
    "ٱ": "ا",
    "۰": "0",
    "۱": "1",
    "۲": "2",
    "۳": "3",
    "۴": "4",
    "۵": "5",
    "۶": "6",
    "۷": "7",
    "۸": "8",
    "۹": "9",
})


def normalize_bilingual(text: str) -> str:
    text = text.translate(PERSIAN_CHAR_MAP)
    # Normalize ZWNJ and collapse whitespace
    text = text.replace("\u200c", " ")
    text = re.sub(r"\s+", " ", text).strip()
    return text


def pre_tokenize(text: str) -> List[str]:
    text = normalize_bilingual(text)
    # Split identifiers, Persian words, English words, numbers, and code punctuation
    pattern = r"[\u0600-\u06FF]+|[A-Za-z_][A-Za-z0-9_]*|[0-9]+|==|!=|<=|>=|=>|->|[^\s\w]"
    return re.findall(pattern, text)


class VafaTokenizer:
    def __init__(self) -> None:
        self.token_to_id: Dict[str, int] = {}
        self.id_to_token: Dict[int, str] = {}
        self.merges: List[Tuple[str, str]] = []
        self._init_base_vocab()

    def _init_base_vocab(self) -> None:
        self.token_to_id = {tok: idx for idx, tok in enumerate(SPECIAL_TOKENS)}
        self.id_to_token = {idx: tok for idx, tok in enumerate(SPECIAL_TOKENS)}

    def train(self, texts: List[str], max_vocab_size: int = 1200) -> Dict[str, int]:
        self._init_base_vocab()
        word_freqs: Counter = Counter()
        for t in texts:
            for tok in pre_tokenize(t.lower()):
                word_freqs[tok] += 1

        # Add frequent whole tokens first and subword character n-grams
        for tok, _freq in word_freqs.most_common(max_vocab_size - len(self.token_to_id) - 128):
            if tok not in self.token_to_id:
                idx = len(self.token_to_id)
                self.token_to_id[tok] = idx
                self.id_to_token[idx] = tok

        # Learn subword character bigrams for unseen morphological variants
        pair_freqs: Counter = Counter()
        for tok, freq in word_freqs.items():
            chars = list(tok)
            for i in range(len(chars) - 1):
                pair_freqs[(chars[i], chars[i + 1])] += freq

        self.merges = []
        for (a, b), _ in pair_freqs.most_common(128):
            if len(self.token_to_id) >= max_vocab_size:
                break
            merged = a + b
            self.merges.append((a, b))
            if merged not in self.token_to_id:
                idx = len(self.token_to_id)
                self.token_to_id[merged] = idx
                self.id_to_token[idx] = merged

        # Ensure individual characters exist as fallback
        for tok in word_freqs:
            for ch in tok:
                if ch not in self.token_to_id and len(self.token_to_id) < max_vocab_size + 256:
                    idx = len(self.token_to_id)
                    self.token_to_id[ch] = idx
                    self.id_to_token[idx] = ch

        self.save()
        return {"vocab_size": len(self.token_to_id), "merges": len(self.merges)}

    def encode(self, text: str, add_special: bool = True) -> List[int]:
        ids: List[int] = [self.token_to_id["<BOS>"]] if add_special else []
        unk_id = self.token_to_id["<UNK>"]
        for tok in pre_tokenize(text.lower()):
            if tok in self.token_to_id:
                ids.append(self.token_to_id[tok])
            else:
                # Subword fallback
                matched = False
                i = 0
                while i < len(tok):
                    if i + 2 <= len(tok) and tok[i : i + 2] in self.token_to_id:
                        ids.append(self.token_to_id[tok[i : i + 2]])
                        i += 2
                        matched = True
                    elif tok[i] in self.token_to_id:
                        ids.append(self.token_to_id[tok[i]])
                        i += 1
                        matched = True
                    else:
                        i += 1
                if not matched:
                    ids.append(unk_id)
        if add_special:
            ids.append(self.token_to_id["<EOS>"])
        return ids

    def decode(self, ids: List[int]) -> str:
        tokens = []
        for idx in ids:
            tok = self.id_to_token.get(idx, "")
            if tok not in SPECIAL_TOKENS:
                tokens.append(tok)
        return " ".join(tokens)

    @property
    def vocab_size(self) -> int:
        return len(self.token_to_id)

    def save(self, path: Path = TOKENIZER_PATH) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        payload = {
            "token_to_id": self.token_to_id,
            "merges": self.merges,
        }
        path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

    def load(self, path: Path = TOKENIZER_PATH) -> bool:
        if not path.exists():
            return False
        data = json.loads(path.read_text(encoding="utf-8"))
        self.token_to_id = {str(k): int(v) for k, v in data["token_to_id"].items()}
        self.id_to_token = {int(v): str(k) for k, v in self.token_to_id.items()}
        self.merges = [tuple(m) for m in data.get("merges", [])]
        return True
