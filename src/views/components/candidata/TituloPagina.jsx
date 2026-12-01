import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

import Icone from '../Icone'
import { Borboleta } from '../Logo'
import FeixeBorda from '../movimento/FeixeBorda'
import BotaoVoltar from '../ui/BotaoVoltar'
import { Vazio, VazioAcoes, VazioDescricao, VazioIcone, VazioTitulo } from '../ui/Vazio'

// Cabeçalho das páginas internas, com a tipografia da página inicial:
// sobretítulo rosa em caixa alta, título em Fraunces e um traço rosa decorativo.
function TituloPagina({ titulo, descricao, acoes, voltar, sobretitulo }) {
  const { pathname } = useLocation()
  useEffect(() => {
    document.title = `${titulo} · BLOOM`
  }, [titulo])

  if (pathname.startsWith('/empresa')) return <TituloEmpresa titulo={titulo} descricao={descricao} acoes={acoes} voltar={voltar} sobretitulo={sobretitulo} />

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

/**
 * Cabeçalho das páginas da área da empresa: um painel de vidro rosado com feixe de luz na borda
 * e a borboleta da Bloom ao fundo. A classe "pagina-empresa" ativa o visual da área (index.css).
 */
function TituloEmpresa({ titulo, descricao, acoes, voltar, sobretitulo }) {
  return (
    <div className="pagina-empresa animar-entrada mb-8">
      {voltar && <BotaoVoltar para={voltar.para} rotulo={voltar.rotulo} className="mb-4" />}
      <header className="relative isolate overflow-hidden rounded-[1.75rem] border border-rosa/15 bg-[radial-gradient(ellipse_70%_90%_at_100%_0%,rgba(242,201,213,0.85),transparent_65%),radial-gradient(ellipse_50%_80%_at_0%_100%,rgba(244,228,233,0.9),transparent_70%),linear-gradient(120deg,#fffafb,#fbf0f3)] px-6 py-6 shadow-[0_24px_50px_-36px_rgba(94,26,50,0.55)] sm:px-8 sm:py-7">
        <FeixeBorda raio={28} tamanho={160} duracao={11} />
        <Borboleta tamanho={170} className="pointer-events-none absolute -right-6 -bottom-12 -z-10 rotate-[-14deg] text-rosa/[0.09]" />
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-rosa/20 bg-white/80 px-3 py-1 text-[11px] font-bold tracking-[0.16em] text-rosa uppercase backdrop-blur">
              <Borboleta tamanho={13} className="text-rosa" /> {sobretitulo ?? 'Área da empresa'}
            </p>
            <h1 className="font-display text-3xl leading-tight text-vinho-escuro sm:text-[2.6rem]">{titulo}</h1>
            {descricao && <p className="mt-2 max-w-2xl text-tinta-2">{descricao}</p>}
          </div>
          {acoes && <div className="flex shrink-0 flex-wrap gap-2">{acoes}</div>}
        </div>
      </header>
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
