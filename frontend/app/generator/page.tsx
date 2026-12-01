import { PasswordGenerator } from "@/components/generator/PasswordGenerator";
import { Badge } from "@/components/ui/Badge";

export default function GeneratorPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="space-y-2.5 max-w-2xl">
        <Badge variant="blue">Unbiased Password Engine</Badge>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-100">
          Password Generator
        </h1>
        <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
          Generate high-entropy passwords using unbiased rejection sampling, Fisher-Yates
          shuffling, and exact constrained entropy calculations—never stored, never logged.
        </p>
      </div>

      <PasswordGenerator />
    </div>
  );
}
