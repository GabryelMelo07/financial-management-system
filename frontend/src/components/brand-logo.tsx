import { cn } from '@/lib/utils';

// Dimensões = viewBox dos SVGs originais (evita layout shift).
const variants = {
  mark: { src: '/logo-mark', width: 135, height: 91 },
  horizontal: { src: '/logo-horizontal', width: 345, height: 130 },
} as const;

// ponytail: dois <img> (claro/escuro) em vez de SVG inline — os SVGs repetem o id "clip-path".
export default function BrandLogo({
  variant = 'mark',
  className,
}: {
  variant?: keyof typeof variants;
  className?: string;
}) {
  const { src, width, height } = variants[variant];
  const common = { width, height, className: cn('h-8 w-auto shrink-0', className) };

  return (
    <>
      <img {...common} src={`${src}.svg`} alt="Renato Borracharia" className={cn(common.className, 'dark:hidden')} />
      <img {...common} src={`${src}-dark.svg`} alt="Renato Borracharia" className={cn(common.className, 'hidden dark:block')} />
    </>
  );
}
