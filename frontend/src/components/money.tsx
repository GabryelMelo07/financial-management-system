import { cn, formatCurrencyBRL } from '@/lib/utils';

export type MoneyTone = 'income' | 'expense' | 'neutral' | 'auto';

const toneClass = {
  income: 'text-income',
  expense: 'text-expense',
  neutral: '',
};

/**
 * Única fonte de verdade para exibir valores (BRL ou %).
 * - tone="income"/"expense": cor fixa; com `signed`, prefixa + / −.
 * - tone="auto": cor pelo sinal do valor (lucro, margem, variação).
 * Sempre usa o valor absoluto + sinal próprio (− tipográfico), com tabular-nums.
 */
export default function Money({
  value,
  tone = 'neutral',
  signed = false,
  format = 'currency',
  className,
}: {
  value: number;
  tone?: MoneyTone;
  signed?: boolean;
  format?: 'currency' | 'percent';
  className?: string;
}) {
  // Zero não é receita nem despesa: sempre neutro.
  const resolved =
    value === 0 ? 'neutral' : tone === 'auto' ? (value > 0 ? 'income' : 'expense') : tone;

  let sign = '';
  if (tone === 'auto' ? value < 0 : signed && value !== 0 && resolved === 'expense') sign = '−';
  else if (signed && value !== 0 && resolved === 'income') sign = '+';

  const abs = Math.abs(value);
  const text =
    format === 'percent'
      ? `${abs.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`
      : formatCurrencyBRL(abs);

  return (
    <span className={cn('tabular-nums whitespace-nowrap', toneClass[resolved], className)}>
      {sign}
      {text}
    </span>
  );
}
