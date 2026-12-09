import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

type Tone = 'income' | 'expense' | 'neutral';

const chipClass: Record<Tone, string> = {
  income: 'bg-income-muted text-income',
  expense: 'bg-expense-muted text-expense',
  neutral: 'bg-muted text-foreground',
};

/**
 * Card de KPI. `change` = variação % vs. período anterior.
 * `lowerIsBetter` inverte a cor da variação (ex.: despesa caindo é bom).
 */
export default function StatCard({
  label,
  value,
  icon: Icon,
  tone = 'neutral',
  change,
  changeLabel = 'vs. mês anterior',
  lowerIsBetter = false,
  emphasis = false,
  footer,
  className,
}: {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  tone?: Tone;
  change?: number;
  changeLabel?: string;
  lowerIsBetter?: boolean;
  emphasis?: boolean;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn('gap-3 p-4 sm:p-5', emphasis && 'p-5 sm:p-6', className)}>
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 text-sm font-medium text-muted-foreground">{label}</p>
        <span
          className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg', chipClass[tone])}
          aria-hidden
        >
          <Icon className="size-5" />
        </span>
      </div>

      <div
        className={cn(
          'font-semibold tracking-tight tabular-nums',
          emphasis ? 'text-3xl md:text-4xl' : 'text-xl sm:text-2xl'
        )}
      >
        {value}
      </div>

      {change !== undefined && (
        <ChangeIndicator change={change} label={changeLabel} lowerIsBetter={lowerIsBetter} />
      )}

      {footer}
    </Card>
  );
}

/** Variação % com seta + cor (cor não é o único sinal: seta e sinal também). */
export function ChangeIndicator({
  change,
  label,
  lowerIsBetter = false,
  className,
}: {
  change: number;
  label?: string;
  lowerIsBetter?: boolean;
  className?: string;
}) {
  const good = lowerIsBetter ? change <= 0 : change >= 0;
  const Icon = change < 0 ? TrendingDown : TrendingUp;
  return (
    <p className={cn('flex items-center gap-1 text-xs font-medium', good ? 'text-income' : 'text-expense', className)}>
      <Icon className="size-3.5 shrink-0" aria-hidden />
      <span className="tabular-nums">
        {change > 0 ? '+' : change < 0 ? '−' : ''}
        {Math.abs(change).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%
      </span>
      {label && <span className="font-normal text-muted-foreground">{label}</span>}
    </p>
  );
}