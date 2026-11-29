import { useRef } from 'react'

import Icone from '../Icone'
import { cn } from '../../lib/cn'

/**
 * Campo de busca arredondado da Bloom: lupa à esquerda, botão de limpar e, se quiser, um botão de enviar.
 * Funciona controlado (valor + aoMudar). `aoEnviar` recebe o texto ao apertar Enter ou o botão.
 */
function CampoBusca({ valor, aoMudar, aoEnviar, placeholder, rotulo, rotuloBotao, grande = false, className, autoFocus }) {
  const campo = useRef(null)

  function enviar(e) {
    e.preventDefault()
    aoEnviar?.(valor.trim())
  }

  return (
    <form role="search" onSubmit={enviar} className={cn('group/busca relative flex items-center', className)}>
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute left-1.5 z-10 grid place-items-center rounded-full bg-blush text-rosa transition-colors duration-300 group-focus-within/busca:bg-rosa group-focus-within/busca:text-white',
          grande ? 'size-10' : 'size-8'
        )}
      >
        <Icone nome="busca" tamanho={grande ? 19 : 16} />
      </span>
      <input
        ref={campo}
        type="search"
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        placeholder={placeholder}
        aria-label={rotulo ?? placeholder}
        autoFocus={autoFocus}
        className={cn(
          'w-full rounded-full border border-rosa/20 bg-white/85 text-tinta shadow-[0_10px_30px_-22px_rgba(94,26,50,0.5)] backdrop-blur placeholder:text-suave transition-[border-color,box-shadow,background-color] duration-300 hover:border-rosa/40 focus:border-rosa focus:bg-white focus:ring-4 focus:ring-rosa/15 focus:outline-none',
          grande ? 'h-[3.25rem] pl-14 text-base' : 'h-11 pl-11 text-sm',
          rotuloBotao ? (grande ? 'pr-36' : 'pr-28') : 'pr-11'
        )}
      />
      <span className="absolute right-1.5 flex items-center gap-1">
        {valor && (
          <button
            type="button"
            onClick={() => {
              aoMudar('')
              aoEnviar?.('')
              campo.current?.focus()
            }}
            aria-label="Limpar busca"
            className="grid size-8 place-items-center rounded-full text-suave transition-colors hover:bg-blush hover:text-vinho"
          >
            <Icone nome="fechar" tamanho={15} />
          </button>
        )}
        {rotuloBotao && (
          <button
            type="submit"
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full bg-rosa px-4 font-semibold text-white shadow-[0_8px_18px_-10px_rgba(156,74,99,0.9)] transition-[background-color,transform] duration-300 hover:-translate-y-px hover:bg-vinho',
              grande ? 'h-10 text-sm' : 'h-8 text-xs'
            )}
          >
            {rotuloBotao}
          </button>
        )}
      </span>
    </form>
  )
}

export default CampoBusca
