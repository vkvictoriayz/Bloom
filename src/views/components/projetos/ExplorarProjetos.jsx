import { useEffect, useState } from 'react'

import Icone from '../Icone'
import Botao from '../ui/Botao'
import CampoBusca from '../ui/CampoBusca'
import { Aviso } from '../ui/Campo'
import Esqueleto from '../ui/Esqueleto'
import { Vazio, VazioDescricao, VazioIcone, VazioTitulo } from '../ui/Vazio'
import { BadgeTecnologia, CartaoProjeto, ICONE_CATEGORIA } from './Elementos'
import { explorarProjetos } from '../../services/projetosApi'
import { cn } from '../../lib/cn'

const ORDENS = [
  { id: 'recentes', rotulo: 'Recentes', icone: 'relogio' },
  { id: 'populares', rotulo: 'Populares', icone: 'coracao' },
  { id: 'atualizados', rotulo: 'Atualizados', icone: 'editar' },
]

/** Exploração de projetos (como a exploração de repositórios do GitHub). */
function ExplorarProjetos({ visao = 'candidata', salvos = false }) {
  const [termo, setTermo] = useState('')
  const [busca, setBusca] = useState('')
  const [tecnologia, setTecnologia] = useState('')
  const [categoria, setCategoria] = useState('')
  const [ordem, setOrdem] = useState('recentes')
  const [pagina, setPagina] = useState(1)
  const [estado, setEstado] = useState({ dados: null, erro: '' })
  const [lista, setLista] = useState([])
  const [todasTecnologias, setTodasTecnologias] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setBusca(termo.trim()), 350)
    return () => clearTimeout(t)
  }, [termo])

  useEffect(() => {
    setPagina(1)
  }, [busca, tecnologia, categoria, ordem, salvos])

  useEffect(() => {
    let ativo = true
    explorarProjetos({ busca, tecnologia, categoria, ordem, salvos: salvos ? '1' : '', pagina: pagina > 1 ? pagina : '' })
      .then((r) => {
        if (!ativo) return
        setEstado({ dados: r, erro: '' })
        setLista((atual) => (pagina === 1 ? r.projetos : [...atual, ...r.projetos.filter((p) => !atual.some((a) => a.id === p.id))]))
      })
      .catch((e) => ativo && setEstado({ dados: null, erro: e.message }))
    return () => {
      ativo = false
    }
  }, [busca, tecnologia, categoria, ordem, salvos, pagina])

  const dados = estado.dados
  const filtrando = Boolean(busca || tecnologia || categoria)
  const mostrarDestaque = !salvos && !filtrando && pagina === 1 && dados?.destaque?.length > 0
  const tecnologias = dados?.facetas?.tecnologias ?? []

  return (
    <div className="flex flex-col gap-6">
      {!salvos && (
        <CampoBusca grande valor={termo} aoMudar={setTermo} aoEnviar={(v) => setBusca(v)} placeholder="Busque por nome, tecnologia, categoria ou autora" rotulo="Buscar projetos" rotuloBotao="Buscar" />
      )}

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label="Ordenar projetos" className="flex rounded-full border border-rosa/15 bg-white/70 p-1">
            {ORDENS.map((o) => (
              <button key={o.id} type="button" role="tab" aria-selected={ordem === o.id} onClick={() => setOrdem(o.id)} className={cn('inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors', ordem === o.id ? 'bg-vinho text-white' : 'text-tinta-2 hover:text-vinho-escuro')}>
                <Icone nome={o.icone} tamanho={14} /> {o.rotulo}
              </button>
            ))}
          </div>
          {dados && (
            <p className="text-sm text-tinta-2" aria-live="polite">
              <strong className="text-tinta">{dados.total}</strong> {dados.total === 1 ? 'projeto' : 'projetos'}
              {filtrando && (
                <button
                  type="button"
                  onClick={() => {
                    setTermo('')
                    setBusca('')
                    setTecnologia('')
                    setCategoria('')
                  }}
                  className="ml-3 inline-flex items-center gap-1 font-semibold text-rosa hover:text-vinho"
                >
                  <Icone nome="fechar" tamanho={12} /> Limpar filtros
                </button>
              )}
            </p>
          )}
        </div>

        {dados && (
          <>
            <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]" role="group" aria-label="Categorias">
              {dados.facetas.categorias
                .filter((c) => c.total > 0 || c.nome === categoria)
                .map((c) => (
                  <button
                    key={c.nome}
                    type="button"
                    aria-pressed={categoria === c.nome}
                    onClick={() => setCategoria((v) => (v === c.nome ? '' : c.nome))}
                    className={cn(
                      'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold transition-[background-color,color,border-color] duration-300',
                      categoria === c.nome ? 'border-transparent bg-[linear-gradient(120deg,var(--color-rosa),var(--color-vinho))] text-white' : 'border-rosa/15 bg-white/70 text-tinta-2 hover:border-rosa/40'
                    )}
                  >
                    <Icone nome={ICONE_CATEGORIA[c.nome] ?? 'pasta'} tamanho={14} /> {c.nome}
                    <span className={cn('text-xs tabular-nums', categoria === c.nome ? 'text-white/80' : 'text-suave')}>{c.total}</span>
                  </button>
                ))}
            </div>
            {tecnologias.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Tecnologias">
                <span className="mr-1 text-xs font-bold text-suave">Tecnologias:</span>
                {(todasTecnologias ? tecnologias : tecnologias.slice(0, 10)).map((t) => (
                  <BadgeTecnologia key={t.nome} nome={t.nome} ativo={tecnologia === t.nome} onClick={() => setTecnologia((v) => (v === t.nome ? '' : t.nome))} />
                ))}
                {tecnologias.length > 10 && (
                  <button type="button" onClick={() => setTodasTecnologias((v) => !v)} className="text-xs font-semibold text-rosa hover:text-vinho">
                    {todasTecnologias ? 'menos' : `+${tecnologias.length - 10}`}
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {estado.erro && <Aviso tipo="erro">{estado.erro}</Aviso>}

      {mostrarDestaque && (
        <section aria-labelledby="titulo-destaque">
          <h2 id="titulo-destaque" className="mb-3 flex items-center gap-2 font-display text-2xl text-vinho-escuro">
            <Icone nome="estrela" tamanho={20} className="text-rosa" /> Em destaque
          </h2>
          <ul className="animar-lista grid gap-4 lg:grid-cols-3">
            {dados.destaque.map((p) => (
              <li key={p.id}>
                <CartaoProjeto projeto={p} visao={visao} destaque />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="titulo-lista-projetos">
        {!salvos && (
          <h2 id="titulo-lista-projetos" className="mb-3 font-display text-2xl text-vinho-escuro">
            {filtrando ? 'Resultados' : ordem === 'populares' ? 'Projetos populares' : ordem === 'atualizados' ? 'Atualizados recentemente' : 'Projetos recentes'}
          </h2>
        )}
        {!dados && !estado.erro ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Esqueleto key={i} className="h-80 rounded-3xl" />
            ))}
          </div>
        ) : lista.length === 0 ? (
          <Vazio>
            <VazioIcone>
              <Icone nome={salvos ? 'salvar' : 'pasta'} />
            </VazioIcone>
            <VazioTitulo>{salvos ? 'Nenhum projeto salvo' : filtrando ? 'Nada com esses filtros' : 'Ainda não há projetos'}</VazioTitulo>
            <VazioDescricao>{salvos ? 'Use o marcador de um projeto para guardá-lo aqui.' : filtrando ? 'Tente outro termo, tecnologia ou categoria.' : 'Os projetos das integrantes aparecem aqui assim que forem publicados.'}</VazioDescricao>
          </Vazio>
        ) : (
          <ul className="animar-lista grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {lista.map((p) => (
              <li key={p.id}>
                <CartaoProjeto projeto={p} visao={visao} />
              </li>
            ))}
          </ul>
        )}
        {dados?.temMais && (
          <div className="mt-6 flex justify-center">
            <Botao variante="secundario" onClick={() => setPagina((p) => p + 1)}>
              Ver mais projetos
            </Botao>
          </div>
        )}
      </section>
    </div>
  )
}

export default ExplorarProjetos
