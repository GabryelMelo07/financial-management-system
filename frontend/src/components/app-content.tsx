import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from 'react';

import Dashboard from '@/pages/dashboard';
import Transactions from '@/pages/transactions';
// Relatórios carrega sob demanda: Recharts é a maior parte do bundle e só essa página usa.
const Reports = lazy(() => import('@/pages/reports'));

import AppShell from '@/components/app-shell';
import AddOrEditTransactionModal from '@/components/add-or-edit-transaction-modal';
import { pageFromHash } from '@/lib/nav';

// ponytail: roteamento por hash (#/painel) em vez de react-router — 3 páginas, sem parâmetros.
function subscribeHash(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

const pages = {
  dashboard: Dashboard,
  transactions: Transactions,
  reports: Reports,
};

export default function AppContent() {
  const currentPage = useSyncExternalStore(subscribeHash, pageFromHash);
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const isFirstRender = useRef(true);

  // Ao trocar de página: volta ao topo e move o foco para o conteúdo (leitores de tela).
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    window.scrollTo(0, 0);
    mainRef.current?.focus({ preventScroll: true });
  }, [currentPage]);

  const CurrentPage = pages[currentPage];

  return (
    <div className="min-h-dvh bg-background">
      {/* href="#conteudo" trocaria a rota (hash); por isso o foco é feito no clique */}
      <a
        href="#conteudo"
        onClick={(e) => {
          e.preventDefault();
          mainRef.current?.focus();
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Pular para o conteúdo
      </a>

      <AppShell
        currentPage={currentPage}
        onNewTransaction={() => setIsTransactionModalOpen(true)}
      />

      <main
        id="conteudo"
        ref={mainRef}
        tabIndex={-1}
        className="outline-none lg:pl-60"
      >
        <div className="mx-auto max-w-6xl px-4 pt-6 pb-[calc(9rem+env(safe-area-inset-bottom))] sm:px-6 lg:pt-8 lg:pb-8">
          <Suspense fallback={null}>
            <CurrentPage />
          </Suspense>
        </div>
      </main>

      <AddOrEditTransactionModal
        open={isTransactionModalOpen}
        onOpenChange={setIsTransactionModalOpen}
        transaction={null}
      />
    </div>
  );
}
