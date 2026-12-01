import { useId } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

import { alternarTema, definirTema, useTema } from '../../hooks/useTema'
import { cn } from '../../lib/cn'

function Sol(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" {...props}>
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6" />
    </svg>
  )
}

function Lua(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M20.2 14.6A8.4 8.4 0 0 1 9.4 3.8a8.4 8.4 0 1 0 10.8 10.8Z" />
      <path d="M16.5 3.5v3M15 5h3" />
    </svg>
  )
}

/** Ícone que gira entre sol e lua (inspirado no theme-toggle do VengeanceUI). */
export function IconeTema({ escuro, className }) {
  return (
    <span className={cn('relative inline-grid size-6 place-items-center', className)}>
      <AnimatePresence initial={false} mode="wait">
        <motion.span
          key={escuro ? 'lua' : 'sol'}
          initial={{ rotate: -90, scale: 0.4, opacity: 0 }}
          animate={{ rotate: 0, scale: 1, opacity: 1 }}
          exit={{ rotate: 90, scale: 0.4, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 22 }}
          className="absolute inset-0 grid place-items-center"
        >
          {escuro ? <Lua className="size-full" /> : <Sol className="size-full" />}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

/** Botão redondo de alternar claro/escuro (cabeçalhos e telas de acesso). */
export function BotaoTema({ className }) {
  const { escuro } = useTema()
  return (
    <button
      type="button"
      onClick={alternarTema}
      aria-label={escuro ? 'Mudar para o tema claro' : 'Mudar para o tema escuro'}
      title={escuro ? 'Tema claro' : 'Tema escuro'}
      className={cn(
        'grid size-10 shrink-0 place-items-center rounded-full text-tinta-2 transition-[background-color,color,transform] duration-300 hover:bg-blush/70 hover:text-vinho active:scale-90',
        className
      )}
    >
      <IconeTema escuro={escuro} className="size-5" />
    </button>
  )
}

const OPCOES = [
  { id: 'claro', rotulo: 'Claro', icone: (p) => <Sol {...p} /> },
  { id: 'escuro', rotulo: 'Escuro', icone: (p) => <Lua {...p} /> },
  {
    id: 'sistema',
    rotulo: 'Automático',
    icone: (p) => (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
        <rect x="3" y="4" width="18" height="12.5" rx="2" />
        <path d="M8.5 20.5h7M12 16.5v4" />
      </svg>
    ),
  },
]

/** Seletor em pílula Claro / Escuro / Automático, com indicador deslizante. */
export function SeletorTema({ className, compacto = false }) {
  const { preferencia } = useTema()
  const id = useId()
  return (
    <div role="radiogroup" aria-label="Aparência" className={cn('relative grid grid-cols-3 gap-1 rounded-full bg-papel-2 p-1', className)}>
      {OPCOES.map((o) => {
        const ativo = preferencia === o.id
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={ativo}
            onClick={() => definirTema(o.id)}
            className={cn(
              'relative z-0 inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-2 text-xs font-semibold transition-colors duration-300',
              ativo ? 'text-tinta' : 'text-suave hover:text-tinta-2'
            )}
          >
            {ativo && (
              <motion.span
                layoutId={`tema-${id}`}
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                className="absolute inset-0 -z-10 rounded-full bg-branco shadow-[0_2px_8px_-2px_rgba(0,0,0,0.18)] ring-1 ring-linha"
              />
            )}
            {o.icone({ className: 'size-4 shrink-0' })}
            {!compacto && o.rotulo}
          </button>
        )
      })}
    </div>
  )
}

export default BotaoTema
