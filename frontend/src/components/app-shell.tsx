import type { Page } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useTheme } from '@/context/ThemeProvider';
import { Button } from '@/components/ui/button';
import BrandLogo from '@/components/brand-logo';
import { navItems } from '@/lib/nav';
import { Monitor, MoonIcon, Plus, SunIcon } from 'lucide-react';

const focusRing =
  'outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50';

const themes = [
  { value: 'light', label: 'Claro', icon: SunIcon },
  { value: 'dark', label: 'Escuro', icon: MoonIcon },
  { value: 'system', label: 'Sistema', icon: Monitor },
] as const;

function ThemeSwitcher() {
  const { theme, changeTheme } = useTheme();
  return (
    <div
      role="radiogroup"
      aria-label="Tema"
      className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1"
    >
      {themes.map(({ value, label, icon: Icon }) => {
        const active = theme === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => changeTheme(value)}
            className={cn(
              'flex cursor-pointer flex-col items-center gap-1 rounded-md py-1.5 text-xs font-medium transition-colors',
              focusRing,
              active
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </button>
        );
      })}
    </div>
  );
}

export default function AppShell({
  currentPage,
  onNewTransaction,
}: {
  currentPage: Page;
  onNewTransaction: () => void;
}) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const current = navItems.find((i) => i.id === currentPage) ?? navItems[0];

  return (
    <>
      {/* Desktop: sidebar fixa */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r bg-sidebar px-4 py-6 lg:flex">
        <a href="#/painel" className={cn('mb-6 self-start rounded-md px-1', focusRing)}>
          <BrandLogo variant="horizontal" className="h-14" />
        </a>

        <Button size="lg" className="w-full cursor-pointer" onClick={onNewTransaction}>
          <Plus aria-hidden />
          Nova transação
        </Button>

        <nav aria-label="Principal" className="mt-6 flex flex-col gap-1">
          {navItems.map(({ id, slug, label, icon: Icon }) => {
            const active = id === currentPage;
            return (
              <a
                key={id}
                href={`#/${slug}`}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors',
                  focusRing,
                  active
                    ? 'bg-primary/10 font-semibold text-foreground before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-primary'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                )}
              >
                <Icon className={cn('size-5', active && 'text-primary')} aria-hidden />
                {label}
              </a>
            );
          })}
        </nav>

        <div className="mt-auto">
          <ThemeSwitcher />
        </div>
      </aside>

      {/* Mobile: header compacto */}
      <header className="sticky top-0 z-30 border-b bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur lg:hidden">
        <div className="flex h-14 items-center gap-3 px-4">
          <a href="#/painel" className={cn('flex h-11 items-center rounded-md', focusRing)}>
            <BrandLogo variant="mark" />
          </a>
          <span className="flex-1 truncate font-heading text-lg font-semibold">
            {current.label}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="size-11 cursor-pointer"
            onClick={toggleTheme}
            aria-label={resolvedTheme === 'dark' ? 'Usar tema claro' : 'Usar tema escuro'}
          >
            {resolvedTheme === 'dark' ? <SunIcon className="size-5" /> : <MoonIcon className="size-5" />}
          </Button>
        </div>
      </header>

      {/* Mobile: bottom tab bar */}
      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        <div className="grid h-16 grid-cols-3">
          {navItems.map(({ id, slug, label, icon: Icon }) => {
            const active = id === currentPage;
            return (
              <a
                key={id}
                href={`#/${slug}`}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex flex-col items-center justify-center gap-1 text-xs transition-colors',
                  focusRing,
                  active
                    ? 'font-semibold text-foreground'
                    : 'font-medium text-muted-foreground'
                )}
              >
                <Icon
                  className={cn('size-6', active && 'text-primary')}
                  strokeWidth={active ? 2.5 : 2}
                  aria-hidden
                />
                {label}
              </a>
            );
          })}
        </div>
      </nav>

      {/* Mobile: FAB nova transação */}
      <button
        type="button"
        onClick={onNewTransaction}
        aria-label="Nova transação"
        className={cn(
          'fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 flex size-14 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-[background-color,transform] duration-150 hover:bg-primary-hover active:scale-95 motion-reduce:transform-none lg:hidden',
          focusRing
        )}
      >
        <Plus className="size-6" aria-hidden />
      </button>
    </>
  );
}
