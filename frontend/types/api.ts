export type GenerationMode = "csprng" | "quantum_inspired" | "genuine_qrng";
export type EntropySourceType = "csprng" | "quantum_simulation" | "genuine_qrng";

export interface PasswordGenerateRequest {
  length: number;
  include_uppercase: boolean;
  include_lowercase: boolean;
  include_numbers: boolean;
  include_special: boolean;
  exclude_ambiguous: boolean;
  mode: GenerationMode;
}

export interface CharacterDistribution {
  uppercase: number;
  lowercase: number;
  numbers: number;
  special: number;
}

export interface EntropyMetadata {
  requested_mode: GenerationMode;
  effective_source: string;
  source_type: EntropySourceType;
  is_genuine_quantum: boolean;
  is_csprng_conditioned: boolean;
  fallback_used: boolean;
  fallback_reason: string | null;
  provider_name: string;
  bits_consumed: number;
  bits_requested: number;
  rejection_count: number;
  sampling_method: string;
  quantum_circuit_qubits: number | null;
  quantum_backend: string | null;
  disclaimer: string;
}

export interface PasswordGenerateResponse {
  password: string;
  length: number;
  alphabet_size: number;
  entropy_bits: number;
  unconstrained_entropy_bits: number;
  constraint_penalty_bits: number;
  strength_score: number;
  strength_label: string;
  character_distribution: CharacterDistribution;
  ambiguous_chars_excluded: string;
  entropy_metadata: EntropyMetadata;
}

export interface PatternFinding {
  category: string;
  severity: "low" | "medium" | "high" | "critical";
  message: string;
  detail?: string | null;
}

export interface DiversityBreakdown {
  uppercase: number;
  lowercase: number;
  numbers: number;
  special: number;
  other: number;
  unique_chars: number;
  unique_ratio: number;
}

export interface PasswordAnalyzeResponse {
  length: number;
  strength_score: number;
  strength_label: string;
  estimated_entropy_bits: number;
  effective_entropy_bits: number;
  charset_size: number;
  diversity: DiversityBreakdown;
  findings: PatternFinding[];
  recommendations: string[];
  warnings: string[];
  analyzed_locally_preferred: boolean;
  disclaimer: string;
}

export interface ProviderHealth {
  provider_id: string;
  name: string;
  source_type: EntropySourceType;
  is_genuine_quantum: boolean;
  configured: boolean;
  available: boolean;
  status: "healthy" | "simulated" | "unconfigured" | "unavailable" | string;
  message: string;
  required_env_vars: string[];
  latency_ms: number | null;
}

export interface RandomnessDiagnostics {
  bit_count: number;
  ones_count: number;
  zeros_count: number;
  ones_ratio: number;
  bias_magnitude: number;
  shannon_entropy_per_bit: number;
  longest_run_of_same_bit: number;
  monobit_z_score: number;
  monobit_p_value: number;
  monobit_passed: boolean;
  runs_count: number;
  runs_z_score: number;
  runs_p_value: number;
  runs_passed: boolean;
  chi_squared_bytes: number | null;
  chi_squared_note: string | null;
  byte_histogram: number[];
  quality_verdict: "pass" | "warning" | "insufficient_sample" | string;
}

export interface QuantumStatusResponse {
  active_mode_default: string;
  qiskit_available: boolean;
  qiskit_version: string | null;
  qiskit_backend: string;
  genuine_qrng_configured: boolean;
  genuine_qrng_available: boolean;
  active_qrng_provider: string | null;
  fallback_behavior: string;
  providers: ProviderHealth[];
  latest_diagnostics: RandomnessDiagnostics | null;
  scientific_notice: string;
}

export interface QuantumSimulateRequest {
  qubits: number;
  bit_count: number;
  theta_radians?: number;
}

export interface QuantumSimulateResponse {
  source_type: EntropySourceType;
  is_genuine_quantum: boolean;
  backend_name: string;
  qubits: number;
  shots: number;
  theta_radians: number;
  theoretical_prob_zero: number;
  theoretical_prob_one: number;
  bit_sample_preview: string;
  state_counts: Record<string, number>;
  diagnostics: RandomnessDiagnostics;
  disclaimer: string;
}

export interface EntropySampleResponse {
  requested_source: string;
  effective_source: string;
  source_type: EntropySourceType;
  is_genuine_quantum: boolean;
  fallback_used: boolean;
  fallback_reason: string | null;
  provider_name: string;
  bit_count: number;
  hex_preview: string;
  diagnostics: RandomnessDiagnostics;
  disclaimer: string;
}

export interface HealthResponse {
  status: string;
  service: string;
  version: string;
  environment: string;
  qiskit_available: boolean;
  timestamp: string;
  privacy: string;
}
