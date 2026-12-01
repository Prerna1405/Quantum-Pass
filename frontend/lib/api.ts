import type {
  EntropySampleResponse,
  HealthResponse,
  PasswordAnalyzeResponse,
  PasswordGenerateRequest,
  PasswordGenerateResponse,
  QuantumSimulateRequest,
  QuantumSimulateResponse,
  QuantumStatusResponse,
} from "@/types/api";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(init?.headers ?? {}),
      },
      cache: "no-store",
    });

    if (!res.ok) {
      let detail = `Request failed (${res.status})`;
      try {
        const body = await res.json();
        if (typeof body?.detail === "string") {
          detail = body.detail;
        }
      } catch {
        // Keep safe generic message
      }
      throw new Error(detail);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}

export function getApiBaseUrl(): string {
  return API_BASE;
}

export function fetchHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>("/api/v1/health");
}

export function fetchQuantumStatus(): Promise<QuantumStatusResponse> {
  return requestJson<QuantumStatusResponse>("/api/v1/quantum/status");
}

export function generatePasswordApi(
  payload: PasswordGenerateRequest
): Promise<PasswordGenerateResponse> {
  return requestJson<PasswordGenerateResponse>("/api/v1/password/generate", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function analyzePasswordApi(password: string): Promise<PasswordAnalyzeResponse> {
  return requestJson<PasswordAnalyzeResponse>("/api/v1/password/analyze", {
    method: "POST",
    body: JSON.stringify({ password }),
  });
}

export function simulateQuantumApi(
  payload: QuantumSimulateRequest
): Promise<QuantumSimulateResponse> {
  return requestJson<QuantumSimulateResponse>("/api/v1/quantum/simulate", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function sampleEntropyApi(
  source: "csprng" | "quantum_simulation" | "genuine_qrng",
  bitCount: number
): Promise<EntropySampleResponse> {
  return requestJson<EntropySampleResponse>("/api/v1/quantum/sample", {
    method: "POST",
    body: JSON.stringify({ source, bit_count: bitCount }),
  });
}
