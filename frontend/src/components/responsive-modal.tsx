import type { FormEvent, ReactNode } from 'react';
import { useMediaQuery } from '@/lib/use-media-query';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

/**
 * Dialog centralizado no desktop (≥ 768px) e bottom sheet no mobile.
 * Corpo rola; rodapé fica fixo (acima do teclado/safe-area). Com `onSubmit`, corpo + rodapé viram um <form>.
 */
export default function ResponsiveModal({
  open,
  onOpenChange,
  title,
  description,
  hideDescription = false,
  children,
  footer,
  onSubmit,
  onOpenAutoFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  /** Descrição só para leitores de tela. */
  hideDescription?: boolean;
  children: ReactNode;
  footer: ReactNode;
  onSubmit?: (e: FormEvent<HTMLFormElement>) => void;
  onOpenAutoFocus?: (e: Event) => void;
}) {
  const isDesktop = useMediaQuery('(min-width: 768px)');

  const inner = (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 md:px-6">{children}</div>
      <div
        className={cn(
          'flex flex-col-reverse gap-2 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:flex-row md:justify-end md:px-6 md:pb-6',
          !isDesktop && 'border-t'
        )}
      >
        {footer}
      </div>
    </>
  );
  const bodyClass = 'flex min-h-0 flex-1 flex-col';
  const content = onSubmit ? (
    <form onSubmit={onSubmit} noValidate className={bodyClass}>
      {inner}
    </form>
  ) : (
    <div className={bodyClass}>{inner}</div>
  );

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          className="flex max-h-[90dvh] flex-col gap-0 p-0 sm:max-w-md"
          onOpenAutoFocus={onOpenAutoFocus}
        >
          <DialogHeader className="px-6 pt-6">
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription className={cn(hideDescription && 'sr-only')}>
              {description}
            </DialogDescription>
          </DialogHeader>
          {content}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="max-h-[90dvh] gap-0 rounded-t-2xl"
        onOpenAutoFocus={onOpenAutoFocus}
      >
        <div className="mx-auto mt-2 h-1.5 w-10 shrink-0 rounded-full bg-muted-foreground/30" aria-hidden />
        <SheetHeader className="pb-0">
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription className={cn(hideDescription && 'sr-only')}>{description}</SheetDescription>
        </SheetHeader>
        {content}
      </SheetContent>
    </Sheet>
  );
}
