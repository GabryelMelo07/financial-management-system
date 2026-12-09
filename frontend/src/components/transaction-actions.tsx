import { MoreVertical, Pen, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

/**
 * Editar / Excluir. `inline` = dois botões-ícone (tabela desktop);
 * padrão = menu "⋮" (listas mobile, economiza largura). Alvos de 44px.
 */
export default function TransactionActions({
  onEdit,
  onDelete,
  inline = false,
}: {
  onEdit: () => void;
  onDelete: () => void;
  inline?: boolean;
}) {
  if (inline) {
    return (
      <div className="flex items-center justify-end">
        <Button variant="ghost" size="icon" className="size-11 md:size-9" onClick={onEdit} aria-label="Editar transação">
          <Pen />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="size-11 text-muted-foreground hover:text-destructive md:size-9"
          onClick={onDelete}
          aria-label="Excluir transação"
        >
          <Trash2 />
        </Button>
      </div>
    );
  }

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="size-11 shrink-0" aria-label="Ações da transação">
          <MoreVertical className="size-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        <DropdownMenuItem onSelect={onEdit} className="h-11 md:h-9">
          <Pen /> Editar
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onSelect={onDelete} className="h-11 md:h-9">
          <Trash2 /> Excluir
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
