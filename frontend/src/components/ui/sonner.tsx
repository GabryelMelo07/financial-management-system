import { Toaster as Sonner, type ToasterProps } from 'sonner';
import { useTheme } from '@/context/ThemeProvider';

// shadcn/sonner adaptado: tema vem do nosso ThemeProvider (não next-themes).
export function Toaster(props: ToasterProps) {
  const { resolvedTheme } = useTheme();
  return (
    <Sonner
      theme={resolvedTheme}
      className="toaster group"
      style={
        {
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'var(--border)',
        } as React.CSSProperties
      }
      {...props}
    />
  );
}
