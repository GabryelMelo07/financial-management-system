import { BarChart3, CreditCard, Home, type LucideIcon } from 'lucide-react';
import type { Page } from '@/lib/types';

// Páginas navegáveis; `slug` é o que aparece na URL (#/painel).
export const navItems = [
  { id: 'dashboard', slug: 'painel', label: 'Painel', icon: Home },
  { id: 'transactions', slug: 'transacoes', label: 'Transações', icon: CreditCard },
  { id: 'reports', slug: 'relatorios', label: 'Relatórios', icon: BarChart3 },
] as const satisfies readonly { id: Page; slug: string; label: string; icon: LucideIcon }[];

export function pageFromHash(): Page {
  const slug = window.location.hash.replace(/^#\/?/, '');
  return navItems.find((i) => i.slug === slug)?.id ?? 'dashboard';
}
