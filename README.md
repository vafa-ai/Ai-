# Vafa Code AI — Autonomous AI Vibe Coding Platform

Powered by **Vafa AI Coding Engine**, an independent bilingual (Persian RTL + English LTR) multi-agent coding engine with **zero external commercial AI API dependencies** (no OpenAI, Gemini, or Claude API calls).

## Architecture
- **Frontend**: React 19 + Tailwind CSS v4 + TypeScript (`src/`)
- **Backend Gateway**: Node.js + Express (`server.ts`) with rate limiting, security headers, and SSE streaming
- **Independent AI Engine (`vafa_engine/`)**:
  - `tokenizer.py`: Custom bilingual Persian/English/Code subword tokenizer
  - `neural_lm.py`: Pure-Python `VafaMicroTransformer` trained locally from scratch
  - `rag_memory.py`: SQLite-backed TF-IDF + Cosine Similarity Vector Memory
  - `nlp_parser.py`: Bilingual intent, stack, feature, and edit-mode parser
  - `agents.py`: 10-Agent Orchestrator (`PlanningAgent`, `DatabaseAgent`, `BackendAgent`, `FrontendAgent`, `CodingAgent`, `SecurityAgent`, `DebuggingAgent`, `TestingAgent`, `OptimizationAgent`, `BuildAgent`)
  - `training/train_lora.py`: GPU QLoRA fine-tuning pipeline for open-weight 7B+ models (`Qwen2.5-Coder`, `DeepSeek-Coder-V2`, `StarCoder2`, `CodeGemma`)
- **Database**: Persistent SQLite (`vafa_code.db`)
- **Native Android App (`android_app/`)**: Kotlin + Jetpack Compose Material 3 RTL/LTR mobile client

## Running Locally
```bash
npm install
npm run dev
```
Open `http://localhost:3000`. Default local architect account: `architect@vafacode.local` / `VafaCode2026!`.

## Building the Android APK
In environments with JDK 17 + Android SDK installed:
```bash
docker build -f Dockerfile.android -t vafa-apk .
```
Or trigger `.github/workflows/build-apk.yml` in GitHub Actions.
