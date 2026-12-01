import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'

import { cn } from '../../lib/cn'

/**
 * Número em que cada dígito "rola" ao mudar, como os contadores de curtidas do X.
 * Adaptado do AnimatedNumber do VengeanceUI.
 */
function Digito({ valor, direcao }) {
  return (
    <span className="relative inline-flex h-[1.2em] overflow-hidden">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={valor}
          initial={{ y: direcao > 0 ? '100%' : '-100%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: direcao > 0 ? '-100%' : '100%', opacity: 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.6 }}
          className="inline-block leading-[1.2em]"
        >
          {valor}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

function formatar(n) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace('.0', '').replace('.', ',')} mi`
  if (n >= 10_000) return `${(n / 1000).toFixed(1).replace('.0', '').replace('.', ',')} mil`
  return n.toLocaleString('pt-BR')
}

function NumeroRolante({ valor = 0, ocultarZero = false, className }) {
  const reduzir = useReducedMotion()
  // Guarda o valor anterior para saber se o número sobe ou desce.
  const [estado, setEstado] = useState({ atual: valor, direcao: 1 })
  if (estado.atual !== valor) setEstado({ atual: valor, direcao: valor >= estado.atual ? 1 : -1 })
  const direcao = estado.direcao

  if (ocultarZero && !valor) return null
  const texto = formatar(Number(valor) || 0)
  if (reduzir) return <span className={cn('tabular-nums', className)}>{texto}</span>

  // Alinha pela direita para que as unidades mudem no lugar certo.
  const caracteres = texto.split('')
  return (
    <span className={cn('inline-flex items-center tabular-nums', className)} aria-label={texto}>
      <span aria-hidden="true" className="inline-flex">
        {caracteres.map((c, i) =>
          /\d/.test(c) ? <Digito key={caracteres.length - i} valor={c} direcao={direcao} /> : <span key={`s${caracteres.length - i}`}>{c}</span>
        )}
      </span>
    </span>
  )
}

export default NumeroRolante
