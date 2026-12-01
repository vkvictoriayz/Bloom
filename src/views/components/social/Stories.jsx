import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'

import Icone from '../Icone'
import Avatar from '../comunidade/Avatar'
import Esqueleto from '../ui/Esqueleto'
import { usePerfisSugeridos } from './LateralSocial'
import { cn } from '../../lib/cn'

const linkPessoa = (p, visao) => (visao === 'empresa' ? `/empresa/talentos/${p.id}` : `/candidata/pessoas/${p.id}`)

// Anel em degradê, como o dos stories do Instagram, nas cores da Bloom.
function Anel({ children, visto = false, className }) {
  return (
    <span
      className={cn(
        'block rounded-full p-[2.5px] transition-transform duration-300 group-hover:scale-[1.06] group-active:scale-95',
        visto ? 'bg-linha' : 'bg-[conic-gradient(from_210deg,#f2c9d5,#e3a1b5,var(--color-rosa),var(--color-vinho),#c27a90,#f2c9d5)]',
        className
      )}
    >
      <span className="block rounded-full bg-white p-[2.5px]">{children}</span>
    </span>
  )
}

/**
 * Faixa de "stories" no topo do feed: o seu atalho para publicar e os perfis para conhecer.
 * Rola na horizontal no toque e tem setas no computador.
 */
function Stories({ visao, autor, aoPublicar }) {
  const { pessoas } = usePerfisSugeridos(visao, 14)
  const reduzir = useReducedMotion()
  const trilho = useRef(null)
  const [borda, setBorda] = useState({ inicio: true, fim: false })

  function aoRolar() {
    const el = trilho.current
    if (!el) return
    setBorda({ inicio: el.scrollLeft < 8, fim: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 })
  }
  const rolar = (sentido) => trilho.current?.scrollBy({ left: sentido * trilho.current.clientWidth * 0.8, behavior: 'smooth' })

  const lista = pessoas ?? Array.from({ length: 7 }, (_, i) => ({ id: `e${i}` }))
  if (pessoas !== null && pessoas.length === 0 && !aoPublicar) return null

  const seta =
    'absolute top-[2.1rem] z-10 hidden size-7 -translate-y-1/2 place-items-center rounded-full bg-white text-vinho-escuro shadow-[0_4px_14px_-4px_rgba(31,26,28,0.45)] transition-[opacity,transform] hover:scale-110 sm:grid'

  return (
    <section aria-label={visao === 'empresa' ? 'Talentos em destaque' : 'Perfis para conhecer'} className="group/stories relative border-b border-rosa/10 py-3.5">
      <ul ref={trilho} onScroll={aoRolar} className="flex gap-3.5 overflow-x-auto scroll-smooth px-4 [scrollbar-width:none] sm:px-5 [&::-webkit-scrollbar]:hidden">
        {aoPublicar && (
          <li className="shrink-0">
            <button type="button" onClick={aoPublicar} className="group flex w-[4.6rem] flex-col items-center gap-1.5 text-center">
              <span className="relative">
                <Anel visto>
                  <Avatar nome={autor?.nome} foto={autor?.foto} tamanho="lg" className={cn('ring-0', visao === 'empresa' && 'rounded-2xl')} />
                </Anel>
                <span className="absolute right-0 bottom-0 grid size-6 place-items-center rounded-full bg-[linear-gradient(135deg,var(--color-rosa),var(--color-vinho))] text-white ring-[3px] ring-white">
                  <Icone nome="mais" tamanho={13} />
                </span>
              </span>
              <span className="w-full truncate text-[11.5px] font-medium text-suave">Publicar</span>
            </button>
          </li>
        )}
        {lista.map((p, i) =>
          p.nome ? (
            <motion.li
              key={p.id}
              className="shrink-0"
              initial={reduzir ? false : { opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: Math.min(i, 8) * 0.04, type: 'spring', stiffness: 380, damping: 26 }}
            >
              <Link to={linkPessoa(p, visao)} className="group flex w-[4.6rem] flex-col items-center gap-1.5 text-center" title={p.nome}>
                <Anel>
                  <Avatar nome={p.nome} foto={p.foto} tamanho="lg" className="ring-0" />
                </Anel>
                <span className="w-full truncate text-[11.5px] font-medium text-tinta-2">{p.nome.split(' ')[0]}</span>
              </Link>
            </motion.li>
          ) : (
            <li key={p.id} className="flex w-[4.6rem] shrink-0 flex-col items-center gap-1.5">
              <Esqueleto className="size-[4.6rem] rounded-full" />
              <Esqueleto className="h-2.5 w-10" />
            </li>
          )
        )}
      </ul>
      <button type="button" aria-label="Ver perfis anteriores" onClick={() => rolar(-1)} className={cn(seta, 'left-2', borda.inicio ? 'pointer-events-none opacity-0' : 'opacity-0 group-hover/stories:opacity-100')}>
        <Icone nome="seta" tamanho={13} className="rotate-180" />
      </button>
      <button type="button" aria-label="Ver mais perfis" onClick={() => rolar(1)} className={cn(seta, 'right-2', borda.fim ? 'pointer-events-none opacity-0' : 'opacity-0 group-hover/stories:opacity-100')}>
        <Icone nome="seta" tamanho={13} />
      </button>
    </section>
  )
}

export default Stories
