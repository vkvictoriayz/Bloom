import { useRef } from 'react'
import Icone from '../Icone'
import { cn } from '../../lib/cn'

function Abas({ abas, ativa, aoTrocar, rotulo, className }) {
  const refs = useRef([])

  function aoTeclar(e, i) {
    const passo = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!passo) return
    e.preventDefault()
    const proxima = (i + passo + abas.length) % abas.length
    aoTrocar(abas[proxima].id)
    refs.current[proxima]?.focus()
  }

  return (
    <div
      role="tablist"
      aria-label={rotulo}
      className={cn('flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-rosa/15 bg-white/70 p-1 backdrop-blur [scrollbar-width:none]', className)}
    >
      {abas.map((aba, i) => {
        const selecionada = aba.id === ativa
        return (
          <button
            key={aba.id}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role="tab"
            id={`aba-${aba.id}`}
            aria-selected={selecionada}
            aria-controls={`painel-${aba.id}`}
            tabIndex={selecionada ? 0 : -1}
            onClick={() => aoTrocar(aba.id)}
            onKeyDown={(e) => aoTeclar(e, i)}
            className={cn(
              'flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-[background-color,color,box-shadow] duration-300',
              selecionada ? 'bg-vinho text-white' : 'text-tinta-2 hover:bg-blush/60 hover:text-vinho-escuro'
            )}
          >
            {aba.icone && <Icone nome={aba.icone} tamanho={15} />}
            {aba.rotulo}
            {aba.contagem !== undefined && (
              <span className={cn('rounded-full px-2 py-0.5 text-xs tabular-nums', selecionada ? 'bg-white/25 text-white' : 'bg-blush text-vinho')}>
                {aba.contagem}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

export default Abas
