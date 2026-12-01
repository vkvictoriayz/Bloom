import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'

import Icone from '../../components/Icone'
import { Borboleta } from '../../components/Logo'
import Avatar from '../../components/comunidade/Avatar'
import JanelaConversa from '../../components/direct/JanelaConversa'
import { temaPorId } from '../../components/direct/temas'
import Botao from '../../components/ui/Botao'
import { Aviso } from '../../components/ui/Campo'
import Esqueleto from '../../components/ui/Esqueleto'
import { useSessao } from '../../hooks/useSessao'
import { lerPerfis, tempoRelativo } from '../../services/comunidade'
import { abrirComCandidata, listarConversasDirect, ouvirTempoReal } from '../../services/direct'
import { listarCandidaturasEmpresa, listarTalentos } from '../../services/empresa'
import { listarCandidaturasServidor } from '../../services/vagasApi'
import { abrirConversa } from '../../services/recursos'
import { cn } from '../../lib/cn'

const ehRef = (v) => /^[dc]\d+$/.test(String(v ?? ''))

/* ------------------------------------------------------------------ nova mensagem */

function NovaMensagem({ empresa, base, aoFechar }) {
  const navigate = useNavigate()
  const [busca, setBusca] = useState('')
  const [lista, setLista] = useState(null)
  const [erro, setErro] = useState('')
  const [abrindo, setAbrindo] = useState(null)
  const campo = useRef(null)

  useEffect(() => {
    campo.current?.focus()
    const esc = (e) => e.key === 'Escape' && aoFechar()
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [aoFechar])

  useEffect(() => {
    let ativo = true
    const espera = setTimeout(async () => {
      try {
        if (empresa) {
          // Empresas falam com as candidatas das suas vagas e com qualquer talento de perfil público.
          const alvo = busca.trim().toLowerCase()
          const [r, t] = await Promise.all([listarCandidaturasEmpresa().catch(() => ({ candidaturas: [] })), listarTalentos({ busca: busca.trim() })])
          const vistas = new Set()
          const candidatas = (r.candidaturas ?? [])
            .filter((c) => !alvo || `${c.candidata.nome} ${c.vaga.titulo}`.toLowerCase().includes(alvo))
            .slice(0, 20)
            .map((c) => {
              vistas.add(String(c.candidata.id))
              return { chave: `c${c.id}`, candidaturaId: c.id, nome: c.candidata.nome, foto: c.candidata.foto, detalhe: `${c.vaga.titulo} · ${c.status}`, grupo: 'candidaturas' }
            })
          const talentos = (t.talentos ?? [])
            .filter((p) => !vistas.has(String(p.id)))
            .slice(0, 30)
            .map((p) => ({ chave: `u${p.id}`, id: p.id, nome: p.nome, foto: p.foto, detalhe: p.area || 'Integrante da Bloom', grupo: 'talentos' }))
          if (ativo) setLista([...candidatas, ...talentos])
        } else {
          // Candidatas falam com empresas pelas candidaturas; com integrantes, pelo perfil.
          const alvo = busca.trim().toLowerCase()
          const [r, candidaturas] = await Promise.all([lerPerfis({ busca: busca.trim() }), listarCandidaturasServidor().catch(() => [])])
          const vistas = new Set()
          const empresas = candidaturas
            .filter((c) => c.dadosEmpresa && (!alvo || `${c.empresa} ${c.cargo}`.toLowerCase().includes(alvo)))
            .filter((c) => !vistas.has(c.idServidor) && vistas.add(c.idServidor))
            .slice(0, 20)
            .map((c) => ({ chave: `c${c.idServidor}`, candidaturaId: c.idServidor, nome: c.empresa, foto: c.dadosEmpresa.logo || c.dadosEmpresa.foto, detalhe: c.cargo, empresa: true }))
          const pessoas = r.perfis.slice(0, 20).map((p) => ({ chave: `u${p.id}`, id: p.id, nome: p.nome, foto: p.foto, detalhe: p.area || 'Integrante da Bloom', seguindo: p.seguindo }))
          if (ativo) setLista([...empresas, ...pessoas])
        }
      } catch (e) {
        if (ativo) setErro(e.message)
      }
    }, busca ? 250 : 0)
    return () => {
      ativo = false
      clearTimeout(espera)
    }
  }, [busca, empresa])

  async function abrir(item) {
    setAbrindo(item.chave)
    setErro('')
    try {
      if (item.candidaturaId) {
        const r = await abrirConversa(item.candidaturaId)
        navigate(`${base}/c${r.conversa.id}${empresa ? '' : '?aba=empresas'}`)
      } else {
        const r = await abrirComCandidata(item.id)
        navigate(`${base}/${r.conversa.ref}${empresa ? '' : '?aba=candidatas'}`)
      }
      aoFechar()
    } catch (e) {
      setErro(e.message)
      setAbrindo(null)
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-vinho-escuro/30 backdrop-blur-[3px] sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && aoFechar()}>
      <div role="dialog" aria-modal="true" aria-labelledby="titulo-nova-mensagem" className="flex max-h-[85dvh] w-full max-w-md animate-[subirModal_.28s_cubic-bezier(.2,.8,.2,1)] flex-col overflow-hidden rounded-t-3xl border border-rosa/15 bg-white shadow-2xl sm:rounded-3xl">
        <header className="relative flex h-14 items-center justify-center border-b border-rosa/10">
          <h2 id="titulo-nova-mensagem" className="font-bold text-tinta">
            Nova mensagem
          </h2>
          <button type="button" onClick={aoFechar} aria-label="Fechar" className="absolute right-3 grid size-9 place-items-center rounded-full text-tinta-2 hover:bg-blush">
            <Icone nome="fechar" tamanho={18} />
          </button>
        </header>
        <label className="flex items-center gap-3 border-b border-rosa/10 px-4 py-2.5">
          <span className="font-semibold text-tinta">Para:</span>
          <input ref={campo} value={busca} onChange={(e) => setBusca(e.target.value)} placeholder={empresa ? 'Buscar candidata por nome, área ou vaga…' : 'Buscar empresa, vaga ou integrante…'} className="h-9 flex-1 border-0 bg-transparent text-sm focus:ring-0 focus:outline-none" />
        </label>
        {erro && <Aviso tipo="erro" className="m-3">{erro}</Aviso>}
        <ul className="min-h-0 flex-1 overflow-y-auto py-2">
          {lista === null ? (
            [0, 1, 2].map((i) => (
              <li key={i} className="flex items-center gap-3 px-4 py-2">
                <Esqueleto className="size-11 rounded-full" />
                <Esqueleto className="h-4 w-40" />
              </li>
            ))
          ) : lista.length === 0 ? (
            <li className="px-4 py-3 text-sm text-suave">{empresa ? 'Nenhuma candidata encontrada com esse nome.' : 'Nenhuma empresa ou integrante encontrada.'}</li>
          ) : (
            lista.map((item, i) => (
              <li key={item.chave}>
                {empresa && (i === 0 || lista[i - 1].grupo !== item.grupo) && (
                  <p className="flex items-center gap-1.5 px-4 pt-3 pb-1.5 text-xs font-bold text-tinta-2">
                    <Icone nome={item.grupo === 'candidaturas' ? 'maleta' : 'grupo'} tamanho={13} className="text-rosa" />
                    {item.grupo === 'candidaturas' ? 'Candidatas das suas vagas' : busca ? 'Candidatas da Bloom' : 'Talentos da Bloom'}
                  </p>
                )}
                {!empresa && (i === 0 || lista[i - 1].empresa !== item.empresa) && (
                  <p className="flex items-center gap-1.5 px-4 pt-3 pb-1.5 text-xs font-bold text-tinta-2">
                    <Icone nome={item.empresa ? 'predio' : 'grupo'} tamanho={13} className="text-rosa" />
                    {item.empresa ? 'Empresas das suas candidaturas' : busca ? 'Integrantes' : 'Sugestões de integrantes'}
                  </p>
                )}
                <button type="button" onClick={() => abrir(item)} disabled={Boolean(abrindo)} className="flex w-full items-center gap-3 px-4 py-2 text-left transition-colors hover:bg-blush/40 disabled:opacity-60">
                  <Avatar nome={item.nome} foto={item.foto} tamanho="md" className={item.empresa ? 'rounded-xl' : undefined} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-tinta">{item.nome}</span>
                    <span className="block truncate text-xs text-suave">{item.detalhe}</span>
                  </span>
                  {abrindo === item.chave ? <span className="text-xs text-suave">Abrindo…</span> : <Icone nome="mensagem" tamanho={18} className="text-rosa" />}
                </button>
              </li>
            ))
          )}
        </ul>
        {empresa && <p className="border-t border-rosa/10 px-4 py-2.5 text-[11px] text-suave">Você pode conversar com as candidatas das suas vagas e com qualquer integrante de perfil público da Bloom.</p>}
        {!empresa && <p className="border-t border-rosa/10 px-4 py-2.5 text-[11px] text-suave">Você conversa com as empresas das vagas em que se candidatou. Integrantes que não seguem você recebem sua mensagem como solicitação.</p>}
      </div>
    </div>,
    document.body
  )
}

/* ------------------------------------------------------------------ lista */

/**
 * Para empresas: ao pesquisar na lista de conversas, mostra também as candidatas da Bloom
 * com quem ainda não há conversa, para começar uma direto dali.
 */
function CandidatasParaConversar({ termo, base, nomesNaLista }) {
  const navigate = useNavigate()
  const [pessoas, setPessoas] = useState(null)
  const [abrindo, setAbrindo] = useState(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true
    const jaNaLista = new Set(nomesNaLista ? nomesNaLista.split('|') : [])
    const espera = setTimeout(() => {
      listarTalentos({ busca: termo })
        .then((r) => ativo && setPessoas((r.talentos ?? []).filter((p) => !jaNaLista.has(p.nome)).slice(0, 8)))
        .catch((e) => ativo && (setErro(e.message), setPessoas([])))
    }, 250)
    return () => {
      ativo = false
      clearTimeout(espera)
    }
  }, [termo, nomesNaLista])

  async function abrir(p) {
    setAbrindo(p.id)
    setErro('')
    try {
      const r = await abrirComCandidata(p.id)
      navigate(`${base}/${r.conversa.ref}`)
    } catch (e) {
      setErro(e.message)
    } finally {
      setAbrindo(null)
    }
  }

  if (pessoas !== null && pessoas.length === 0 && !erro) return null
  return (
    <div className="mt-2 border-t border-rosa/10 pt-2">
      <p className="flex items-center gap-1.5 px-3 pt-1 pb-1.5 text-xs font-bold text-tinta-2">
        <Icone nome="grupo" tamanho={13} className="text-rosa" /> Começar conversa com
      </p>
      {erro && <Aviso tipo="erro" className="mx-2 mb-2">{erro}</Aviso>}
      {pessoas === null ? (
        <div className="flex items-center gap-3 px-3 py-2">
          <Esqueleto className="size-11 rounded-full" />
          <Esqueleto className="h-4 w-36" />
        </div>
      ) : (
        <ul>
          {pessoas.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => abrir(p)} disabled={abrindo !== null} className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left transition-colors hover:bg-blush/40 disabled:opacity-60">
                <Avatar nome={p.nome} foto={p.foto} tamanho="md" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-tinta">{p.nome}</span>
                  <span className="block truncate text-xs text-suave">{p.area || 'Integrante da Bloom'}</span>
                </span>
                {abrindo === p.id ? <span className="text-xs text-suave">Abrindo…</span> : <Icone nome="mensagem" tamanho={18} className="text-rosa" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function ItemConversa({ c, ativa, base, sufixo = '', digitando }) {
  const tema = temaPorId(c.tema)
  const naoLida = c.naoLidas > 0
  return (
    <li>
      <Link
        to={`${base}/${c.ref}${sufixo}`}
        aria-current={ativa ? 'page' : undefined}
        className={cn('group relative flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors', ativa ? 'bg-blush/70' : 'hover:bg-blush/35')}
      >
        <span className="relative shrink-0">
          <Avatar nome={c.participante.nome} foto={c.participante.foto} tamanho="lg" className={cn('size-14 text-base', c.participante.tipo === 'empresa' && 'rounded-2xl')} />
          {c.presenca?.online && <span className="absolute right-0.5 bottom-0.5 size-3.5 rounded-full bg-sucesso ring-[3px] ring-white" aria-label="online" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className={cn('truncate text-[15px]', naoLida ? 'font-bold text-tinta' : 'font-medium text-tinta')}>{c.participante.nome}</span>
            {c.participante.tipo === 'empresa' && <span className="shrink-0 rounded-full bg-blush px-1.5 text-[9px] font-bold text-vinho uppercase">Empresa</span>}
            {c.fixada && <Icone nome="estrela" tamanho={12} className="shrink-0 text-rosa" />}
            {c.silenciada && <Icone nome="sino" tamanho={12} className="shrink-0 text-suave" />}
          </span>
          <span className={cn('flex min-w-0 items-center gap-1 text-[13px]', naoLida ? 'font-semibold text-tinta' : 'text-suave')}>
            {digitando ? (
              <span className="font-semibold" style={{ color: tema.destaque }}>
                digitando…
              </span>
            ) : (
              <>
                <span className="truncate">{c.ultimaMinha && c.ultimaStatus === 'vista' ? 'Visto' : c.ultimaMensagem}</span>
                <span className="shrink-0">· {tempoRelativo(c.ultimaEm).replace('há ', '')}</span>
              </>
            )}
          </span>
          {c.vaga && <span className="block truncate text-[11px] text-rosa">{c.vaga}</span>}
        </span>
        {naoLida && <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundImage: tema.balao }} aria-label={`${c.naoLidas} não lidas`} />}
      </Link>
    </li>
  )
}

/* ------------------------------------------------------------------ página */

// Abas da candidata: conversas com outras integrantes, com empresas e solicitações (pedidos ainda não aceitos).
const ABAS_MENSAGENS = [
  { id: 'candidatas', rotulo: 'Candidatas', icone: 'grupo', tipo: 'candidatas' },
  { id: 'empresas', rotulo: 'Empresas', icone: 'predio', tipo: 'empresa' },
  { id: 'solicitacoes', rotulo: 'Solicitações', icone: 'email' },
]

const DESCRICAO_ABA = {
  candidatas: 'Conversas com outras integrantes da Bloom.',
  empresas: 'Conversas com as empresas das suas candidaturas.',
  solicitacoes: 'Mensagens de quem ainda não tem conversa aceita com você. Ninguém sabe que você viu até você aceitar.',
}

const VAZIO_ABA = {
  candidatas: 'Nenhuma conversa com outras integrantes ainda.',
  empresas: 'Quando uma empresa falar com você sobre uma candidatura, a conversa aparece aqui.',
  solicitacoes: 'Nenhuma solicitação de mensagem.',
}

/** Aba aberta: a do endereço (?aba=), o formato antigo (?caixa=solicitacoes) ou deduzida da conversa aberta. */
function abaInicial(parametros, ref) {
  const pedida = parametros.get('aba')
  if (ABAS_MENSAGENS.some((a) => a.id === pedida)) return pedida
  if (parametros.get('caixa') === 'solicitacoes') return 'solicitacoes'
  return ref?.startsWith('c') ? 'empresas' : 'candidatas'
}

export function Mensagens({ base = '/candidata/mensagens' }) {
  const { id } = useParams()
  const ref = ehRef(id) ? id : null
  const navigate = useNavigate()
  const [parametros, setParametros] = useSearchParams()
  const empresa = base.startsWith('/empresa')
  const aba = empresa ? 'candidatas' : abaInicial(parametros, ref)
  const sufixo = empresa ? '' : `?aba=${aba}`
  const sessao = useSessao()
  // "principal" traz as conversas aceitas (candidatas + empresas); "pedidos" é a caixa de solicitações.
  const [dados, setDados] = useState({ principal: null, pedidos: null, solicitacoes: 0 })
  const [erro, setErro] = useState('')
  const [busca, setBusca] = useState('')
  const [nova, setNova] = useState(false)
  const [digitando, setDigitando] = useState({})

  useEffect(() => {
    document.title = 'Mensagens · BLOOM'
  }, [])

  const verPedidos = aba === 'solicitacoes'
  const recarregar = useCallback(async () => {
    try {
      const [principal, pedidos] = await Promise.all([listarConversasDirect('principal'), verPedidos ? listarConversasDirect('solicitacoes') : null])
      setDados((d) => ({ principal: principal.conversas, pedidos: pedidos ? pedidos.conversas : d.pedidos, solicitacoes: pedidos ? pedidos.conversas.length : principal.solicitacoes }))
      setErro('')
    } catch (e) {
      setErro(e.message)
    }
  }, [verPedidos])

  useEffect(() => {
    recarregar()
  }, [recarregar])

  // A lista acompanha os eventos em tempo real (sem perguntar ao servidor de tempos em tempos).
  const espera = useRef(null)
  const recarregarLogo = useCallback(() => {
    clearTimeout(espera.current)
    espera.current = setTimeout(recarregar, 250)
  }, [recarregar])

  useEffect(
    () =>
      ouvirTempoReal(['mensagem', 'lida', 'conversa', 'apagada', 'presenca', 'digitando'], (d, tipo) => {
        if (tipo === 'presenca') {
          const atualizar = (lista) =>
            lista?.map((c) =>
              c.participante.tipo === d.conta.tipo && c.participante.id === d.conta.id ? { ...c, presenca: d.oculta ? { visivel: false } : { visivel: true, online: d.online, ultimoAcesso: d.ultimoAcesso } } : c
            )
          setDados((x) => ({ ...x, principal: atualizar(x.principal), pedidos: atualizar(x.pedidos) }))
          return
        }
        if (tipo === 'digitando') {
          setDigitando((x) => ({ ...x, [d.conversa]: Date.now() + 4500 }))
          setTimeout(() => setDigitando((x) => ({ ...x })), 4600)
          return
        }
        if (tipo === 'mensagem') setDigitando((x) => ({ ...x, [d.conversa]: 0 }))
        recarregarLogo()
      }),
    [recarregarLogo]
  )

  function trocarAba(nova) {
    setParametros({ aba: nova }, { replace: true })
  }

  // Conversas e não lidas de cada aba.
  const principal = dados.principal ?? []
  const daAba = (a) => (a.id === 'solicitacoes' ? dados.pedidos : dados.principal && principal.filter((c) => c.tipo === a.tipo))
  const contagem = {
    candidatas: principal.filter((c) => c.tipo === 'candidatas' && c.naoLidas > 0).length,
    empresas: principal.filter((c) => c.tipo === 'empresa' && c.naoLidas > 0).length,
    solicitacoes: dados.solicitacoes,
  }
  const conversas = empresa ? dados.principal : daAba(ABAS_MENSAGENS.find((a) => a.id === aba))

  // Pesquisando, a busca vale para todas as abas (assim dá para achar uma empresa estando em "Candidatas").
  const termo = busca.trim().toLowerCase()
  const buscarEmTudo = Boolean(termo) && !empresa
  const fonte = buscarEmTudo ? [...principal, ...(dados.pedidos ?? [])] : conversas
  const lista = (fonte ?? [])
    .filter((c, i, todas) => todas.findIndex((x) => x.ref === c.ref) === i)
    .filter((c) => !termo || `${c.participante.nome} ${c.vaga ?? ''}`.toLowerCase().includes(termo))
  const nome = sessao?.usuario?.nome ?? ''
  const agora = Date.now()
  // Chave estável: só refaz a busca de candidatas quando os nomes da lista mudam de fato.
  const chaveNomes = lista.map((c) => c.participante.nome).join('|')

  return (
    <div className="-mx-4 -my-8 sm:-mx-6 lg:-mx-10 lg:-my-10">
      <h1 className="sr-only">Mensagens</h1>
      <div className="flex h-[calc(100dvh-4rem)] overflow-hidden border-rosa/10 bg-white lg:m-6 lg:h-[calc(100dvh-7rem)] lg:rounded-[1.75rem] lg:border lg:shadow-[0_24px_60px_-40px_rgba(94,26,50,0.45)]">
        {/* Lista de conversas */}
        <section aria-label="Conversas" className={cn('flex w-full shrink-0 flex-col border-rosa/10 md:w-[340px] md:border-r lg:w-[380px]', ref && 'hidden md:flex')}>
          <header className="flex h-[4.5rem] shrink-0 items-center justify-between px-5">
            <span className="flex min-w-0 items-center gap-2">
              <Borboleta tamanho={22} className="shrink-0 text-rosa" />
              <span className="truncate font-display text-xl text-vinho-escuro">{nome || 'Mensagens'}</span>
            </span>
            <button type="button" onClick={() => setNova(true)} aria-label="Nova mensagem" title="Nova mensagem" className="grid size-10 place-items-center rounded-full text-tinta transition-colors hover:bg-blush hover:text-vinho">
              <Icone nome="editar" tamanho={21} />
            </button>
          </header>
          <div className="px-4 pb-2">
            <label className="relative block">
              <span className="sr-only">Pesquisar conversas</span>
              <Icone nome="busca" tamanho={16} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-suave" />
              <input
                type="search"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder={empresa ? 'Pesquisar candidata, área ou vaga' : 'Pesquisar empresa, vaga ou integrante'}
                className="h-10 w-full rounded-full border border-transparent bg-blush/40 pr-4 pl-10 text-sm text-tinta placeholder:text-suave transition-colors focus:border-rosa/40 focus:bg-white focus:ring-4 focus:ring-rosa/10 focus:outline-none"
              />
            </label>
          </div>
          {!empresa && (
            <div role="tablist" aria-label="Tipos de conversa" className="flex border-b border-rosa/10 px-2">
              {ABAS_MENSAGENS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  role="tab"
                  aria-selected={aba === a.id}
                  onClick={() => trocarAba(a.id)}
                  className={cn('relative flex min-w-0 flex-1 items-center justify-center gap-1.5 py-3 text-[13px] font-semibold transition-colors', aba === a.id ? 'text-tinta' : 'text-suave hover:text-tinta-2')}
                >
                  <Icone nome={a.icone} tamanho={15} className={cn('shrink-0', aba === a.id ? 'text-rosa' : '')} />
                  <span className="truncate">{a.rotulo}</span>
                  {contagem[a.id] > 0 && (
                    <span className="shrink-0 rounded-full bg-rosa px-1.5 text-[11px] text-white" aria-label={a.id === 'solicitacoes' ? `${contagem[a.id]} solicitações` : `${contagem[a.id]} com mensagens não lidas`}>
                      {contagem[a.id]}
                    </span>
                  )}
                  <span aria-hidden="true" className={cn('absolute inset-x-3 bottom-0 h-[2px] rounded-full bg-[linear-gradient(90deg,var(--color-rosa),var(--color-vinho))] transition-opacity', aba === a.id ? 'opacity-100' : 'opacity-0')} />
                </button>
              ))}
            </div>
          )}
          {erro && <Aviso tipo="erro" className="m-3">{erro}</Aviso>}
          <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
            {!empresa && <p className="px-3 pb-2 text-xs leading-relaxed text-suave">{buscarEmTudo ? 'Resultados em todas as conversas.' : DESCRICAO_ABA[aba]}</p>}
            {fonte === null ? (
              [0, 1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3 px-3 py-2.5">
                  <Esqueleto className="size-14 shrink-0 rounded-full" />
                  <div className="flex flex-1 flex-col gap-2">
                    <Esqueleto className="h-3.5 w-36" />
                    <Esqueleto className="h-3 w-48" />
                  </div>
                </div>
              ))
            ) : lista.length === 0 ? (
              <div className="px-4 py-10 text-center text-sm text-suave">
                <p>{termo ? 'Nenhuma conversa com esse nome.' : empresa ? 'Nenhuma conversa ainda. Pesquise uma candidata acima ou toque em "Enviar mensagem".' : VAZIO_ABA[aba]}</p>
                {(termo || aba === 'empresas') && !empresa && (
                  <button type="button" onClick={() => setNova(true)} className="mt-3 font-semibold text-rosa hover:text-vinho">
                    {aba === 'empresas' && !termo ? 'Falar com uma empresa' : 'Começar uma conversa nova'}
                  </button>
                )}
              </div>
            ) : (
              <ul className="flex flex-col">
                {lista.map((c) => (
                  <ItemConversa key={c.ref} c={c} ativa={c.ref === ref} base={base} sufixo={sufixo} digitando={(digitando[c.ref] ?? 0) > agora} />
                ))}
              </ul>
            )}
            {empresa && termo && fonte !== null && <CandidatasParaConversar termo={busca.trim()} base={base} nomesNaLista={chaveNomes} />}
          </div>
        </section>

        {/* Conversa aberta */}
        <section aria-label="Conversa" className={cn('min-w-0 flex-1', ref ? 'flex' : 'hidden md:flex')}>
          {ref ? (
            <JanelaConversa key={ref} conversaRef={ref} base={base} aoMudarLista={recarregarLogo} aoVoltar={() => navigate(`${base}${sufixo}`)} />
          ) : (
            <div className="relative grid flex-1 place-items-center overflow-hidden bg-[radial-gradient(ellipse_70%_60%_at_50%_40%,rgba(244,228,233,0.8),transparent_70%)] p-8 text-center">
              <Borboleta tamanho={340} className="pointer-events-none absolute -right-16 -bottom-20 rotate-[-14deg] text-rosa/[0.05]" />
              <div className="relative flex flex-col items-center">
                <span className="grid size-24 place-items-center rounded-full border-2 border-tinta text-tinta">
                  <Icone nome="mensagem" tamanho={42} />
                </span>
                <p className="mt-4 font-display text-2xl text-vinho-escuro">Suas mensagens</p>
                <p className="mt-1 max-w-xs text-sm text-tinta-2">
                  {empresa ? 'Converse em tempo real com as candidatas das suas vagas e com os talentos da Bloom.' : 'Envie mensagens privadas para outras integrantes e para as empresas das suas candidaturas.'}
                </p>
                <Botao className="mt-5" onClick={() => setNova(true)}>
                  Enviar mensagem
                </Botao>
              </div>
            </div>
          )}
        </section>
      </div>
      {nova && <NovaMensagem empresa={empresa} base={base} aoFechar={() => setNova(false)} />}
    </div>
  )
}

/** Endereços antigos (/mensagens/12 e /mensagens/candidatas/12) levam ao formato novo (c12 / d12). */
export function RedirecionarConversaAntiga({ base, tipo }) {
  const { id } = useParams()
  if (ehRef(id)) return <Mensagens base={base} />
  return <Navigate to={`${base}/${tipo === 'candidatas' ? 'd' : 'c'}${id}`} replace />
}

export default Mensagens
