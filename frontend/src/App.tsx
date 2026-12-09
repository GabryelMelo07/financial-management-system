import { ThemeProvider } from '@/context/ThemeProvider';
import AppContent from './components/app-content';
import { Toaster } from '@/components/ui/sonner';
import { RefreshProvider } from './context/PageRefreshContext';

export default function App() {
  return (
    <ThemeProvider>
      <RefreshProvider>
        <AppContent />
        <Toaster position="top-right" richColors duration={3500} containerAriaLabel="Notificações" />
      </RefreshProvider>
    </ThemeProvider>
  );
}
