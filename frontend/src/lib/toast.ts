import { toast } from 'sonner';

/** Falha ao carregar dados: loga e mostra um único toast (id fixo, sem empilhar) com "Tentar novamente". */
export function loadError(what: string, error: unknown, retry?: () => void) {
  console.error(`Erro ao carregar ${what}:`, error);
  toast.error(`Não foi possível carregar ${what}.`, {
    id: 'load-error',
    description: 'Verifique a conexão.',
    duration: 10_000, // tempo para alcançar o botão
    action: retry && { label: 'Tentar novamente', onClick: retry },
  });
}
