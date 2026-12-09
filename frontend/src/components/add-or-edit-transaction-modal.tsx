import api from '@/lib/api';
import { isAxiosError } from 'axios';
import { toast } from 'sonner';
import { loadError } from '@/lib/toast';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  CreditCard,
  Loader2,
  type LucideIcon,
} from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import ResponsiveModal from '@/components/responsive-modal';
import type { Category, PaymentMethod, Transaction, TransactionType } from '@/lib/types';
import { amountToInput, cn, parseAmount } from '@/lib/utils';
import { useRefreshContext } from '@/context/PageRefreshContext';

interface AddOrEditTransactionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transaction: Transaction | null;
  /** Tipo pré-selecionado ao criar (ações rápidas do Painel). */
  defaultType?: TransactionType;
}

const typeOptions: { value: TransactionType; label: string; icon: LucideIcon; active: string }[] = [
  { value: 'income', label: 'Receita', icon: ArrowUpRight, active: 'border-income bg-income-muted text-income' },
  { value: 'expense', label: 'Despesa', icon: ArrowDownRight, active: 'border-expense bg-expense-muted text-expense' },
];

// Símbolo oficial do Pix (recorte do logo em public/pix-icon.svg); decorativo, o texto "Pix" identifica.
const PixIcon = ({ className }: { className?: string }) => (
  <img src="/pix-icon.svg" alt="" aria-hidden className={className} />
);

const paymentOptions: { value: PaymentMethod; label: string; icon: LucideIcon | typeof PixIcon }[] = [
  { value: 'pix', label: 'Pix', icon: PixIcon },
  { value: 'card', label: 'Cartão', icon: CreditCard },
  { value: 'cash', label: 'Dinheiro', icon: Banknote },
];

// YYYY-MM-DD no fuso local (toISOString é UTC e erra o dia à noite).
const localISODate = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toLocaleDateString('sv-SE');
};

type Errors = { amount?: string; category?: string; date?: string };

const optionClass = (active: boolean) =>
  cn(
    'flex h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border text-sm font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
    active ? 'border-foreground/30 bg-secondary text-foreground' : 'bg-card text-muted-foreground hover:text-foreground'
  );

export default function AddOrEditTransactionModal({
  open,
  onOpenChange,
  transaction,
  defaultType = 'income',
}: AddOrEditTransactionModalProps) {
  const isEdit = transaction !== null;
  // Chamadores montam o modal ao abrir; o global (shell) fica montado e é limpo ao fechar.
  const [type, setType] = useState<TransactionType>(transaction?.transaction_type ?? defaultType);
  const [amount, setAmount] = useState(transaction ? amountToInput(transaction.amount) : '');
  const [category, setCategory] = useState(transaction ? String(transaction.category.id) : '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(transaction?.payment_method ?? 'pix');
  const [date, setDate] = useState(transaction?.transaction_date.slice(0, 10) ?? localISODate());
  const [description, setDescription] = useState(transaction?.description ?? '');
  const [categories, setCategories] = useState<Category[]>([]);
  const [errors, setErrors] = useState<Errors>({});
  const [apiError, setApiError] = useState('');
  const [saving, setSaving] = useState(false);
  const amountRef = useRef<HTMLInputElement>(null);
  const categoryRef = useRef<HTMLButtonElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const { triggerRefresh } = useRefreshContext();

  useEffect(() => {
    if (!open) return;
    api
      .get('/api/categories')
      .then((response) => setCategories(response.data))
      .catch((error) => loadError('as categorias', error));
  }, [open]);

  const reset = () => {
    setType(defaultType);
    setAmount('');
    setCategory('');
    setPaymentMethod('pix');
    setDate(localISODate());
    setDescription('');
    setErrors({});
    setApiError('');
  };

  const changeOpen = (next: boolean) => {
    if (saving) return; // não fecha no meio do envio
    onOpenChange(next);
    if (!next && !isEdit) reset();
  };

  const changeType = (next: TransactionType) => {
    setType(next);
    // Categoria de receita não serve para despesa e vice-versa.
    if (!categories.some((c) => String(c.id) === category && c.type === next)) setCategory('');
  };

  const visibleCategories = categories.filter((c) => c.type === type);
  const today = localISODate();
  const yesterday = localISODate(-1);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const value = parseAmount(amount);
    const nextErrors: Errors = {};
    if (!Number.isFinite(value) || value <= 0) nextErrors.amount = 'Informe um valor maior que zero.';
    if (!category) nextErrors.category = 'Escolha uma categoria.';
    if (!date) nextErrors.date = 'Informe a data.';
    setErrors(nextErrors);
    if (nextErrors.amount) return amountRef.current?.focus();
    if (nextErrors.category) return categoryRef.current?.focus();
    if (nextErrors.date) return dateRef.current?.focus();

    const payload = {
      amount: value,
      transaction_type: type.toUpperCase() as 'INCOME' | 'EXPENSE',
      payment_method: paymentMethod,
      description: description.trim(),
      transaction_date: date,
      category_id: Number(category),
    };

    setSaving(true);
    setApiError('');
    try {
      if (isEdit) await api.put(`/api/transactions/${transaction.id}`, payload);
      else await api.post('/api/transactions', payload);
      setSaving(false);
      onOpenChange(false);
      if (!isEdit) reset();
      toast.success(isEdit ? 'Transação atualizada' : 'Transação lançada');
      triggerRefresh();
    } catch (error) {
      console.error('Erro ao salvar transação:', error);
      const message = isAxiosError(error) ? error.response?.data?.message : undefined;
      setApiError(message || 'Não foi possível salvar. Verifique a conexão e tente novamente.');
      setSaving(false);
    }
  };

  const fieldError = (id: string, message?: string) =>
    message && (
      <p id={id} role="alert" className="text-sm text-destructive">
        {message}
      </p>
    );

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={changeOpen}
      title={isEdit ? 'Editar transação' : 'Nova transação'}
      description={isEdit ? 'Altere os dados e salve.' : 'Preencha os dados do lançamento.'}
      hideDescription
      onSubmit={handleSubmit}
      onOpenAutoFocus={(e) => {
        // Nova transação: foco direto no valor (abre o teclado numérico no celular).
        if (isEdit) return;
        e.preventDefault();
        amountRef.current?.focus();
      }}
      footer={
        <>
          <Button type="button" variant="outline" size="lg" onClick={() => changeOpen(false)} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" size="lg" disabled={saving}>
            {saving && <Loader2 className="animate-spin" aria-hidden />}
            {saving ? 'Salvando…' : isEdit ? 'Salvar alterações' : 'Lançar'}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        {apiError && (
          <div role="alert" className="flex items-start gap-3 rounded-lg border border-destructive/40 bg-expense-muted p-3 text-sm">
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
            <div className="flex-1">
              <p>{apiError}</p>
              <Button type="submit" variant="link" className="h-auto p-0 text-destructive">
                Tentar novamente
              </Button>
            </div>
          </div>
        )}

        {/* 1. Tipo */}
        <div role="radiogroup" aria-label="Tipo" className="grid grid-cols-2 gap-2">
          {typeOptions.map(({ value, label, icon: Icon, active }) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={type === value}
              onClick={() => changeType(value)}
              className={cn(
                'flex h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border text-base font-semibold transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                type === value ? active : 'bg-card text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon className="size-5" aria-hidden />
              {label}
            </button>
          ))}
        </div>

        {/* 2. Valor */}
        <div className="space-y-2">
          <Label htmlFor="amount">Valor</Label>
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-lg font-medium text-muted-foreground">
              R$
            </span>
            <Input
              ref={amountRef}
              id="amount"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0,00"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value.replace(/[^\d.,]/g, ''));
                if (errors.amount) setErrors((prev) => ({ ...prev, amount: undefined }));
              }}
              aria-invalid={!!errors.amount}
              aria-describedby={errors.amount ? 'amount-error' : undefined}
              className="h-14 pl-11 text-2xl font-semibold tabular-nums md:h-14 md:text-2xl"
            />
          </div>
          {fieldError('amount-error', errors.amount)}
        </div>

        {/* 3. Categoria */}
        <div className="space-y-2">
          <Label htmlFor="category">Categoria</Label>
          <Select
            value={category}
            onValueChange={(value) => {
              setCategory(value);
              setErrors((prev) => ({ ...prev, category: undefined }));
            }}
          >
            <SelectTrigger
              ref={categoryRef}
              id="category"
              className="w-full"
              aria-invalid={!!errors.category}
              aria-describedby={errors.category ? 'category-error' : undefined}
            >
              <SelectValue placeholder="Escolha a categoria" />
            </SelectTrigger>
            <SelectContent>
              {visibleCategories.map((cat) => (
                <SelectItem key={cat.id} value={String(cat.id)}>
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {fieldError('category-error', errors.category)}
        </div>

        {/* 4. Pagamento */}
        <div className="space-y-2">
          <p id="payment-label" className="text-sm font-medium">
            Forma de pagamento
          </p>
          <div role="radiogroup" aria-labelledby="payment-label" className="grid grid-cols-3 gap-2">
            {paymentOptions.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={paymentMethod === value}
                onClick={() => setPaymentMethod(value)}
                className={optionClass(paymentMethod === value)}
              >
                <Icon className="size-4" aria-hidden />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* 5. Data */}
        <div className="space-y-2">
          <Label htmlFor="date">Data</Label>
          <div className="flex gap-2">
            <Input
              ref={dateRef}
              id="date"
              type="date"
              value={date}
              max="9999-12-31"
              onChange={(e) => {
                setDate(e.target.value);
                setErrors((prev) => ({ ...prev, date: undefined }));
              }}
              aria-invalid={!!errors.date}
              aria-describedby={errors.date ? 'date-error' : undefined}
              className="min-w-0 flex-1"
            />
            <button type="button" onClick={() => setDate(today)} aria-pressed={date === today} className={cn(optionClass(date === today), 'px-3')}>
              Hoje
            </button>
            <button type="button" onClick={() => setDate(yesterday)} aria-pressed={date === yesterday} className={cn(optionClass(date === yesterday), 'px-3')}>
              Ontem
            </button>
          </div>
          {fieldError('date-error', errors.date)}
        </div>

        {/* 6. Descrição */}
        <div className="space-y-2">
          <Label htmlFor="description">
            Descrição <span className="font-normal text-muted-foreground">(opcional)</span>
          </Label>
          <Textarea
            id="description"
            rows={2}
            placeholder="Ex.: Troca de pneu de carro"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="field-sizing-fixed resize-none"
            maxLength={255}
          />
        </div>
      </div>
    </ResponsiveModal>
  );
}
