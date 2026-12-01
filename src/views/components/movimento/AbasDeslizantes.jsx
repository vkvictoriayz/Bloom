import { useId } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

import { cn } from '../../lib/cn'

// Mola firme e amortecida: o indicador chega em ~180ms sem balançar (VengeanceUI · Tabs).
const MOLA = { type: 'spring', stiffness: 640, damping: 42, mass: 0.6 }

/**
 * Abas com indicador que desliza entre as opções.
 * - `estilo="linha"`: sublinhado sob a aba ativa, como no X.
 * - `estilo="pilula"`: pílula de fundo que desliza, como no VengeanceUI.
 */
function AbasDeslizantes({ abas, ativa, aoTrocar, rotulo, estilo = 'linha', className, classeAba }) {
  const id = useId()
  const reduzir = useReducedMotion()
  const transicao = reduzir ? { duration: 0 } : MOLA
  const linha = estilo === 'linha'

  return (
    <div
      role="tablist"
      aria-label={rotulo}
      className={cn(linha ? 'flex' : 'inline-flex items-center gap-1 rounded-full border border-rosa/12 bg-white/70 p-1 backdrop-blur', className)}
    >
      {abas.map((a) => {
        const selecionada = a.id === ativa
        return (
          <button
            key={a.id}
            type="button"
            role="tab"
            aria-selected={selecionada}
            onPointerDown={(e) => e.button === 0 && e.pointerType === 'mouse' && aoTrocar(a.id)}
            onClick={() => aoTrocar(a.id)}
            className={cn(
              'relative inline-flex items-center justify-center gap-1.5 text-sm font-semibold whitespace-nowrap transition-colors duration-200',
              linha ? 'flex-1 py-3.5 hover:bg-blush/40' : 'h-9 rounded-full px-4',
              selecionada ? (linha ? 'text-tinta' : 'text-white') : 'text-suave hover:text-tinta-2',
              classeAba
            )}
          >
            {!linha && selecionada && (
              <motion.span
                layoutId={`pilula-${id}`}
                aria-hidden="true"
                transition={transicao}
                className="absolute inset-0 rounded-full bg-[linear-gradient(120deg,var(--color-rosa),var(--color-vinho))] shadow-[0_8px_18px_-10px_rgba(94,26,50,0.8)]"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {a.icone}
              {a.rotulo}
              {a.contador > 0 && (
                <span className={cn('rounded-full px-1.5 text-[10px] leading-4 font-bold', selecionada && !linha ? 'bg-white/25' : 'bg-blush text-vinho')}>{a.contador}</span>
              )}
            </span>
            {linha && selecionada && (
              <motion.span
                layoutId={`linha-${id}`}
                aria-hidden="true"
                transition={transicao}
                className="absolute bottom-0 left-1/2 h-1 w-14 -translate-x-1/2 rounded-full bg-[linear-gradient(90deg,var(--color-rosa),var(--color-vinho))]"
              />
            )}
          </button>
        )
      })}
    </div>
  )
}

export default AbasDeslizantes
