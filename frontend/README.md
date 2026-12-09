# Frontend — Renato Borracharia FMS

SPA de controle financeiro (lançamentos, painel do dia, relatórios). Em produção o Flask serve o build de `frontend/dist`.

## Stack

React 19 · TypeScript · Vite 7 · Tailwind CSS v4 · shadcn/ui (Radix) · lucide-react · Recharts · sonner (toasts) · axios.

## Rodando

```bash
npm install
npm run dev      # http://localhost:5173 — precisa do backend em VITE_API_URL
npm run build    # tsc + build em dist/ (commitar dist: o Flask serve esse diretório)
npm run lint
```

## Estrutura

- `src/pages/` — `dashboard` (Painel), `transactions`, `reports`.
- `src/components/` — shell (`app-shell`, `app-content`), modais, peças compartilhadas (`stat-card`, `money`, `transaction-item`, `page-header`, `empty-state`, `responsive-modal`, `brand-logo`).
- `src/components/ui/` — componentes shadcn (editáveis).
- `src/lib/` — `api`, `types`, `utils` (datas, moeda), `nav`, `toast`, `use-media-query`.
- Rotas por hash: `#/painel`, `#/transacoes`, `#/relatorios`.

## Convenções

- **Cores só por token** (`src/index.css`): `primary` (vermelho da marca), `income`/`expense` (+ `-muted`), `warning`, `chart-1..6`. Nada de hex cru ou `text-green-*`/`text-red-*` em componentes. `--brand` (#ED2224) é exclusivo do logo.
- **Tema claro/escuro/sistema** via `ThemeProvider` (classe `.dark` no `<html>`, chave `theme` no localStorage). Todo token tem par claro/escuro — testar os dois.
- **Valores**: sempre `<Money>` (sinal tipográfico `−`, `tabular-nums`, cor por tipo). **Datas** de transação em `dd/MM/yyyy` via `formatDateShort`.
- **Logo**: `<BrandLogo variant="mark|horizontal">` troca sozinho a versão escura (pneu cinza). Assets em `public/logo-*.svg`; favicons em `public/favicon/`.
- **Mobile primeiro**: alvos de toque ≥ 44px, modais viram bottom sheet (`ResponsiveModal`), barra inferior + FAB abaixo de `lg`.
- **Feedback**: sucesso/erro de carga por toast (`sonner`, `lib/toast.ts`); erros de formulário inline. `prefers-reduced-motion` zera animações (regra global no `index.css`).
