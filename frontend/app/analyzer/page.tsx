import { PasswordAnalyzer } from "@/components/analyzer/PasswordAnalyzer";
import { Badge } from "@/components/ui/Badge";

export default function AnalyzerPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="space-y-2.5 max-w-2xl">
        <Badge variant="emerald">Privacy-First Local Analysis</Badge>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-100">
          Password Security Analyzer
        </h1>
        <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
          Evaluate strength, estimated vs. effective entropy, sequential runs, keyboard walks,
          repetitions, and dictionary weaknesses locally in your browser without sending your
          password over the network.
        </p>
      </div>

      <PasswordAnalyzer />
    </div>
  );
}
