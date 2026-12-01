# QuantumPass — Quantum-Inspired Password Security Platform

QuantumPass is a full-stack cybersecurity engineering and research application exploring cryptographically secure password generation, unbiased bit-level sampling, statistical randomness diagnostics, Qiskit quantum-circuit simulation, and a modular genuine Quantum Random Number Generator (QRNG) provider interface.

> **Scientific Honesty Notice:** Ordinary pseudorandom data and classical Qiskit circuit simulations are **not** genuine quantum randomness. QuantumPass clearly labels every entropy source and never claims that quantum-generated randomness alone makes a short, predictable, or reused password unbreakable.

---

## Features

- **Home Dashboard (`/`)**: Overview of QuantumPass with interactive password preview, generation pipeline diagram, and comparison of PRNG vs. CSPRNG vs. genuine QRNG.
- **Password Generator (`/generator`)**:
  - Configurable length (12–128 characters), uppercase, lowercase, numbers, special symbols, and ambiguous character exclusion (`O0l1I|`).
  - Three generation modes:
    1. **CSPRNG (Default)** — OS entropy via Python `secrets` (or Web Crypto API fallback).
    2. **Quantum-Inspired Simulation** — Qiskit Hadamard superposition simulation XOR-conditioned with OS CSPRNG bytes.
    3. **Genuine QRNG Provider** — Enabled only when external provider credentials are configured in `.env`; transparently falls back to CSPRNG otherwise.
  - Exact constrained entropy `log2(|S|)` calculated via inclusion-exclusion alongside unconstrained `L × log2(N)` and constraint penalty.
  - Unbiased bit-level rejection sampling (**zero modulo bias**) + Fisher-Yates secure shuffling.
  - Session generation history is **OFF by default** and never persisted or sent to any server.
- **Quantum Entropy Engine (`/entropy`)**:
  - Live provider health registry (`CSPRNG`, `Qiskit Simulator`, `ANU QRNG`, `Custom HTTP QRNG`).
  - Raw random-bit acquisition with monobit frequency test, runs test, Shannon entropy per bit, longest run check, and 16-bin nibble chi-squared uniformity histogram.
  - Interactive Qiskit Hadamard circuit simulator.
- **Password Security Analyzer (`/analyzer`)**:
  - **100% browser-local analysis by default** — passwords never leave your device unless you explicitly click *Cross-Check via Backend API*.
  - Detects length issues, low diversity, repetitions, alphabetical/numeric sequences, keyboard walks, common passwords (including leetspeak variants), dictionary terms, and year patterns.
  - Never echoes, stores, or logs analyzed passwords.
- **How It Works (`/how-it-works`)**: Scientifically accurate 7-section guide with an interactive qubit probability explorer (`Ry(θ)|0⟩` Bloch cross-section).
- **About & Privacy (`/about`)**: Architecture summary, security philosophy, and clear data collection statement.

---

## Project Structure

```text
Quantum-Pass/
├── backend/
│   ├── app/
│   │   ├── core/          # Config, secret-redacting logging, rate limit, security headers
│   │   ├── data/          # Local wordlist & keyboard patterns
│   │   ├── providers/     # Modular QRNGProvider interface & adapters
│   │   ├── routes/        # health, password, quantum FastAPI routers
│   │   ├── schemas/       # Pydantic v2 request/response schemas
│   │   ├── services/      # password_engine, entropy_engine, quantum_engine, password_analyzer
│   │   └── main.py        # FastAPI app with redacted validation errors & CORS
│   └── requirements.txt
├── frontend/
│   ├── app/               # Next.js App Router pages (/, /generator, /entropy, /analyzer, /how-it-works, /about)
│   ├── components/        # UI primitives, Navbar, Footer, Generator, Analyzer, Charts, Visualizers
│   ├── hooks/             # useQuantumStatus
│   ├── lib/               # API client, Web Crypto unbiased generator, local analyzer & wordlist
│   ├── types/             # TypeScript API interfaces
│   └── public/            # Static assets
├── tests/
│   ├── backend/           # Pytest security, entropy, quantum & API tests
│   └── frontend/          # Vitest crypto, analyzer & UI component tests
├── .env.example
├── .gitignore
├── package.json
└── requirements.txt
```

---

## Local Setup

### Prerequisites
- Python 3.10+
- Node.js 20+ and npm

### 1. Environment Configuration
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

Optional frontend override (`frontend/.env.local`):
```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

### 2. Backend Setup (FastAPI + Qiskit)
```bash
python -m pip install -r backend/requirements.txt
python -m uvicorn app.main:app --app-dir backend --reload --host 127.0.0.1 --port 8000
```
API docs are available in development at `http://127.0.0.1:8000/docs`.

### 3. Frontend Setup (Next.js)
```bash
npm --prefix frontend install
npm --prefix frontend run dev
```
Open `http://localhost:3000`.

---

## Connecting a Genuine QRNG Provider (Optional)

Genuine QRNG providers are **unconfigured by default** so QuantumPass safely uses OS CSPRNG until you supply credentials. Never commit real API keys.

### Option A: ANU Quantum Random Numbers API
Set in backend `.env`:
```env
QRNG_PROVIDER=anu
ANU_QRNG_API_KEY=your_api_key_here
ANU_QRNG_API_URL=https://api.quantumnumbers.anu.edu.au
```

### Option B: Custom HTTP QRNG Endpoint
Expected JSON response containing `"data"` (uint8 array), `"hex"` (hex string), or `"base64"`:
```env
QRNG_PROVIDER=custom_http
QRNG_API_URL=https://your-qrng-endpoint.example/random
QRNG_API_KEY=your_api_key_here
QRNG_API_AUTH_HEADER=x-api-key
```

If the configured provider is unreachable, QuantumPass logs only the error class name (never credentials) and explicitly falls back to OS CSPRNG with `fallback_used: true`.

---

## Running Tests

### Backend (Pytest)
```bash
python -m pytest tests/backend -v
```

### Frontend (Vitest)
```bash
npm --prefix frontend run test
```

### Production Build Check
```bash
npm --prefix frontend run build
```

---

## Backend REST API

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/v1/health` | Service health & Qiskit availability |
| `POST` | `/api/v1/password/generate` | Generate unbiased password with exact entropy metadata |
| `POST` | `/api/v1/password/analyze` | In-memory password analysis (no logging/storage/echo) |
| `GET` | `/api/v1/quantum/status` | Entropy provider registry & baseline diagnostics |
| `POST` | `/api/v1/quantum/simulate` | Run classical Qiskit superposition simulation |
| `POST` | `/api/v1/quantum/sample` | Acquire raw bit sample & run statistical diagnostics |

---

## Security & Deployment Notes

- Always serve QuantumPass over **HTTPS** in production and set `ENVIRONMENT=production` to enable HSTS and disable OpenAPI docs.
- Restrict `CORS_ORIGINS` to your exact frontend origin.
- API keys for external QRNG providers remain strictly on the backend and are never exposed to frontend bundles.
- Validation errors automatically strip user `input` fields so passwords are never echoed in error responses.
- Responses for `/api/v1/password/*` send `Cache-Control: no-store`.
