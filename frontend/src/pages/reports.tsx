import api from '@/lib/api';
import { cn, formatCurrencyBRL, monthNames } from '@/lib/utils';
import { useEffect, useMemo, useState } from 'react';
import type { ChartsData, TransactionsSummary } from '@/lib/types';
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  History,
  PieChart,
  Receipt,
  Target,
  TrendingDown,
  TrendingUp,
  Users,
  WalletCards,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useRefreshContext } from '@/context/PageRefreshContext';
import Money from '@/components/money';
import StatCard, { ChangeIndicator } from '@/components/stat-card';
import TransactionItem from '@/components/transaction-item';
import PageHeader from '@/components/page-header';
import EmptyState from '@/components/empty-state';
import { useMediaQuery } from '@/lib/use-media-query';
import { loadError } from '@/lib/toast';

const chartConfig = {
  receita: { label: 'Receita', color: 'var(--income)' },
  despesa: { label: 'Despesa', color: 'var(--expense)' },
} satisfies ChartConfig;

const compactBRL = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  notation: 'compact',
  maximumFractionDigits: 1,
});

const percent = (value: number) => `${value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;

const CHART_HEIGHT = 'h-[260px]';

type Series = { label: string; receita: number; despesa: number };

// Tooltip com valor em BRL (o padrão do shadcn usa toLocaleString cru e esconde zeros).
const moneyTooltip = (labelPrefix = '') => (
  <ChartTooltipContent
    labelFormatter={(label) => `${labelPrefix}${label}`}
    formatter={(value, name) => (
      <div className="flex w-full items-center gap-2">
        <span
          className="size-2.5 shrink-0 rounded-[2px]"
          style={{ background: `var(--color-${name})` }}
          aria-hidden
        />
        <span className="flex-1 text-muted-foreground">
          {chartConfig[name as keyof typeof chartConfig]?.label ?? name}
        </span>
        <span className="font-medium tabular-nums">{formatCurrencyBRL(Number(value))}</span>
      </div>
    )}
  />
);

function IncomeExpenseChart({ data, labelPrefix, summary }: { data: Series[]; labelPrefix?: string; summary: string }) {
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  return (
    <div role="img" aria-label={summary}>
      <ChartContainer config={chartConfig} className={cn(CHART_HEIGHT, 'aspect-auto w-full')}>
        <BarChart data={data} margin={{ top: 8, left: 0, right: 0 }} barGap={2}>
          <CartesianGrid vertical={false} strokeOpacity={0.5} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={8} />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={64}
            tickFormatter={(value: number) => compactBRL.format(value)}
          />
          <ChartTooltip cursor={{ fill: 'var(--muted)', opacity: 0.5 }} content={moneyTooltip(labelPrefix)} />
          <ChartLegend content={<ChartLegendContent />} />
          <Bar dataKey="receita" fill="var(--color-receita)" radius={[4, 4, 0, 0]} isAnimationActive={!reduceMotion} />
          <Bar dataKey="despesa" fill="var(--color-despesa)" radius={[4, 4, 0, 0]} isAnimationActive={!reduceMotion} />
        </BarChart>
      </ChartContainer>
    </div>
  );
}

type Ranked = { name: string; percent: number; value: number };

/** Barras horizontais ranqueadas — nome e valor escritos, cor só reforça o tipo. */
function CategoryRanking({ items, tone }: { items: Ranked[]; tone: 'income' | 'expense' }) {
  if (items.length === 0) {
    return (
      <EmptyState
        icon={PieChart}
        title={tone === 'income' ? 'Nenhuma receita no mês' : 'Nenhuma despesa no mês'}
      />
    );
  }
  const max = items[0].percent;
  return (
    <ul className="space-y-4">
      {items.map((item) => (
        <li key={item.name}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-medium" title={item.name}>
              {item.name}
            </span>
            <span className="shrink-0 tabular-nums">
              <Money value={item.value} className="font-medium" />
              <span className="ml-2 text-muted-foreground">{percent(item.percent)}</span>
            </span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-muted">
            <div
              className={cn('h-full rounded-full', tone === 'income' ? 'bg-income' : 'bg-expense')}
              style={{ width: `${(item.percent / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

const rank = (data: Record<string, number> | undefined, total: number): Ranked[] =>
  Object.entries(data ?? {})
    .filter(([, pct]) => pct > 0)
    .map(([name, pct]) => ({ name, percent: pct, value: (pct / 100) * total }))
    .sort((a, b) => b.percent - a.percent);

const ChartSkeleton = () => <Skeleton className={cn(CHART_HEIGHT, 'w-full')} />;

// Meses como 'YYYY-MM' (comparáveis como string).
const currentMonth = () => new Date().toLocaleDateString('sv-SE').slice(0, 7);

const shiftMonth = (ym: string, delta: number) => {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const monthTitle = (ym: string) => {
  const [y, m] = ym.split('-').map(Number);
  const text = new Date(y, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** ‹ mês › — setas para meses vizinhos e lista para pular direto. */
function MonthNavigator({
  value,
  min,
  max,
  onChange,
}: {
  value: string;
  min: string;
  max: string;
  onChange: (month: string) => void;
}) {
  const options = useMemo(() => {
    const list: string[] = [];
    for (let m = max; m >= min; m = shiftMonth(m, -1)) list.push(m);
    return list;
  }, [min, max]);

  return (
    <div className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-2 sm:w-auto">
      <Button
        variant="outline"
        size="icon"
        className="size-11 bg-card md:size-10"
        aria-label="Mês anterior"
        disabled={value <= min}
        onClick={() => onChange(shiftMonth(value, -1))}
      >
        <ChevronLeft aria-hidden />
      </Button>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label="Mês do relatório" className="w-full bg-card font-medium sm:w-52">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="max-h-72">
          {options.map((m) => (
            <SelectItem key={m} value={m}>
              {monthTitle(m)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button
        variant="outline"
        size="icon"
        className="size-11 bg-card md:size-10"
        aria-label="Próximo mês"
        disabled={value >= max}
        onClick={() => onChange(shiftMonth(value, 1))}
      >
        <ChevronRight aria-hidden />
      </Button>
    </div>
  );
}

export default function Reports() {
  const [summary, setSummary] = useState<TransactionsSummary | null>(null);
  const [chartsData, setChartsData] = useState<ChartsData | null>(null);
  const [categoryTab, setCategoryTab] = useState<'income' | 'expense'>('income');
  const [month, setMonth] = useState(currentMonth);
  const [range, setRange] = useState<{ first: string | null; last: string | null } | null>(null);
  const { refreshKey, triggerRefresh } = useRefreshContext();

  // Limites da navegação: do primeiro mês com dados até o último (ou o atual, se for depois).
  useEffect(() => {
    api
      .get<{ first: string | null; last: string | null }>('/api/transactions/months')
      .then((r) => setRange(r.data))
      .catch((error) => loadError('os meses disponíveis', error));
  }, [refreshKey]);

  const today = currentMonth();
  const minMonth = range?.first && range.first < today ? range.first : today;
  const maxMonth = range?.last && range.last > today ? range.last : today;

  // Trocar de mês limpa os dados (skeleton) para não mostrar o mês anterior com o rótulo novo.
  const changeMonth = (next: string) => {
    setMonth(next);
    setSummary(null);
    setChartsData(null);
  };

  useEffect(() => {
    let ignore = false;
    api
      .get<TransactionsSummary>('/api/transactions/summary', { params: { type: 'monthly', month } })
      .then((r) => !ignore && setSummary(r.data))
      .catch((error) => !ignore && loadError('o resumo do mês', error, triggerRefresh));
    api
      .get<ChartsData>('/api/transactions/charts', { params: { month } })
      .then((r) => !ignore && setChartsData(r.data))
      .catch((error) => !ignore && loadError('os gráficos', error, triggerRefresh));
    return () => {
      ignore = true;
    };
  }, [month, refreshKey, triggerRefresh]);

  const income = summary?.total_income ?? 0;
  const expense = Math.abs(summary?.total_expense ?? 0);
  const diff = summary?.differences;

  const monthLabel = monthTitle(month);
  const year = month.slice(0, 4);

  const daily = useMemo<Series[]>(
    () =>
      Object.keys(chartsData?.monthlyChart ?? {})
        .sort((a, b) => Number(a) - Number(b))
        .map((day) => ({
          label: day,
          receita: chartsData!.monthlyChart[day].incomes,
          despesa: chartsData!.monthlyChart[day].expenses,
        })),
    [chartsData]
  );

  const annual = useMemo<Series[]>(
    () =>
      Object.entries(chartsData?.annualChart ?? {}).map(([month, v]) => ({
        label: monthNames[month] ?? month,
        receita: v.incomes,
        despesa: v.expenses,
      })),
    [chartsData]
  );

  const incomeRank = useMemo(() => rank(chartsData?.incomesPieChart, income), [chartsData, income]);
  const expenseRank = useMemo(() => rank(chartsData?.expensesPieChart, expense), [chartsData, expense]);

  const annualIncome = annual.reduce((s, m) => s + m.receita, 0);
  const annualExpense = annual.reduce((s, m) => s + m.despesa, 0);
  const hasDaily = daily.some((d) => d.receita || d.despesa);
  const hasAnnual = annualIncome > 0 || annualExpense > 0;

  // Projeção só no mês corrente e antes do último dia.
  // ponytail: linear (receita até hoje ÷ dias corridos × dias do mês); só receita — despesas vêm em boletos
  // concentrados e extrapolá-las distorce. Trocar por média de semanas anteriores se ficar impreciso.
  const projection = (() => {
    if (!summary || month !== today) return null;
    const now = new Date();
    const elapsed = now.getDate();
    const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    if (elapsed >= days) return null;
    return { income: (income / elapsed) * days, elapsed, days };
  })();

  const monthName = (ym: string) =>
    new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)) - 1, 1).toLocaleDateString('pt-BR', { month: 'long' });
  const prevMonthName = monthName(shiftMonth(month, -1));

  // Mês em andamento: o backend compara só os mesmos dias (1..hoje); o rótulo diz isso.
  const untilDay = summary?.comparison_until_day ?? null;
  const days = untilDay === 1 ? '1º' : `1–${untilDay}`;
  const shortMonth = (ym: string) =>
    new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)) - 1, 1)
      .toLocaleDateString('pt-BR', { month: 'short' })
      .replace('.', '');
  const changeLabel = untilDay ? `vs. ${days} ${shortMonth(shiftMonth(month, -1))}` : undefined;
  const prevIncome = summary?.previous_month?.total_income ?? 0;

  const lastYear = summary?.last_year;
  const lastYearLabel = monthTitle(shiftMonth(month, -12));
  const yoyRows = lastYear
    ? [
        { label: 'Receita', before: lastYear.total_income, now: income, tone: 'income' as const, change: lastYear.differences.income_percent_change, lowerIsBetter: false },
        { label: 'Despesa', before: Math.abs(lastYear.total_expense), now: expense, tone: 'expense' as const, change: lastYear.differences.expense_percent_change, lowerIsBetter: true },
        { label: 'Lucro', before: lastYear.net_profit, now: summary!.net_profit, tone: 'auto' as const, change: lastYear.differences.net_profit_percent_change, lowerIsBetter: false },
      ]
    : [];
  const hasLastYear = yoyRows.some((r) => r.before !== 0);

  const categoryCard = (tone: 'income' | 'expense', className?: string) => (
    <Card className={className}>
      <CardHeader>
        <CardTitle>{tone === 'income' ? 'Receitas por categoria' : 'Despesas por categoria'}</CardTitle>
        <CardDescription>Participação de cada categoria no mês</CardDescription>
      </CardHeader>
      <CardContent>
        {chartsData ? (
          <CategoryRanking items={tone === 'income' ? incomeRank : expenseRank} tone={tone} />
        ) : (
          <div className="space-y-4">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-9 w-full" />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Relatórios"
        description="Desempenho do mês e do ano"
        actions={<MonthNavigator value={month} min={minMonth} max={maxMonth} onChange={changeMonth} />}
      />

      {/* KPIs do mês — mesmo padrão do Painel */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 lg:gap-6">
        <StatCard
          emphasis
          className="col-span-2 lg:col-span-1"
          label="Lucro do mês"
          icon={DollarSign}
          value={summary ? <Money value={summary.net_profit} tone="auto" /> : <Skeleton className="h-9 w-40" />}
          change={diff?.net_profit_percent_change}
          changeLabel={changeLabel}
          footer={
            <p className="text-sm text-muted-foreground">
              Margem de lucro{' '}
              {summary ? (
                <Money value={summary.profit_margin_percent} tone="auto" format="percent" className="font-semibold" />
              ) : (
                '—'
              )}
            </p>
          }
        />
        <StatCard
          label="Receita"
          icon={TrendingUp}
          tone="income"
          value={summary ? <Money value={income} tone="income" /> : <Skeleton className="h-7 w-24" />}
          change={diff?.income_percent_change}
          changeLabel={changeLabel}
        />
        <StatCard
          label="Despesa"
          icon={TrendingDown}
          tone="expense"
          value={summary ? <Money value={expense} tone="expense" /> : <Skeleton className="h-7 w-24" />}
          change={diff?.expense_percent_change}
          changeLabel={changeLabel}
          lowerIsBetter
        />
      </div>

      {/* Operação: volume x valor por atendimento (+ projeção no mês corrente) */}
      <div className={cn('grid grid-cols-2 gap-3 sm:gap-4 lg:gap-6', projection ? 'lg:grid-cols-4' : 'lg:grid-cols-2')}>
        <StatCard
          label="Atendimentos"
          icon={Users}
          value={summary ? (summary.income_count ?? 0).toLocaleString('pt-BR') : <Skeleton className="h-7 w-16" />}
          change={diff?.income_count_percent_change}
          changeLabel={changeLabel}
          footer={<p className="text-xs text-muted-foreground">Lançamentos de receita</p>}
        />
        <StatCard
          label="Ticket médio"
          icon={Receipt}
          value={summary ? <Money value={summary.average_ticket ?? 0} /> : <Skeleton className="h-7 w-24" />}
          change={diff?.average_ticket_percent_change}
          changeLabel={changeLabel}
          footer={<p className="text-xs text-muted-foreground">Receita ÷ atendimentos</p>}
        />
        {projection && (
          <StatCard
            className="col-span-2"
            label="Receita projetada no mês"
            icon={Target}
            tone="income"
            value={<Money value={projection.income} tone="income" />}
            footer={
              <div className="space-y-1 text-sm text-muted-foreground">
                <p>
                  No ritmo atual ({projection.elapsed} de {projection.days} dias).
                </p>
                <p className="text-foreground">
                  {income >= prevIncome ? (
                    <>
                      Já superou {prevMonthName} em <Money value={income - prevIncome} tone="income" className="font-semibold" />.
                    </>
                  ) : (
                    <>
                      Faltam <Money value={prevIncome - income} className="font-semibold" /> para igualar {prevMonthName}.
                    </>
                  )}
                </p>
              </div>
            }
          />
        )}
      </div>

      {/* Sazonalidade e maiores gastos */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Comparado a {lastYearLabel.toLowerCase()}</CardTitle>
            <CardDescription>
              {untilDay ? `Mesmo período (dias ${days}) do ano anterior` : 'Mesmo mês do ano anterior'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!summary ? (
              <div className="space-y-4">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-10 w-full" />
                ))}
              </div>
            ) : hasLastYear ? (
              <ul className="divide-y">
                {yoyRows.map((row) => (
                  <li key={row.label} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="font-medium">{row.label}</p>
                      <p className="text-sm text-muted-foreground">
                        Antes: <Money value={row.before} />
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Money value={row.now} tone={row.tone} className="font-semibold" />
                      <ChangeIndicator change={row.change} lowerIsBetter={row.lowerIsBetter} />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={History} title={`Sem lançamentos em ${lastYearLabel.toLowerCase()}`} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Maiores despesas do mês</CardTitle>
            <CardDescription>Os 5 lançamentos de maior valor</CardDescription>
          </CardHeader>
          <CardContent>
            {!summary ? (
              <div className="space-y-4">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-10 w-full" />
                ))}
              </div>
            ) : summary.top_expenses?.length ? (
              <div className="-my-3 divide-y">
                {summary.top_expenses.map((t) => (
                  <TransactionItem key={t.id} transaction={t} />
                ))}
              </div>
            ) : (
              <EmptyState icon={WalletCards} title="Nenhuma despesa no mês" />
            )}
          </CardContent>
        </Card>
      </div>
      {/* Receitas × despesas por dia */}
      <Card>
        <CardHeader>
          <CardTitle>Receitas e despesas por dia</CardTitle>
          <CardDescription>Dia a dia de {monthLabel.toLowerCase()}</CardDescription>
        </CardHeader>
        <CardContent>
          {!chartsData ? (
            <ChartSkeleton />
          ) : hasDaily ? (
            <IncomeExpenseChart
              data={daily}
              labelPrefix="Dia "
              summary={`Receitas e despesas por dia em ${monthLabel}: receita total ${formatCurrencyBRL(income)}, despesa total ${formatCurrencyBRL(expense)}.`}
            />
          ) : (
            <EmptyState icon={BarChart3} title="Nenhuma movimentação no mês" />
          )}
        </CardContent>
      </Card>

      {/* Categorias: abas no mobile, lado a lado no lg */}
      <div className="lg:hidden">
        <div role="tablist" aria-label="Categorias" className="mb-3 grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
          {(['income', 'expense'] as const).map((tone) => (
            <button
              key={tone}
              type="button"
              role="tab"
              aria-selected={categoryTab === tone}
              onClick={() => setCategoryTab(tone)}
              className={cn(
                'h-11 cursor-pointer rounded-md text-sm font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                categoryTab === tone ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {tone === 'income' ? 'Receitas' : 'Despesas'}
            </button>
          ))}
        </div>
        <div role="tabpanel">{categoryCard(categoryTab)}</div>
      </div>
      <div className="hidden gap-6 lg:grid lg:grid-cols-2">
        {categoryCard('income')}
        {categoryCard('expense')}
      </div>

      {/* Ano */}
      <Card>
        <CardHeader>
          <CardTitle>Receitas e despesas em {year}</CardTitle>
          <CardDescription>Totais por mês</CardDescription>
        </CardHeader>
        <CardContent>
          {!chartsData ? (
            <ChartSkeleton />
          ) : hasAnnual ? (
            <IncomeExpenseChart
              data={annual}
              summary={`Receitas e despesas por mês em ${year}: receita total ${formatCurrencyBRL(annualIncome)}, despesa total ${formatCurrencyBRL(annualExpense)}.`}
            />
          ) : (
            <EmptyState icon={BarChart3} title="Nenhuma movimentação no ano" />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
