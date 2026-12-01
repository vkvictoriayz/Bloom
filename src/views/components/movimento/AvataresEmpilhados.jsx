import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'

import Avatar from '../comunidade/Avatar'
import { cn } from '../../lib/cn'

/**
 * Pilha de avatares sobrepostos com uma dica de vidro que desliza até o avatar sob o mouse.
 * Adaptado do SharedTooltipAvatars do VengeanceUI. Cada item: { id, nome, foto, to? }.
 */
function AvataresEmpilhados({ pessoas = [], tamanho = 'sm', className }) {
  const reduzir = useReducedMotion()
  const [ativo, setAtivo] = useState(null)
  const [pos, setPos] = useState({ left: 0, top: 0 })
  const refs = useRef([])
  const espera = useRef(null)

  function mostrar(i) {
    clearTimeout(espera.current)
    const el = refs.current[i]
    if (!el) return
    setPos({ left: el.offsetLeft + el.offsetWidth / 2, top: el.offsetTop })
    setAtivo(i)
  }
  function esconder() {
    clearTimeout(espera.current)
    espera.current = setTimeout(() => setAtivo(null), 140)
  }

  if (!pessoas.length) return null

  return (
    <div role="list" className={cn('relative flex items-center', className)}>
      <AnimatePresence>
        {ativo !== null && pessoas[ativo] && (
          <motion.span
            role="tooltip"
            initial={{ opacity: 0, x: '-50%', y: '-70%', scale: 0.95, left: pos.left, top: pos.top - 8 }}
            animate={{ opacity: 1, x: '-50%', y: '-100%', scale: 1, left: pos.left, top: pos.top - 8 }}
            exit={{ opacity: 0, x: '-50%', y: '-70%', scale: 0.95 }}
            transition={reduzir ? { duration: 0 } : { type: 'spring', stiffness: 320, damping: 26 }}
            className="pointer-events-none absolute z-50 rounded-xl border border-rosa/15 bg-white/85 px-3 py-1 text-xs font-semibold whitespace-nowrap text-vinho-escuro shadow-[0_8px_30px_-8px_rgba(94,26,50,0.35)] backdrop-blur-xl"
          >
            {pessoas[ativo].nome}
          </motion.span>
        )}
      </AnimatePresence>
      {pessoas.map((p, i) => {
        const conteudo = <Avatar nome={p.nome} foto={p.foto} tamanho={tamanho} className="ring-2 ring-white" />
        const comum = {
          ref: (el) => (refs.current[i] = el),
          onMouseEnter: () => mostrar(i),
          onMouseLeave: esconder,
          onFocus: () => mostrar(i),
          onBlur: esconder,
          role: 'listitem',
          'aria-label': p.nome,
          className: 'relative -ml-2.5 rounded-full transition-transform duration-300 ease-out first:ml-0 hover:z-10 hover:-translate-y-1 focus-visible:z-10',
        }
        return p.to ? (
          <Link key={p.id} to={p.to} {...comum}>
            {conteudo}
          </Link>
        ) : (
          <span key={p.id} tabIndex={0} {...comum}>
            {conteudo}
          </span>
        )
      })}
    </div>
  )
}

export default AvataresEmpilhados
