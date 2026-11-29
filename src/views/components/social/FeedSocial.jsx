import { useCallback, useEffect, useRef, useState } from 'react'

import Icone from '../Icone'
import { Borboleta } from '../Logo'
import { ICONE_TIPO } from '../comunidade/tipos'
import Botao from '../ui/Botao'
import { Aviso } from '../ui/Campo'
import Esqueleto from '../ui/Esqueleto'
import { Vazio, VazioDescricao, VazioIcone, VazioTitulo } from '../ui/Vazio'
import CartaoPost from './CartaoPost'
import CartaoVagaFeed from './CartaoVagaFeed'
import Compositor from './Compositor'
import { FaixaEmAlta, FaixaPerfis } from './LateralSocial'
import { MODELOS_CANDIDATA, MODELOS_EMPRESA } from '../../data/modelosPublicacao'
import { TIPOS } from '../../services/comunidade'
import { lerFeedSocial } from '../../services/social'
import { cn } from '../../lib/cn'

const INTERVALO_NOVIDADES = 60 * 1000

// Abas do topo, como "Para você / Seguindo" do X.
const ABAS = {
  candidata: [
    { id: 'todas', rotulo: 'Para você' },
    { id: 'seguindo', rotulo: 'Seguindo' },
    { id: 'vagas', rotulo: 'Vagas' },
  ],
  empresa: [
    { id: 'todas', rotulo: 'Para você' },
    { id: 'integrantes', rotulo: 'Talentos' },
    { id: 'empresas', rotulo: 'Empresas' },
  ],
}

function filtrosDaAba(aba) {
  if (aba === 'seguindo') return { filtro: 'seguindo', origem: '' }
  if (aba === 'vagas') return { filtro: '', origem: 'vaga' }
  if (aba === 'integrantes') return { filtro: '', origem: 'integrante' }
  if (aba === 'empresas') return { filtro: '', origem: 'empresa' }
  return { filtro: '', origem: '' }
}

function EsqueletoPost() {
  return (
    <div className="flex gap-3 px-4 py-5 sm:px-5">
      <Esqueleto className="size-12 shrink-0 rounded-full" />
      <div className="flex flex-1 flex-col gap-2">
        <Esqueleto className="h-3.5 w-48" />
        <Esqueleto className="h-3 w-28" />
        <Esqueleto className="mt-2 h-4 w-full" />
        <Esqueleto className="h-4 w-3/4" />
        <Esqueleto className="mt-2 h-52 w-full rounded-2xl" />
      </div>
    </div>
  )
}

function ItemVaga({ item, visao }) {
  return (
    <div className="animar-entrada px-4 py-4 sm:px-5">
      <p className="mb-2.5 flex items-center gap-2 pl-1 text-xs font-semibold text-suave">
        <Icone nome="maleta" tamanho={14} className="text-rosa" />
        {item.minha ? 'Sua empresa publicou uma vaga' : 'Nova oportunidade na Bloom'}
      </p>
      <CartaoVagaFeed item={item} visao={visao} />
    </div>
  )
}

/**
 * Feed da rede social no formato de linha do tempo (inspirado no X e no Instagram):
 * cabeçalho fixo com abas, caixa de publicação e publicações em sequência, separadas por linhas.
 */
function FeedSocial({ visao, autor }) {
  const empresa = visao === 'empresa'
  const [aba, setAba] = useState('todas')
  const [tipo, setTipo] = useState('')
  const [itens, setItens] = useState(null)
  const [pagina, setPagina] = useState(1)
  const [temMais, setTemMais] = useState(false)
  const [carregandoMais, setCarregandoMais] = useState(false)
  const [erro, setErro] = useState('')
  const [novas, setNovas] = useState(0)
  const topo = useRef(null)
  const fim = useRef(null)

  const consulta = useCallback((extra = {}) => lerFeedSocial({ ...filtrosDaAba(aba), tipo: aba === 'vagas' ? '' : tipo, ...extra }), [aba, tipo])

  const carregar = useCallback(async () => {
    setErro('')
    setItens(null)
    try {
      const r = await consulta()
      setItens(r.itens)
      setTemMais(r.temMais)
      setPagina(1)
    } catch (e) {
      setErro(e.message)
      setItens([])
    }
  }, [consulta])

  useEffect(() => {
    carregar()
  }, [carregar])

  const maisItens = useCallback(async () => {
    if (carregandoMais) return
    setCarregandoMais(true)
    try {
      const r = await consulta({ pagina: pagina + 1 })
      setItens((lista) => {
        const conhecidas = new Set(lista.map((i) => i.ref))
        return [...lista, ...r.itens.filter((i) => !conhecidas.has(i.ref))]
      })
      setTemMais(r.temMais)
      setPagina((p) => p + 1)
    } catch (e) {
      setErro(e.message)
    } finally {
      setCarregandoMais(false)
    }
  }, [consulta, pagina, carregandoMais])

  // Rolagem infinita.
  useEffect(() => {
    const alvo = fim.current
    if (!alvo || !temMais || typeof IntersectionObserver === 'undefined') return undefined
    const observador = new IntersectionObserver(([e]) => e.isIntersecting && maisItens(), { rootMargin: '600px 0px' })
    observador.observe(alvo)
    return () => observador.disconnect()
  }, [temMais, maisItens])

  // Avisa de publicações novas sem recarregar a página.
  useEffect(() => {
    if (!itens) return undefined
    const conhecidas = new Set(itens.map((i) => i.ref))
    const maisRecente = itens.reduce((max, i) => Math.max(max, new Date(i.criadaEm).getTime() || 0), 0)
    const conferir = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const r = await consulta()
        setNovas(r.itens.filter((i) => !i.minha && !conhecidas.has(i.ref) && new Date(i.criadaEm).getTime() >= maisRecente).length)
      } catch {
        // Sem conexão agora: tenta de novo no próximo intervalo.
      }
    }
    const t = setInterval(conferir, INTERVALO_NOVIDADES)
    return () => clearInterval(t)
  }, [itens, consulta])

  function trocarAba(id) {
    setAba(id)
    setNovas(0)
    topo.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function verNovas() {
    setNovas(0)
    carregar()
    topo.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function aoPublicar(p) {
    const { origem } = filtrosDaAba(aba)
    const combina = (!tipo || tipo === p.tipo) && (!origem || origem === p.origem)
    if (combina) setItens((lista) => [p, ...(lista ?? [])])
  }

  const remover = (ref) => setItens((lista) => lista.filter((i) => i.ref !== ref))
  const atualizar = (nova) => setItens((lista) => lista.map((i) => (i.ref === nova.ref ? nova : i)))
  const lista = itens ?? []
  const filtrando = aba !== 'todas' || Boolean(tipo)

  return (
    <div ref={topo} className="scroll-mt-20 overflow-clip rounded-[1.75rem] border border-rosa/10 bg-white/85 shadow-[0_24px_60px_-40px_rgba(94,26,50,0.45)] backdrop-blur-xl">
      {/* Cabeçalho fixo com abas */}
      <div className="sticky top-16 z-20 border-b border-rosa/10 bg-white/80 backdrop-blur-xl">
        <div className="flex items-center justify-between gap-3 px-4 pt-3.5 sm:px-5">
          <h1 className="flex items-center gap-2 font-display text-xl leading-none whitespace-nowrap text-vinho-escuro sm:text-[1.45rem]">
            <Borboleta tamanho={22} className="text-rosa" /> Página inicial
          </h1>
          {aba !== 'vagas' && (
            <label className="relative">
              <span className="sr-only">Filtrar por tipo de publicação</span>
              <select
                value={tipo}
                onChange={(e) => setTipo(e.target.value)}
                className={cn(
                  'h-8 cursor-pointer appearance-none rounded-full border py-0 pr-8 pl-3 text-xs font-semibold transition-colors focus:ring-4 focus:ring-rosa/15 focus:outline-none',
                  tipo ? 'border-rosa/40 bg-blush text-vinho-escuro' : 'border-rosa/15 bg-white/80 text-tinta-2 hover:border-rosa/40'
                )}
              >
                <option value="">Todos os tipos</option>
                {TIPOS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.rotulo}
                  </option>
                ))}
              </select>
              <Icone nome={tipo ? ICONE_TIPO[tipo] : 'filtros'} tamanho={13} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-rosa" />
            </label>
          )}
        </div>
        <div role="tablist" aria-label="O que mostrar no feed" className="mt-2 flex">
          {ABAS[visao].map((a) => {
            const ativa = aba === a.id
            return (
              <button
                key={a.id}
                type="button"
                role="tab"
                aria-selected={ativa}
                onClick={() => trocarAba(a.id)}
                className={cn('relative flex-1 py-3 text-sm font-semibold transition-colors duration-300 hover:bg-blush/40', ativa ? 'text-vinho-escuro' : 'text-suave hover:text-tinta-2')}
              >
                {a.rotulo}
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute bottom-0 left-1/2 h-[3px] -translate-x-1/2 rounded-full bg-[linear-gradient(90deg,var(--color-rosa),var(--color-vinho))] transition-[width,opacity] duration-500 ease-(--ease-bloom)',
                    ativa ? 'w-14 opacity-100' : 'w-0 opacity-0'
                  )}
                />
              </button>
            )
          })}
        </div>
      </div>

      <div className="border-b border-rosa/10">
        <Compositor autor={autor} comoEmpresa={empresa} modelos={empresa ? MODELOS_EMPRESA : MODELOS_CANDIDATA} aoPublicar={aoPublicar} />
      </div>

      {/* No celular e no tablet, a lateral vira faixas no topo do feed */}
      <div className="lg:hidden">
        <FaixaPerfis visao={visao} />
        <FaixaEmAlta visao={visao} />
      </div>

      {novas > 0 && (
        <div className="sticky top-[9.5rem] z-10 flex h-0 justify-center">
          <button
            type="button"
            onClick={verNovas}
            className="mt-3 inline-flex h-fit animate-[surgir_.35s_var(--ease-bloom)_both] items-center gap-2 rounded-full bg-[linear-gradient(120deg,var(--color-rosa),var(--color-vinho))] px-4 py-2 text-sm font-semibold text-white shadow-[0_14px_30px_-14px_rgba(94,26,50,0.9)] transition-transform hover:-translate-y-0.5"
          >
            <Icone nome="seta" tamanho={15} className="-rotate-90" />
            {novas === 1 ? '1 publicação nova' : `${novas} publicações novas`}
          </button>
        </div>
      )}

      {erro && (
        <Aviso tipo="erro" className="m-4">
          {erro}{' '}
          <button type="button" className="font-semibold underline underline-offset-4" onClick={carregar}>
            Tentar de novo
          </button>
        </Aviso>
      )}

      <div className="divide-y divide-rosa/10" aria-busy={itens === null}>
        {itens === null ? (
          [0, 1, 2].map((i) => <EsqueletoPost key={i} />)
        ) : lista.length === 0 ? (
          !erro && (
            <div className="p-4 sm:p-6">
              <Vazio>
                <VazioIcone>
                  <Icone nome={aba === 'vagas' ? 'maleta' : 'mensagem'} />
                </VazioIcone>
                <VazioTitulo>{filtrando ? 'Nada por aqui ainda' : 'O feed ainda está vazio'}</VazioTitulo>
                <VazioDescricao>
                  {aba === 'seguindo'
                    ? 'Siga outras integrantes para ver as publicações delas aqui.'
                    : filtrando
                      ? 'Tente outra aba ou outro tipo de publicação.'
                      : 'Seja a primeira a compartilhar um projeto, uma conquista ou uma dica.'}
                </VazioDescricao>
                {filtrando && (
                  <Botao
                    variante="secundario"
                    onClick={() => {
                      setTipo('')
                      setAba('todas')
                    }}
                  >
                    Voltar para Para você
                  </Botao>
                )}
              </Vazio>
            </div>
          )
        ) : (
          lista.map((item) =>
            item.origem === 'vaga' ? (
              <ItemVaga key={item.ref} item={item} visao={visao} />
            ) : (
              <CartaoPost key={item.ref} variante="linha" publicacao={item} aoExcluir={(_, ref) => remover(ref)} aoAtualizar={atualizar} />
            )
          )
        )}
      </div>

      <div ref={fim} aria-hidden="true" />
      {temMais && (
        <div className="flex justify-center border-t border-rosa/10 p-4">
          <Botao variante="secundario" onClick={maisItens} disabled={carregandoMais}>
            {carregandoMais ? 'Carregando…' : 'Ver mais'}
          </Botao>
        </div>
      )}
      {itens !== null && lista.length > 0 && !temMais && (
        <p className="flex items-center justify-center gap-2 border-t border-rosa/10 py-6 text-sm text-suave">
          <Borboleta tamanho={18} className="text-rosa" /> Você viu tudo por aqui.
        </p>
      )}
    </div>
  )
}

export default FeedSocial
