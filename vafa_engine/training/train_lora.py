"""
Vafa AI Coding Engine — GPU QLoRA Fine-Tuning Pipeline (PyTorch + Hugging Face + PEFT).
Designed for scaling Vafa Code AI on GPU servers (NVIDIA RTX 3090/4090/A100) using
permissive open-weight base models such as Qwen/Qwen2.5-Coder-7B-Instruct.

Usage on GPU host:
  pip install torch transformers peft bitsandbytes datasets accelerate
  python3 vafa_engine/training/train_lora.py --base_model Qwen/Qwen2.5-Coder-7B-Instruct
"""

import argparse
import json
from pathlib import Path


def build_training_dataset(db_path: Path, out_jsonl: Path) -> int:
    import sqlite3

    conn = sqlite3.connect(str(db_path))
    rows = conn.execute(
        "SELECT prompt, domain, stack, correction_note FROM feedback_samples WHERE approved_for_training = 1"
    ).fetchall()
    conn.close()

    out_jsonl.parent.mkdir(parents=True, exist_ok=True)
    count = 0
    with out_jsonl.open("w", encoding="utf-8") as f:
        for prompt, domain, stack, note in rows:
            record = {
                "instruction": prompt,
                "input": f"domain={domain}; stack={stack}",
                "output": note or f"Generate modular {stack} project for {domain}.",
            }
            f.write(json.dumps(record, ensure_ascii=False) + "\n")
            count += 1
    return count


def run_qlora_training(base_model: str, dataset_path: Path, output_dir: Path) -> None:
    try:
        import torch
        from datasets import load_dataset
        from peft import LoraConfig, get_peft_model, prepare_model_for_kbit_training
        from transformers import (
            AutoModelForCausalLM,
            AutoTokenizer,
            BitsAndBytesConfig,
            Trainer,
            TrainingArguments,
        )
    except ImportError as exc:
        raise RuntimeError(
            "GPU fine-tuning dependencies (torch, transformers, peft, bitsandbytes, datasets) "
            "are not installed in this CPU-only container."
        ) from exc

    bnb_config = BitsAndBytesConfig(
        load_in_4bit=True,
        bnb_4bit_quant_type="nf4",
        bnb_4bit_compute_dtype=torch.bfloat16,
        bnb_4bit_use_double_quant=True,
    )
    tokenizer = AutoTokenizer.from_pretrained(base_model, trust_remote_code=False)
    model = AutoModelForCausalLM.from_pretrained(base_model, quantization_config=bnb_config, device_map="auto")
    model = prepare_model_for_kbit_training(model)

    lora_config = LoraConfig(
        r=16,
        lora_alpha=32,
        target_modules=["q_proj", "k_proj", "v_proj", "o_proj"],
        lora_dropout=0.05,
        bias="none",
        task_type="CAUSAL_LM",
    )
    model = get_peft_model(model, lora_config)
    ds = load_dataset("json", data_files=str(dataset_path), split="train")

    def tokenize_fn(batch):
        texts = [f"### Instruction:\n{i}\n### Response:\n{o}" for i, o in zip(batch["instruction"], batch["output"])]
        toks = tokenizer(texts, truncation=True, max_length=1024, padding="max_length")
        toks["labels"] = toks["input_ids"].copy()
        return toks

    tokenized = ds.map(tokenize_fn, batched=True)
    args = TrainingArguments(
        output_dir=str(output_dir),
        per_device_train_batch_size=2,
        gradient_accumulation_steps=4,
        num_train_epochs=3,
        learning_rate=2e-4,
        fp16=torch.cuda.is_available(),
        logging_steps=10,
        save_strategy="epoch",
    )
    trainer = Trainer(model=model, args=args, train_dataset=tokenized)
    trainer.train()
    model.save_pretrained(str(output_dir))
    tokenizer.save_pretrained(str(output_dir))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Vafa QLoRA Fine-Tuning Script")
    parser.add_argument("--base_model", default="Qwen/Qwen2.5-Coder-7B-Instruct")
    parser.add_argument("--db", default="vafa_code.db")
    parser.add_argument("--out", default="vafa_engine/weights/lora_adapter")
    args = parser.parse_args()

    dataset_file = Path("vafa_engine/data/feedback_dataset.jsonl")
    n = build_training_dataset(Path(args.db), dataset_file)
    print(f"Exported {n} approved training records to {dataset_file}")
    run_qlora_training(args.base_model, dataset_file, Path(args.out))
