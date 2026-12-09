import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import type { Transaction } from '@/lib/types';
import {
  cn,
  formatDateShort,
  translateTransactionPaymentMethod,
  translateTransactionType,
} from '@/lib/utils';
import Money from '@/components/money';
import TransactionActions from '@/components/transaction-actions';

/** Linha de transação para listas (Painel e Transações no mobile). */
export default function TransactionItem({
  transaction,
  onEdit,
  onDelete,
  hideDate = false,
}: {
  transaction: Transaction;
  /** Em listas agrupadas por dia a data já está no cabeçalho do grupo. */
  hideDate?: boolean;
  /** Sem onEdit/onDelete a linha é só leitura (ex.: Relatórios). */
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  const isIncome = transaction.transaction_type === 'income';
  const Icon = isIncome ? ArrowUpRight : ArrowDownRight;
  const title = transaction.description || transaction.category.name;
  // Data primeiro: a linha trunca no mobile e a data não pode ser a parte cortada.
  const meta = [
    !hideDate && formatDateShort(transaction.transaction_date),
    transaction.category.name,
    translateTransactionPaymentMethod(transaction.payment_method),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="flex items-center gap-2 py-3 sm:gap-3">
      <span
        className={cn(
          'flex size-9 shrink-0 items-center justify-center rounded-full sm:size-10',
          isIncome ? 'bg-income-muted text-income' : 'bg-expense-muted text-expense'
        )}
      >
        <Icon className="size-5" aria-hidden />
        <span className="sr-only">{translateTransactionType(transaction.transaction_type)}</span>
      </span>

      <div className="min-w-0 flex-1">
        <p className="truncate font-medium" title={title}>
          {title}
        </p>
        <p className="truncate text-sm text-muted-foreground" title={meta}>
          {meta}
        </p>
      </div>

      <Money
        value={transaction.amount}
        tone={transaction.transaction_type}
        signed
        className="shrink-0 font-semibold"
      />
      {onEdit && onDelete && (
        <div className="-mr-2">
          <TransactionActions onEdit={onEdit} onDelete={onDelete} />
        </div>
      )}
    </div>
  );
}
