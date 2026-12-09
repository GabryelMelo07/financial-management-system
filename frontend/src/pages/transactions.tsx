import api from '@/lib/api';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Receipt, Search, SearchX, SlidersHorizontal, X } from 'lucide-react';
import type { Category, Pagination, Transaction, TransactionType } from '@/lib/types';
import { Card } from '@/components/ui/card';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';

import {
  cn,
  formatDate,
  formatDateShort,
  formatDayLabel,
  translateTransactionPaymentMethod,
} from '@/lib/utils';
import Money from '@/components/money';
import PageHeader from '@/components/page-header';
import EmptyState from '@/components/empty-state';
import TransactionItem from '@/components/transaction-item';
import TransactionActions from '@/components/transaction-actions';
import AddOrEditTransactionModal from '@/components/add-or-edit-transaction-modal';
import DeleteConfirmationModal from '@/components/confirm-delete-transaction-modal';
import { useRefreshContext } from '@/context/PageRefreshContext';
import { loadError } from '@/lib/toast';

const PER_PAGE = 20;

type TypeFilter = '' | TransactionType;

const typeOptions: { value: TypeFilter; label: string }[] = [
  { value: '', label: 'Todos' },
  { value: 'income', label: 'Receitas' },
  { value: 'expense', label: 'Despesas' },
];

/** Segmented control Todos / Receitas / Despesas. */
function TypeToggle({
  value,
  onChange,
  className,
}: {
  value: TypeFilter;
  onChange: (value: TypeFilter) => void;
  className?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Tipo"
      className={cn('grid grid-cols-3 gap-1 rounded-lg bg-muted p-1', className)}
    >
      {typeOptions.map((option) => {
        const active = value === option.value;
        return (
          <button
            key={option.label}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'h-9 cursor-pointer rounded-md px-3 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
              active ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export default function Transactions() {
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState(''); // valor "debounced" que vai para a API
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [page, setPage] = useState(1);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    total_pages: 1,
    current_page: 1,
    per_page: PER_PAGE,
    total_items: 0,
  });
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const { refreshKey, triggerRefresh } = useRefreshContext();

  // Debounce da busca: 1 requisição depois de 300ms sem digitar.
  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [searchInput]);

  useEffect(() => {
    api
      .get('/api/categories')
      .then((response) => setCategories(response.data))
      .catch((error) => loadError('as categorias', error, triggerRefresh));
  }, [refreshKey, triggerRefresh]);

  useEffect(() => {
    let ignore = false; // descarta respostas de filtros antigos (corrida entre requisições)
    setLoading(true);
    api
      .get('/api/transactions', {
        params: {
          search: search || undefined,
          type: typeFilter || undefined,
          category_id: categoryFilter || undefined,
          page,
          per_page: PER_PAGE,
        },
      })
      .then((response) => {
        if (ignore) return;
        setTransactions(response.data.transactions);
        setPagination(response.data.pagination);
      })
      .catch((error) => !ignore && loadError('as transações', error, triggerRefresh))
      .finally(() => {
        if (ignore) return;
        setLoading(false);
        setHasLoaded(true);
      });
    return () => {
      ignore = true;
    };
  }, [search, typeFilter, categoryFilter, page, refreshKey, triggerRefresh]);

  const visibleCategories = useMemo(
    () => (typeFilter ? categories.filter((c) => c.type === typeFilter) : categories),
    [categories, typeFilter]
  );

  const changeType = (value: TypeFilter) => {
    setTypeFilter(value);
    // Categoria de outro tipo não combina com o novo filtro.
    if (value && categoryFilter && !categories.some((c) => String(c.id) === categoryFilter && c.type === value)) {
      setCategoryFilter('');
    }
    setPage(1);
  };

  const changeCategory = (value: string) => {
    setCategoryFilter(value === 'all' ? '' : value);
    setPage(1);
  };

  const activeFilterCount = (typeFilter ? 1 : 0) + (categoryFilter ? 1 : 0);
  const hasAnyFilter = activeFilterCount > 0 || search !== '';

  const clearFilters = () => {
    setSearchInput('');
    setSearch('');
    setTypeFilter('');
    setCategoryFilter('');
    setPage(1);
  };

  const goToPage = (next: number) => {
    setPage(next);
    window.scrollTo({ top: 0 });
  };

  const handleEditClick = (transaction: Transaction) => {
    setSelectedTransaction(transaction);
    setIsEditModalOpen(true);
  };

  const handleDeleteClick = (transaction: Transaction) => {
    setSelectedTransaction(transaction);
    setIsDeleteModalOpen(true);
  };

  // Lista mobile agrupada por dia (a API já ordena da mais recente para a mais antiga).
  const groups = useMemo(() => {
    const byDay = new Map<string, Transaction[]>();
    for (const t of transactions) {
      const day = t.transaction_date.slice(0, 10);
      byDay.set(day, [...(byDay.get(day) ?? []), t]);
    }
    return [...byDay.entries()];
  }, [transactions]);

  const categorySelect = (id: string, triggerClassName?: string) => (
    <Select value={categoryFilter || 'all'} onValueChange={changeCategory}>
      <SelectTrigger id={id} aria-label="Categoria" className={triggerClassName}>
        <SelectValue placeholder="Todas as categorias" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">Todas as categorias</SelectItem>
        {visibleCategories.map((category) => (
          <SelectItem key={category.id} value={String(category.id)}>
            {category.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  const resultLabel = `${pagination.total_items.toLocaleString('pt-BR')} ${
    pagination.total_items === 1 ? 'transação' : 'transações'
  }`;

  return (
    <div className="space-y-4 md:space-y-6">
      <PageHeader title="Transações" description="Todas as entradas e saídas do caixa" />

      {/* Barra de busca e filtros */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="flex gap-2 md:flex-1">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              type="search"
              aria-label="Buscar por descrição ou categoria"
              placeholder="Buscar transações"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              className="bg-card pl-9"
            />
          </div>

          {/* Mobile: filtros em bottom sheet */}
          <Button
            variant="outline"
            className="relative h-11 shrink-0 bg-card md:hidden"
            onClick={() => setIsFilterSheetOpen(true)}
            aria-label={
              activeFilterCount ? `Filtros (${activeFilterCount} ativos)` : 'Filtros'
            }
          >
            <SlidersHorizontal aria-hidden />
            Filtros
            {activeFilterCount > 0 && (
              <span className="flex size-5 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                {activeFilterCount}
              </span>
            )}
          </Button>
        </div>

        {/* Desktop: filtros em linha */}
        <div className="hidden items-center gap-2 md:flex">
          <TypeToggle value={typeFilter} onChange={changeType} className="bg-secondary" />
          {categorySelect('category-filter', 'w-52 bg-card')}
          {hasAnyFilter && (
            <Button variant="ghost" onClick={clearFilters}>
              <X aria-hidden />
              Limpar
            </Button>
          )}
        </div>
      </div>

      <Card className="gap-0 py-0">
        <div className="flex items-center justify-between border-b px-4 py-3 sm:px-6">
          <p className="text-sm font-medium" aria-live="polite">
            {hasLoaded ? resultLabel : 'Carregando…'}
          </p>
          {hasAnyFilter && (
            <Button variant="link" className="h-auto p-0 md:hidden" onClick={clearFilters}>
              Limpar filtros
            </Button>
          )}
        </div>

        <div className={cn('transition-opacity', loading && hasLoaded && 'opacity-60')} aria-busy={loading}>
          {!hasLoaded ? (
            <div className="divide-y px-4 sm:px-6">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="flex items-center gap-3 py-3">
                  <Skeleton className="size-9 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                  <Skeleton className="h-5 w-20" />
                </div>
              ))}
            </div>
          ) : transactions.length === 0 ? (
            hasAnyFilter ? (
              <EmptyState
                icon={SearchX}
                title="Nenhum resultado"
                description="Nenhuma transação corresponde à busca ou aos filtros."
                action={
                  <Button variant="outline" onClick={clearFilters}>
                    Limpar filtros
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={Receipt}
                title="Nenhuma transação ainda"
                description="Use o botão “Nova transação” para lançar a primeira."
              />
            )
          ) : (
            <>
              {/* Mobile: lista agrupada por dia */}
              <div className="md:hidden">
                {groups.map(([day, items]) => (
                  <section key={day} aria-label={formatDate(day)}>
                    <h2 className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-10 border-b bg-muted/80 px-4 py-1.5 font-sans text-xs font-semibold text-muted-foreground backdrop-blur">
                      {formatDayLabel(day)}
                    </h2>
                    <div className="divide-y px-4">
                      {items.map((transaction) => (
                        <TransactionItem
                          key={transaction.id}
                          transaction={transaction}
                          hideDate
                          onEdit={() => handleEditClick(transaction)}
                          onDelete={() => handleDeleteClick(transaction)}
                        />
                      ))}
                    </div>
                  </section>
                ))}
              </div>

              {/* Desktop: tabela */}
              <Table className="hidden md:table">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-6 text-xs text-muted-foreground">Data</TableHead>
                    <TableHead className="text-xs text-muted-foreground">Descrição</TableHead>
                    <TableHead className="text-xs text-muted-foreground">Categoria</TableHead>
                    <TableHead className="text-xs text-muted-foreground">Pagamento</TableHead>
                    <TableHead className="text-right text-xs text-muted-foreground">Valor</TableHead>
                    <TableHead className="w-24 pr-6">
                      <span className="sr-only">Ações</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((transaction) => (
                    <TableRow key={transaction.id}>
                      <TableCell className="pl-6 text-muted-foreground" title={formatDate(transaction.transaction_date)}>
                        {formatDateShort(transaction.transaction_date)}
                      </TableCell>
                      <TableCell className="max-w-64 truncate font-medium" title={transaction.description}>
                        {transaction.description || (
                          <span className="text-muted-foreground">Sem descrição</span>
                        )}
                      </TableCell>
                      <TableCell className="max-w-48 truncate" title={transaction.category.name}>
                        {transaction.category.name}
                      </TableCell>
                      <TableCell>{translateTransactionPaymentMethod(transaction.payment_method)}</TableCell>
                      <TableCell className="text-right">
                        <Money
                          value={transaction.amount}
                          tone={transaction.transaction_type}
                          signed
                          className="font-semibold"
                        />
                      </TableCell>
                      <TableCell className="pr-6">
                        <TransactionActions
                          inline
                          onEdit={() => handleEditClick(transaction)}
                          onDelete={() => handleDeleteClick(transaction)}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          )}
        </div>

        {/* Paginação */}
        {pagination.total_pages > 1 && (
          <nav
            aria-label="Paginação"
            className="flex flex-col gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6"
          >
            <p className="text-sm text-muted-foreground">
              Página {pagination.current_page} de {pagination.total_pages} · {resultLabel}
            </p>
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <Button
                variant="outline"
                size="lg"
                onClick={() => goToPage(page - 1)}
                disabled={page <= 1 || loading}
              >
                <ChevronLeft aria-hidden />
                Anterior
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => goToPage(page + 1)}
                disabled={page >= pagination.total_pages || loading}
              >
                Próxima
                <ChevronRight aria-hidden />
              </Button>
            </div>
          </nav>
        )}
      </Card>

      {/* Filtros no mobile: aplicam na hora; o botão só fecha e mostra a contagem */}
      <Sheet open={isFilterSheetOpen} onOpenChange={setIsFilterSheetOpen}>
        <SheetContent side="bottom" className="rounded-t-2xl pb-[env(safe-area-inset-bottom)]">
          <SheetHeader>
            <SheetTitle>Filtros</SheetTitle>
            <SheetDescription className="sr-only">Filtrar transações por tipo e categoria</SheetDescription>
          </SheetHeader>
          <div className="space-y-4 px-4">
            <div className="space-y-2">
              <p className="text-sm font-medium">Tipo</p>
              <TypeToggle value={typeFilter} onChange={changeType} className="[&>button]:h-10" />
            </div>
            <div className="space-y-2">
              <label htmlFor="category-filter-mobile" className="text-sm font-medium">
                Categoria
              </label>
              {categorySelect('category-filter-mobile', 'w-full')}
            </div>
          </div>
          <SheetFooter className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="lg" onClick={clearFilters} disabled={!hasAnyFilter}>
              Limpar
            </Button>
            <Button size="lg" onClick={() => setIsFilterSheetOpen(false)}>
              {loading ? 'Ver resultados' : `Ver ${resultLabel}`}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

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
