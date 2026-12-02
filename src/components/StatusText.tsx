import { CheckCircle2, Clock, Lock } from 'lucide-react';
import type { ElectionStatusCode } from '../lib/election-logic';

export function ElectionStatusInline({
  statusCode,
  statusLabel,
}: {
  statusCode: ElectionStatusCode;
  statusLabel: string;
}) {
  if (statusCode === 'SEDANG_BERLANGSUNG') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{statusLabel}</span>
      </span>
    );
  }
  if (statusCode === 'BELUM_DIBUKA') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700">
        <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{statusLabel}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600">
      <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{statusLabel}</span>
    </span>
  );
}
