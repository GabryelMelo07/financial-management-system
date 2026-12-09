import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function translateTransactionType(type: string): string {
  switch (type) {
    case "income":
      return "Receita";
    case "expense":
      return "Despesa";
    default:
      return type;
  }
}

export function translateTransactionPaymentMethod(type: string): string {
  switch (type) {
    case "pix":
      return "Pix";
    case "card":
      return "Cartão";
    case "cash":
      return "Dinheiro";
    default:
      return type;
  }
}

// "YYYY-MM-DD" vira data LOCAL (new Date("2026-12-08") seria UTC e mostraria 07/12 no Brasil).
export function parseDate(date: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(date);
}

// Padrão do sistema: dd/MM/yyyy.
export function formatDateShort(date: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(parseDate(date));
}

// Cabeçalho de grupo por dia: "Hoje", "Ontem", "seg, 01/12" (ano se não for o corrente).
export function formatDayLabel(date: string): string {
  const d = parseDate(date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((today.getTime() - d.getTime()) / 86_400_000);
  if (diffDays === 0) return 'Hoje';
  if (diffDays === 1) return 'Ontem';
  const weekday = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' }).format(d).replace('.', '');
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)}, ${formatDateShort(date)}`;
}

export function formatDate(date: string): string {
  const data = parseDate(date);
  const formatado = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(data);

  return (
    formatado.charAt(0).toUpperCase() + formatado.slice(1)
  );
};

export function actualDate(): string {
  return formatDate(new Date().toString());
}

/**
 * Converte valor digitado em pt-BR para número: "12,50" → 12.5, "1.234,56" → 1234.56, "12.5" → 12.5.
 * Com vírgula, pontos são separador de milhar; sem vírgula, o ponto é decimal.
 */
export function parseAmount(input: string): number {
  const s = input.trim();
  const normalized = s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s;
  return Number(normalized);
}

/** Número → texto editável em pt-BR (30 → "30", 12.5 → "12,5"). */
export function amountToInput(value: number): string {
  return String(value).replace('.', ',');
}

export function formatCurrencyBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export const monthNames: Record<string, string> = {
  january: 'Jan',
  february: 'Fev',
  march: 'Mar',
  april: 'Abr',
  may: 'Mai',
  june: 'Jun',
  july: 'Jul',
  august: 'Ago',
  september: 'Set',
  october: 'Out',
  november: 'Nov',
  december: 'Dez',
};
