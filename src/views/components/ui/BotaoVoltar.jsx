import { useNavigate } from 'react-router-dom'

import Icone from '../Icone'
import { cn } from '../../lib/cn'

// O React Router guarda em history.state.idx a posição da página na navegação dentro do site.
function temPaginaAnterior() {
  return typeof window !== 'undefined' && (window.history.state?.idx ?? 0) > 0
}

/**
 * Volta para a página anterior respeitando o histórico.
 * Quando a pessoa chegou direto (link externo, nova aba, recarregou a página), vai para `para`.
 * O rótulo mostra "Voltar" quando há histórico e o nome do destino alternativo quando não há.
 */
function BotaoVoltar({ para, rotulo = 'Voltar', className }) {
  const navigate = useNavigate()
  const comHistorico = temPaginaAnterior()

  function voltar() {
    if (temPaginaAnterior()) navigate(-1)
    else navigate(para)
  }

  return (
    <button
      type="button"
      onClick={voltar}
      title={comHistorico ? 'Voltar para a página anterior' : `Ir para ${rotulo}`}
      className={cn(
        'group inline-flex h-9 w-fit items-center gap-1.5 rounded-full border border-rosa/15 bg-white/70 pr-4 pl-2 text-sm font-semibold text-tinta-2 shadow-[0_6px_16px_-12px_rgba(94,26,50,0.5)] backdrop-blur transition-[background-color,color,border-color] duration-300 hover:border-rosa/40 hover:bg-white hover:text-vinho-escuro',
        className
      )}
    >
      <span className="grid size-6 place-items-center rounded-full bg-blush text-vinho transition-transform duration-300 ease-(--ease-bloom) group-hover:-translate-x-0.5">
        <Icone nome="voltar" tamanho={14} />
      </span>
      {comHistorico ? 'Voltar' : rotulo}
    </button>
  )
}

export default BotaoVoltar
