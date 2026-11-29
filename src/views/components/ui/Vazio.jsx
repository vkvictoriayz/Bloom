import { Borboleta } from '../Logo'
import { cn } from '../../lib/cn'

// Estado vazio no estilo da página inicial: vidro claro, brilho rosado e a borboleta como marca d'água.
export function Vazio({ className, children, ...props }) {
  return (
    <div
      className={cn(
        'animar-entrada relative isolate flex min-w-0 flex-col items-center justify-center gap-4 overflow-hidden rounded-3xl border border-dashed border-rosa/25 bg-[radial-gradient(ellipse_70%_60%_at_50%_0%,rgba(244,228,233,0.9),rgba(255,255,255,0.6)_70%)] px-6 py-10 text-center text-balance md:py-14',
        className
      )}
      {...props}
    >
      <Borboleta
        tamanho={180}
        className="pointer-events-none absolute -right-10 -bottom-10 -z-10 h-auto rotate-[-14deg] text-rosa/[0.07]"
      />
      {children}
    </div>
  )
}

export function VazioIcone({ className, ...props }) {
  return (
    <div
      className={cn(
        'grid size-14 place-items-center rounded-full border border-rosa/15 bg-white/80 text-rosa shadow-[0_10px_24px_-14px_rgba(94,26,50,0.5)] ring-8 ring-blush/50',
        className
      )}
      aria-hidden="true"
      {...props}
    />
  )
}

export function VazioTitulo({ className, ...props }) {
  return <p className={cn('font-display text-xl text-vinho-escuro sm:text-2xl', className)} {...props} />
}

export function VazioDescricao({ className, ...props }) {
  return <p className={cn('max-w-sm text-sm leading-relaxed text-tinta-2', className)} {...props} />
}

export function VazioAcoes({ className, ...props }) {
  return <div className={cn('mt-1 flex flex-wrap items-center justify-center gap-3', className)} {...props} />
}
