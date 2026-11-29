import { useEffect } from 'react'

import Icone from '../Icone'
import BotaoVoltar from '../ui/BotaoVoltar'
import { Vazio, VazioAcoes, VazioDescricao, VazioIcone, VazioTitulo } from '../ui/Vazio'

// Cabeçalho das páginas internas, com a tipografia da página inicial:
// sobretítulo rosa em caixa alta, título em Fraunces e um traço rosa decorativo.
function TituloPagina({ titulo, descricao, acoes, voltar, sobretitulo }) {
  useEffect(() => {
    document.title = `${titulo} · BLOOM`
  }, [titulo])

  return (
    <div className="animar-entrada mb-8">
      {voltar && <BotaoVoltar para={voltar.para} rotulo={voltar.rotulo} className="mb-5" />}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          {sobretitulo && <p className="sobretitulo mb-2">{sobretitulo}</p>}
          <h1 className="font-display text-3xl leading-tight text-vinho-escuro sm:text-4xl">{titulo}</h1>
          <span aria-hidden="true" className="mt-3 block h-[3px] w-12 rounded-full bg-[linear-gradient(90deg,var(--color-rosa),#e3a1b5)]" />
          {descricao && <p className="mt-3 max-w-2xl text-tinta-2">{descricao}</p>}
        </div>
        {acoes && <div className="flex shrink-0 flex-wrap gap-2">{acoes}</div>}
      </div>
    </div>
  )
}

export function RecursoIndisponivel({ icone, ilustracao: Ilustracao, titulo, descricao, children }) {
  return (
    <Vazio className="bg-branco">
      {Ilustracao ? (
        <Ilustracao className="max-w-[240px]" />
      ) : (
        <VazioIcone>
          <Icone nome={icone} />
        </VazioIcone>
      )}
      <VazioTitulo>{titulo}</VazioTitulo>
      <VazioDescricao>{descricao}</VazioDescricao>
      <p className="inline-flex items-center gap-1.5 rounded-full bg-alerta-claro px-3 py-1 text-xs font-semibold text-alerta">
        <Icone nome="info" tamanho={14} /> Em desenvolvimento: depende de uma API que ainda não existe
      </p>
      {children && <VazioAcoes>{children}</VazioAcoes>}
    </Vazio>
  )
}

export default TituloPagina
