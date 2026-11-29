import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import Icone from '../../components/Icone'
import { Borboleta } from '../../components/Logo'
import ExplorarProjetos from '../../components/projetos/ExplorarProjetos'
import PainelColaboracao from '../../components/projetos/PainelColaboracao'
import Portfolio from '../../components/projetos/Portfolio'
import Botao from '../../components/ui/Botao'
import { lerPainelColaboracao } from '../../services/projetosApi'
import { cn } from '../../lib/cn'

const ABAS_CANDIDATA = [
  { id: 'explorar', rotulo: 'Explorar', icone: 'busca' },
  { id: 'portfolio', rotulo: 'Meu portfólio', icone: 'pasta' },
  { id: 'colaboracoes', rotulo: 'Colaborações', icone: 'grupo' },
  { id: 'salvos', rotulo: 'Salvos', icone: 'salvar' },
]
const ABAS_EMPRESA = [
  { id: 'explorar', rotulo: 'Explorar', icone: 'busca' },
  { id: 'salvos', rotulo: 'Salvos', icone: 'salvar' },
]

/** Área central de Projetos: explorar o portfólio da comunidade, o seu portfólio e as colaborações. */
export function CentralProjetos({ visao = 'candidata' }) {
  const [parametros, setParametros] = useSearchParams()
  const abas = visao === 'empresa' ? ABAS_EMPRESA : ABAS_CANDIDATA
  const aba = abas.some((a) => a.id === parametros.get('aba')) ? parametros.get('aba') : 'explorar'
  const [pendentes, setPendentes] = useState(0)

  useEffect(() => {
    document.title = 'Projetos · BLOOM'
  }, [])

  useEffect(() => {
    if (visao !== 'candidata') return
    lerPainelColaboracao()
      .then((r) => setPendentes(r.convites.length + r.recebidos.length))
      .catch(() => {})
  }, [visao, aba])

  return (
    <div className="flex flex-col gap-6">
      <header className="vidro relative overflow-hidden rounded-[2rem] px-5 py-7 sm:px-8 sm:py-9">
        <Borboleta tamanho={260} className="pointer-events-none absolute -top-10 -right-16 rotate-[-12deg] text-rosa/[0.08] motion-safe:animate-[flutuar_10s_ease-in-out_infinite]" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="sobretitulo">Portfólio da comunidade</p>
            <h1 className="mt-2 font-display text-4xl text-vinho-escuro sm:text-5xl">Projetos</h1>
            <p className="mt-2 max-w-xl text-tinta-2">
              {visao === 'empresa'
                ? 'Conheça o que as integrantes da Bloom constroem: código, dados, design e muito mais.'
                : 'Mostre o que você constrói, descubra projetos de outras integrantes e colabore com elas.'}
            </p>
          </div>
          {visao === 'candidata' && (
            <Botao as={Link} to="/candidata/projetos/criar">
              <Icone nome="mais" tamanho={16} /> Novo projeto
            </Botao>
          )}
        </div>
      </header>

      <nav aria-label="Seções de projetos" className="-mx-1 flex gap-1 overflow-x-auto border-b border-rosa/15 px-1 [scrollbar-width:none]">
        {abas.map((a) => (
          <button
            key={a.id}
            type="button"
            aria-current={aba === a.id ? 'page' : undefined}
            onClick={() => setParametros(a.id === 'explorar' ? {} : { aba: a.id }, { replace: true })}
            className={cn('relative inline-flex h-12 shrink-0 items-center px-2 text-sm', aba === a.id ? 'font-semibold text-tinta' : 'text-tinta-2 hover:text-tinta')}
          >
            <span className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-blush/60">
              <Icone nome={a.icone} tamanho={16} className={aba === a.id ? 'text-rosa' : 'text-suave'} /> {a.rotulo}
              {a.id === 'colaboracoes' && pendentes > 0 && <span className="rounded-full bg-rosa px-1.5 text-[11px] font-bold text-white">{pendentes}</span>}
            </span>
            <span aria-hidden="true" className={cn('absolute inset-x-2 -bottom-px h-[3px] rounded-full bg-[linear-gradient(90deg,var(--color-rosa),var(--color-vinho))] transition-opacity', aba === a.id ? 'opacity-100' : 'opacity-0')} />
          </button>
        ))}
      </nav>

      {aba === 'explorar' && <ExplorarProjetos visao={visao} />}
      {aba === 'salvos' && <ExplorarProjetos visao={visao} salvos />}
      {aba === 'portfolio' && <Portfolio usuariaId="eu" visao="candidata" />}
      {aba === 'colaboracoes' && <PainelColaboracao />}
    </div>
  )
}

function Projetos() {
  return <CentralProjetos visao="candidata" />
}

export default Projetos
