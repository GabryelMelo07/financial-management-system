import api from '@/lib/api';
import { useState } from 'react';
import { toast } from 'sonner';
import { Loader2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ResponsiveModal from '@/components/responsive-modal';
import Money from '@/components/money';
import type { Transaction } from '@/lib/types';
import { formatDateShort } from '@/lib/utils';
import { useRefreshContext } from '@/context/PageRefreshContext';

interface DeleteConfirmationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transaction: Transaction | null;
}

export default function DeleteConfirmationModal({
  open,
  onOpenChange,
  transaction,
}: DeleteConfirmationModalProps) {
  const { triggerRefresh } = useRefreshContext();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const changeOpen = (next: boolean) => {
    if (!deleting) onOpenChange(next);
  };

  const handleDelete = async () => {
    if (!transaction) return;
    setDeleting(true);
    setError('');
    try {
      await api.delete(`/api/transactions/${transaction.id}`);
      setDeleting(false);
      onOpenChange(false);
      toast.success('Transação excluída');
      triggerRefresh();
    } catch (err) {
      console.error('Erro ao excluir transação:', err);
      setError('Não foi possível excluir. Tente novamente.');
      setDeleting(false);
    }
  };

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={changeOpen}
      title="Excluir transação?"
      description="Esta ação não pode ser desfeita."
      footer={
        <>
          <Button variant="outline" size="lg" onClick={() => changeOpen(false)} disabled={deleting}>
            Cancelar
          </Button>
          <Button variant="destructive" size="lg" onClick={handleDelete} disabled={deleting}>
            {deleting ? <Loader2 className="animate-spin" aria-hidden /> : <Trash2 aria-hidden />}
            {deleting ? 'Excluindo…' : 'Excluir'}
          </Button>
        </>
      }
    >
      {transaction && (
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3 rounded-lg border bg-muted/40 p-3">
            <div className="min-w-0">
              <p className="truncate font-medium">{transaction.description || transaction.category.name}</p>
              <p className="text-sm text-muted-foreground tabular-nums">
                {formatDateShort(transaction.transaction_date)} · {transaction.category.name}
              </p>
            </div>
            <Money
              value={transaction.amount}
              tone={transaction.transaction_type}
              signed
              className="font-semibold"
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
      )}
    </ResponsiveModal>
  );
}
