import api from '@/lib/api';
import { useEffect, useState, useCallback, type ReactNode } from 'react';
import type { Transaction, TransactionsSummary, TransactionType } from '@/lib/types';
import AddOrEditTransactionModal from '@/components/add-or-edit-transaction-modal';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import DeleteConfirmationModal from '@/components/confirm-delete-transaction-modal';

import {
  ArrowDownRight,
  ArrowUpRight,
  DollarSign,
  Plus,
  Receipt,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import Money from '@/components/money';
import StatCard from '@/components/stat-card';
import PageHeader from '@/components/page-header';
import EmptyState from '@/components/empty-state';
import TransactionItem from '@/components/transaction-item';

import { actualDate } from '@/lib/utils';
import { useRefreshContext } from '@/context/PageRefreshContext';
import { loadError } from '@/lib/toast';

export default function Dashboard() {
  const [recentTransactions, setRecentTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState<TransactionsSummary>({
    type: '',
    start_date: '',
    end_date: '',
    total_income: 0,
    total_expense: 0,
    net_profit: 0,
    profit_margin: 0,
    profit_margin_percent: 0,
  });
  // Só o primeiro carregamento mostra skeleton; atualizações (refreshKey) trocam os valores no lugar.
  const [loading, setLoading] = useState(true);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [newTransactionType, setNewTransactionType] = useState<TransactionType | null>(null);
  const { refreshKey, triggerRefresh } = useRefreshContext();

  const fetchTransactions = useCallback(async () => {
    try {
      const response = await api.get('/api/transactions/recent');
      setRecentTransactions(response.data);
    } catch (error) {
      loadError('as transações recentes', error, triggerRefresh);
    }
  }, [triggerRefresh]);

  const fetchSummary = useCallback(async () => {
    try {
      const response = await api.get('/api/transactions/summary', {
        params: {
          type: 'daily',
        },
      });

      setSummary(response.data);
    } catch (error) {
      loadError('o resumo do dia', error, triggerRefresh);
    }
  }, [triggerRefresh]);

  useEffect(() => {
    Promise.all([fetchTransactions(), fetchSummary()]).finally(() => setLoading(false));
  }, [fetchTransactions, fetchSummary, refreshKey]);

  const handleEditClick = (transaction: Transaction) => {
    setSelectedTransaction(transaction);
    setIsEditModalOpen(true);
  };

  const handleDeleteClick = (transactionId: number) => {
    setSelectedTransaction(recentTransactions.find((t) => t.id === transactionId) || null);
    setIsDeleteModalOpen(true);
  };

  const valueOrSkeleton = (node: ReactNode, size = 'h-8 w-28') =>
    loading ? <Skeleton className={size} /> : node;

  const profit = summary.net_profit;

  return (
    <div className="space-y-6">
      <PageHeader title="Painel" description={actualDate()} />

      {/* Mobile: hero + 2 colunas | Desktop: hero 2×2 + receita/despesa + ações rápidas */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:gap-6">
        <StatCard
          emphasis
          className="col-span-2 lg:row-span-2 lg:justify-center"
          label="Lucro de hoje"
          icon={DollarSign}
          tone={profit < 0 ? 'expense' : profit > 0 ? 'income' : 'neutral'}
          value={valueOrSkeleton(<Money value={profit} tone="auto" />, 'h-10 w-44')}
          footer={
            <p className="text-sm text-muted-foreground">
              Margem de lucro{' '}
              {loading ? (
                '—'
              ) : (
                <Money
                  value={summary.profit_margin_percent}
                  tone="auto"
                  format="percent"
                  className="font-semibold"
                />
              )}
            </p>
          }
        />
        <StatCard
          label="Receita"
          icon={TrendingUp}
          tone="income"
          value={valueOrSkeleton(<Money value={summary.total_income} tone="income" />)}
        />
        <StatCard
          label="Despesa"
          icon={TrendingDown}
          tone="expense"
          value={valueOrSkeleton(<Money value={summary.total_expense} tone="expense" signed />)}
        />

        {/* Ações rápidas só no desktop; no mobile o FAB cumpre esse papel */}
        <Card className="col-span-2 hidden gap-3 p-5 lg:flex">
          <p className="text-sm font-medium text-muted-foreground">Ações rápidas</p>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" size="lg" onClick={() => setNewTransactionType('income')}>
              <ArrowUpRight className="text-income" aria-hidden />
              Lançar receita
            </Button>
            <Button variant="outline" size="lg" onClick={() => setNewTransactionType('expense')}>
              <ArrowDownRight className="text-expense" aria-hidden />
              Lançar despesa
            </Button>
          </div>
        </Card>
      </div>

      <Card className="gap-2">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Transações recentes</CardTitle>
          <a
            href="#/transacoes"
            className="-my-3 inline-flex h-11 items-center rounded-md px-3 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            Ver todas
          </a>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="divide-y" aria-busy="true" aria-label="Carregando transações">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center gap-3 py-3">
                  <Skeleton className="size-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-3 w-2/3" />
                  </div>
                  <Skeleton className="h-5 w-20" />
                </div>
              ))}
            </div>
          ) : recentTransactions.length > 0 ? (
            <div className="divide-y">
              {recentTransactions.map((transaction) => (
                <TransactionItem
                  key={transaction.id}
                  transaction={transaction}
                  onEdit={() => handleEditClick(transaction)}
                  onDelete={() => handleDeleteClick(transaction.id)}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Receipt}
              title="Nenhuma transação ainda"
              description="As últimas transações lançadas aparecem aqui."
              action={
                <Button onClick={() => setNewTransactionType('income')}>
                  <Plus aria-hidden />
                  Lançar primeira transação
                </Button>
              }
            />
          )}
        </CardContent>
      </Card>

      {/* Nova transação com tipo pré-selecionado (montado sob demanda para aplicar defaultType) */}
      {newTransactionType && (
        <AddOrEditTransactionModal
          open
          onOpenChange={(open) => !open && setNewTransactionType(null)}
          transaction={null}
          defaultType={newTransactionType}
        />
      )}

      {/* Edit Transaction Modal */}
      {isEditModalOpen && (
        <AddOrEditTransactionModal
          open={isEditModalOpen}
          onOpenChange={setIsEditModalOpen}
          transaction={selectedTransaction}
        />
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <DeleteConfirmationModal
          open={isDeleteModalOpen}
          onOpenChange={setIsDeleteModalOpen}
          transaction={selectedTransaction}
        />
      )}
    </div>
  );
}
