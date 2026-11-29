import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router-dom'

import Icone from '../Icone'
import Avatar from '../comunidade/Avatar'
import { FormularioDenuncia } from '../conta/Denunciar'
import Botao from '../ui/Botao'
import Interruptor from '../ui/Interruptor'
import { temaPorId, TEMAS } from './temas'
import { urlImagem } from '../../services/api'
import { ACEITAR_IMAGEM, prepararImagem } from '../../services/imagemPublicacao'
import {
  apagarDirect,
  avisarDigitando,
  bloquearDirect,
  enviarDirect,
  EVENTO_CONEXAO,
  lerConfiguracaoDirect,
  lerConversaDirect,
  ocultarConversa,
  ouvirTempoReal,
  responderSolicitacao,
  salvarConfiguracaoDirect,
  salvarPreferenciasConversa,
  textoPresenca,
} from '../../services/direct'
import { cn } from '../../lib/cn'

const LIMITE = 1000
const EMOJIS = ['😊', '😂', '🥰', '👋', '🙏', '👏', '🎉', '💜', '🌸', '✨', '👍', '🚀', '💡', '🔥', '😮', '😢']
const hora = (d) => new Date(d).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
const mesmoDia = (a, b) => new Date(a).toDateString() === new Date(b).toDateString()

function rotuloDia(d) {
  const data = new Date(d)
  const hoje = new Date()
  const ontem = new Date(Date.now() - 86400000)
  if (data.toDateString() === hoje.toDateString()) return 'Hoje'
  if (data.toDateString() === ontem.toDateString()) return 'Ontem'
  return data.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: data.getFullYear() === hoje.getFullYear() ? undefined : 'numeric' })
}

export function linkDoParticipante(p, base) {
  const naEmpresa = base.startsWith('/empresa')
  if (!p?.id) return null
  if (p.tipo === 'empresa') return naEmpresa ? null : `/candidata/empresas/${p.id}`
  return naEmpresa ? `/empresa/talentos/${p.id}` : `/candidata/pessoas/${p.id}`
}

function linkCompartilhado(p, base) {
  const naEmpresa = base.startsWith('/empresa')
  if (p.origem === 'projeto') return naEmpresa ? `/empresa/projetos/${p.id}` : `/candidata/projetos/${p.id}`
  if (p.origem === 'empresa') return naEmpresa ? `/empresa/publicacoes/${p.ref}` : `/candidata/publicacoes/${p.ref}`
  return naEmpresa ? `/empresa/publicacoes/${p.ref}` : `/candidata/publicacoes/${p.id}`
}

function CartaoCompartilhado({ p, base }) {
  if (p.indisponivel) {
    return (
      <span className="flex items-center gap-2 rounded-2xl border border-dashed border-rosa/25 bg-white/70 px-3 py-2 text-xs text-suave italic">
        <Icone nome="info" tamanho={13} /> Este conteúdo não está mais disponível.
      </span>
    )
  }
  const projeto = p.origem === 'projeto'
  return (
    <Link to={linkCompartilhado(p, base)} className="block w-64 max-w-full overflow-hidden rounded-2xl border border-rosa/15 bg-white text-left shadow-[0_10px_24px_-18px_rgba(94,26,50,0.6)] transition-transform hover:-translate-y-0.5">
      <span className="flex items-center gap-2 px-3 pt-2.5">
        <Avatar nome={p.autor.nome} foto={p.autor.foto} tamanho="sm" className={cn('size-7 text-[10px]', p.origem === 'empresa' && 'rounded-lg')} />
        <span className="min-w-0">
          <span className="block truncate text-xs font-bold text-tinta">{p.autor.nome}</span>
          <span className="block text-[10px] text-suave">{projeto ? 'Projeto na Bloom' : 'Publicação na Bloom'}</span>
        </span>
      </span>
      {projeto && <span className="block px-3 pt-2 font-display text-[15px] leading-snug text-vinho-escuro">{p.titulo}</span>}
      {p.texto && <span className="line-clamp-3 px-3 pt-1.5 text-[13px] leading-snug whitespace-pre-line text-tinta-2">{p.texto}</span>}
      {p.imagem && <img src={urlImagem(p.imagem.url)} alt="" className="mt-2 max-h-40 w-full object-cover" loading="lazy" />}
      <span className="mt-2 flex items-center justify-between border-t border-rosa/10 px-3 py-1.5 text-[11px] font-semibold text-rosa">
        {projeto ? 'Abrir projeto' : 'Abrir publicação'} <Icone nome="seta" tamanho={12} />
      </span>
    </Link>
  )
}

function Lightbox({ src, aoFechar }) {
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && aoFechar()
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [aoFechar])
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Imagem ampliada" className="fixed inset-0 z-[70] grid animate-[aparecer_.2s_ease] place-items-center bg-vinho-escuro/85 p-4 backdrop-blur" onClick={aoFechar}>
      <img src={src} alt="Imagem enviada na conversa" className="max-h-[88vh] max-w-full animate-[surgir_.25s_var(--ease-bloom)] rounded-2xl object-contain shadow-2xl" />
      <button type="button" onClick={aoFechar} aria-label="Fechar" className="absolute top-4 right-4 grid size-10 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25">
        <Icone nome="fechar" tamanho={20} />
      </button>
    </div>,
    document.body
  )
}

function Balao({ m, tema, comAvatar, participante, ultimaDoGrupo, primeiraDoGrupo, base, aoApagar, aoAmpliar }) {
  const [confirmando, setConfirmando] = useState(false)
  const soEmoji = m.texto && !m.imagem && !m.publicacao && /^(\p{Extended_Pictographic}|\s){1,6}$/u.test(m.texto)
  return (
    <li className={cn('group flex animate-[entrar_.3s_var(--ease-bloom)_both] items-end gap-2', m.minha ? 'justify-end' : 'justify-start', primeiraDoGrupo ? 'mt-3' : 'mt-0.5')}>
      {!m.minha && (
        <span className="w-7 shrink-0">{comAvatar && <Avatar nome={participante.nome} foto={participante.foto} tamanho="sm" className={cn('size-7 text-[10px]', participante.tipo === 'empresa' && 'rounded-lg')} />}</span>
      )}
      <div className={cn('flex max-w-[78%] items-center gap-1 sm:max-w-[65%]', m.minha && 'flex-row-reverse')}>
        <div className="flex min-w-0 flex-col gap-1">
          {m.apagada ? (
            <span className="rounded-3xl border border-dashed border-rosa/25 px-3.5 py-2 text-sm text-suave italic">{m.minha ? 'Você apagou esta mensagem' : 'Mensagem apagada'}</span>
          ) : (
            <>
              {m.imagem && (
                <button type="button" onClick={() => aoAmpliar(urlImagem(`/imagens/${m.imagem.chave}`))} className="overflow-hidden rounded-3xl border border-rosa/10 shadow-[0_10px_24px_-18px_rgba(94,26,50,0.6)]" aria-label="Ampliar imagem">
                  <img src={urlImagem(`/imagens/${m.imagem.chave}`)} alt="Imagem enviada na conversa" className="max-h-72 w-full max-w-[16rem] object-cover transition-transform duration-500 hover:scale-[1.03]" loading="lazy" />
                </button>
              )}
              {m.publicacao && <CartaoCompartilhado p={m.publicacao} base={base} />}
              {m.texto &&
                (soEmoji ? (
                  <p className={cn('text-4xl leading-tight', m.minha ? 'text-right' : 'text-left')}>{m.texto}</p>
                ) : (
                  <p
                    className={cn(
                      'rounded-[1.35rem] px-3.5 py-2 text-[15px] leading-snug break-words whitespace-pre-line',
                      m.minha ? 'text-white shadow-[0_8px_18px_-12px_rgba(94,26,50,0.7)]' : 'border border-rosa/10 bg-white text-tinta',
                      m.minha ? (ultimaDoGrupo ? 'rounded-br-md' : '') : ultimaDoGrupo ? 'rounded-bl-md' : ''
                    )}
                    style={m.minha ? { backgroundImage: tema.balao, backgroundAttachment: 'fixed' } : undefined}
                  >
                    {m.texto}
                  </p>
                ))}
            </>
          )}
        </div>
        <span className="shrink-0 text-[10px] text-suave tabular-nums opacity-0 transition-opacity group-hover:opacity-100">{hora(m.enviadaEm)}</span>
        {m.minha && !m.apagada && !confirmando && (
          <button type="button" onClick={() => setConfirmando(true)} className="grid size-7 shrink-0 place-items-center rounded-full text-suave opacity-0 transition-opacity group-hover:opacity-100 hover:bg-blush hover:text-erro focus-visible:opacity-100" aria-label="Apagar mensagem">
            <Icone nome="lixeira" tamanho={14} />
          </button>
        )}
      </div>
      {confirmando && (
        <span className="flex shrink-0 items-center gap-2 self-center text-xs">
          <button type="button" className="font-semibold text-erro hover:underline" onClick={async () => { await aoApagar(m); setConfirmando(false) }}>
            Apagar
          </button>
          <button type="button" className="font-semibold text-tinta-2 hover:underline" onClick={() => setConfirmando(false)}>
            Cancelar
          </button>
        </span>
      )}
    </li>
  )
}

function Digitando({ participante }) {
  return (
    <li className="mt-2 flex animate-[entrar_.3s_var(--ease-bloom)_both] items-end gap-2" aria-live="polite">
      <Avatar nome={participante.nome} foto={participante.foto} tamanho="sm" className={cn('size-7 text-[10px]', participante.tipo === 'empresa' && 'rounded-lg')} />
      <span className="flex items-center gap-1 rounded-[1.35rem] rounded-bl-md border border-rosa/10 bg-white px-4 py-3" aria-label={`${participante.nome} está digitando`}>
        {[0, 1, 2].map((i) => (
          <span key={i} className="size-2 animate-[cintilar_1.2s_ease-in-out_infinite] rounded-full bg-rosa" style={{ animationDelay: `${i * 0.18}s` }} />
        ))}
      </span>
    </li>
  )
}

function PainelDetalhes({ conversa, base, aoMudar, aoFechar, aoExcluir, aoBloquear }) {
  const [config, setConfig] = useState(null)
  const [denunciando, setDenunciando] = useState(false)
  const [excluindo, setExcluindo] = useState(false)
  const [erro, setErro] = useState('')
  const p = conversa.participante
  const perfil = linkDoParticipante(p, base)

  useEffect(() => {
    lerConfiguracaoDirect().then(setConfig).catch(() => setConfig({ mostrarAtividade: true }))
  }, [])

  async function preferir(mudanca) {
    setErro('')
    try {
      aoMudar(await salvarPreferenciasConversa(conversa.ref, mudanca))
    } catch (e) {
      setErro(e.message)
    }
  }

  async function atividade(valor) {
    setErro('')
    try {
      setConfig(await salvarConfiguracaoDirect({ mostrarAtividade: valor }))
    } catch (e) {
      setErro(e.message)
    }
  }

  const linha = 'flex w-full items-center justify-between gap-3 rounded-2xl px-3 py-3 text-left text-sm transition-colors hover:bg-blush/50'

  return (
    <aside aria-label="Detalhes da conversa" className="absolute inset-0 z-20 flex animate-[aparecer_.2s_ease] flex-col overflow-y-auto bg-white lg:static lg:w-[320px] lg:shrink-0 lg:border-l lg:border-rosa/10">
      <header className="flex h-[4.5rem] shrink-0 items-center justify-between border-b border-rosa/10 px-4">
        <h3 className="font-display text-lg text-vinho-escuro">Detalhes</h3>
        <button type="button" onClick={aoFechar} aria-label="Fechar detalhes" className="grid size-9 place-items-center rounded-full text-tinta-2 hover:bg-blush">
          <Icone nome="fechar" tamanho={18} />
        </button>
      </header>
      <div className="flex flex-col items-center px-5 pt-6 pb-4 text-center">
        <Avatar nome={p.nome} foto={p.foto} tamanho="xl" className={cn('size-24 text-3xl sm:size-24', p.tipo === 'empresa' && 'rounded-3xl')} />
        <p className="mt-3 font-display text-xl text-vinho-escuro">{p.nome}</p>
        <p className="text-sm text-suave">{conversa.vaga ? `Candidatura: ${conversa.vaga}` : p.detalhe}</p>
        {perfil && (
          <Botao as={Link} to={perfil} variante="secundario" tamanho="sm" className="mt-3">
            Ver perfil
          </Botao>
        )}
      </div>

      <section className="border-t border-rosa/10 px-3 py-4">
        <p className="sobretitulo px-3 pb-2">Tema da conversa</p>
        <div className="grid grid-cols-3 gap-2 px-3" role="radiogroup" aria-label="Tema da conversa">
          {TEMAS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={conversa.tema === t.id}
              onClick={() => preferir({ tema: t.id })}
              className={cn('flex flex-col items-center gap-1.5 rounded-2xl border p-2 text-[11px] font-semibold transition-[border-color,transform] hover:-translate-y-0.5', conversa.tema === t.id ? 'border-rosa text-vinho-escuro' : 'border-rosa/10 text-tinta-2')}
            >
              <span className="size-9 rounded-full shadow-inner ring-2 ring-white" style={{ backgroundImage: t.balao }} />
              {t.nome}
            </button>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-0.5 border-t border-rosa/10 px-3 py-3">
        <div className={linha}>
          <span>
            <span className="block font-semibold text-tinta">Silenciar mensagens</span>
            <span className="text-xs text-suave">Sem notificações desta conversa</span>
          </span>
          <Interruptor ligado={conversa.silenciada} aoMudar={(v) => preferir({ silenciada: v })} rotulo="Silenciar mensagens" />
        </div>
        <div className={linha}>
          <span>
            <span className="block font-semibold text-tinta">Fixar conversa</span>
            <span className="text-xs text-suave">Fica no topo da lista</span>
          </span>
          <Interruptor ligado={conversa.fixada} aoMudar={(v) => preferir({ fixada: v })} rotulo="Fixar conversa" />
        </div>
        {config && (
          <div className={linha}>
            <span>
              <span className="block font-semibold text-tinta">Mostrar status de atividade</span>
              <span className="text-xs text-suave">Vale para todas as conversas. Desligado, você também não vê o status das outras pessoas.</span>
            </span>
            <Interruptor ligado={config.mostrarAtividade} aoMudar={atividade} rotulo="Mostrar status de atividade" />
          </div>
        )}
      </section>

      <section className="flex flex-col gap-0.5 border-t border-rosa/10 px-3 py-3 text-sm">
        <button type="button" className={cn(linha, 'justify-start font-semibold text-erro')} onClick={aoBloquear}>
          <Icone nome="cadeado" tamanho={17} /> {conversa.bloqueio === 'eu' ? 'Desbloquear' : 'Bloquear'}
        </button>
        <button type="button" className={cn(linha, 'justify-start font-semibold text-erro')} onClick={() => setDenunciando((v) => !v)}>
          <Icone nome="info" tamanho={17} /> Denunciar
        </button>
        {denunciando && <FormularioDenuncia alvoTipo={p.tipo === 'empresa' ? 'empresa' : 'perfil'} alvoId={p.id} aoFechar={() => setDenunciando(false)} className="mx-3 mb-2" />}
        {excluindo ? (
          <div role="alertdialog" aria-label="Excluir conversa" className="mx-3 my-1 rounded-2xl bg-erro-claro p-3">
            <p className="font-semibold text-erro">Excluir esta conversa?</p>
            <p className="mt-0.5 text-xs text-tinta-2">Ela some só da sua caixa. {p.nome.split(' ')[0]} continua com o histórico.</p>
            <div className="mt-2 flex gap-2">
              <Botao tamanho="sm" className="bg-erro hover:bg-erro/90" onClick={aoExcluir}>
                Excluir
              </Botao>
              <Botao tamanho="sm" variante="secundario" onClick={() => setExcluindo(false)}>
                Cancelar
              </Botao>
            </div>
          </div>
        ) : (
          <button type="button" className={cn(linha, 'justify-start font-semibold text-erro')} onClick={() => setExcluindo(true)}>
            <Icone nome="lixeira" tamanho={17} /> Excluir conversa
          </button>
        )}
        {erro && <p className="px-3 text-xs text-erro">{erro}</p>}
      </section>
    </aside>
  )
}

/** Janela de uma conversa no estilo Direct. */
function JanelaConversa({ conversaRef, base, aoMudarLista, aoVoltar }) {
  const navigate = useNavigate()
  const [estado, setEstado] = useState({ tipo: 'carregando', ref: conversaRef })
  const [texto, setTexto] = useState('')
  const [anexo, setAnexo] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [emojis, setEmojis] = useState(false)
  const [detalhes, setDetalhes] = useState(false)
  const [denunciando, setDenunciando] = useState(false)
  const [digitandoAte, setDigitandoAte] = useState(0)
  const [ampliada, setAmpliada] = useState(null)
  const [carregandoAntigas, setCarregandoAntigas] = useState(false)
  const rolagem = useRef(null)
  const campo = useRef(null)
  const arquivo = useRef(null)
  const colado = useRef(true)
  const alturaAntes = useRef(null)
  const ultimoAviso = useRef(0)

  const atual = estado.ref === conversaRef ? estado : { tipo: 'carregando' }
  const conversa = atual.conversa
  const tema = temaPorId(conversa?.tema)

  const carregar = useCallback(async () => {
    try {
      const r = await lerConversaDirect(conversaRef)
      colado.current = true
      setEstado({ tipo: 'pronto', ref: conversaRef, conversa: r.conversa, mensagens: r.mensagens, temMais: r.temMais })
      aoMudarLista?.()
    } catch (e) {
      setEstado({ tipo: 'erro', ref: conversaRef, texto: e.message })
    }
  }, [conversaRef, aoMudarLista])

  useEffect(() => {
    setDetalhes(false)
    setTexto('')
    setAnexo(null)
    setErro('')
    carregar()
  }, [carregar])

  const ultimaId = atual.mensagens?.at(-1)?.id ?? 0
  const buscarNovas = useCallback(async () => {
    try {
      const r = await lerConversaDirect(conversaRef, ultimaId ? { depois: ultimaId } : {})
      setEstado((e) => {
        if (e.ref !== conversaRef || e.tipo !== 'pronto') return e
        const conhecidas = new Set(e.mensagens.map((m) => m.id))
        return { ...e, conversa: { ...e.conversa, ...r.conversa }, mensagens: [...e.mensagens, ...r.mensagens.filter((m) => !conhecidas.has(m.id))] }
      })
      aoMudarLista?.()
    } catch {
      // tenta de novo no próximo evento
    }
  }, [conversaRef, ultimaId, aoMudarLista])

  // Eventos em tempo real desta conversa.
  useEffect(() => {
    const atualizar = (fn) => setEstado((e) => (e.ref === conversaRef && e.tipo === 'pronto' ? fn(e) : e))
    const pararEventos = ouvirTempoReal(['mensagem', 'entregue', 'lida', 'digitando', 'presenca', 'apagada', 'conversa'], (d, tipo) => {
      if (tipo === 'presenca') {
        atualizar((e) =>
          e.conversa.participante.tipo === d.conta.tipo && e.conversa.participante.id === d.conta.id
            ? { ...e, conversa: { ...e.conversa, presenca: d.oculta ? { visivel: false } : { visivel: true, online: d.online, ultimoAcesso: d.ultimoAcesso } } }
            : e
        )
        return
      }
      if (d?.conversa !== conversaRef) return
      if (tipo === 'mensagem') {
        setDigitandoAte(0)
        atualizar((e) => (e.mensagens.some((m) => m.id === d.mensagem.id) ? e : { ...e, mensagens: [...e.mensagens, d.mensagem] }))
        if (!d.propria) buscarNovas() // abrir confirma a leitura para quem enviou
      }
      if (tipo === 'entregue') atualizar((e) => ({ ...e, mensagens: e.mensagens.map((m) => (d.ids.includes(m.id) && m.status === 'enviada' ? { ...m, status: 'entregue' } : m)) }))
      if (tipo === 'lida') atualizar((e) => ({ ...e, mensagens: e.mensagens.map((m) => (d.ids.includes(m.id) ? { ...m, status: 'vista' } : m)) }))
      if (tipo === 'digitando') setDigitandoAte(Date.now() + 4500)
      if (tipo === 'apagada') atualizar((e) => ({ ...e, mensagens: e.mensagens.map((m) => (m.id === d.id ? { ...m, apagada: true, texto: '', imagem: null } : m)) }))
      if (tipo === 'conversa') atualizar((e) => ({ ...e, conversa: { ...e.conversa, ...(d.estado ? { estado: d.estado } : {}), ...(d.tema ? { tema: d.tema } : {}) } }))
    })
    const reconectou = (e) => e.detail.conectado && buscarNovas()
    window.addEventListener(EVENTO_CONEXAO, reconectou)
    return () => {
      pararEventos()
      window.removeEventListener(EVENTO_CONEXAO, reconectou)
    }
  }, [conversaRef, buscarNovas])

  // "Digitando" expira sozinho.
  useEffect(() => {
    if (!digitandoAte) return undefined
    const t = setTimeout(() => setDigitandoAte(0), Math.max(0, digitandoAte - Date.now()))
    return () => clearTimeout(t)
  }, [digitandoAte])

  const total = atual.mensagens?.length ?? 0
  useLayoutEffect(() => {
    const caixa = rolagem.current
    if (!caixa) return
    if (alturaAntes.current !== null) {
      caixa.scrollTop = caixa.scrollHeight - alturaAntes.current
      alturaAntes.current = null
    } else if (colado.current) caixa.scrollTop = caixa.scrollHeight
  }, [total, atual.tipo, digitandoAte])

  function aoRolar() {
    const caixa = rolagem.current
    colado.current = caixa.scrollHeight - caixa.scrollTop - caixa.clientHeight < 90
    if (caixa.scrollTop < 40 && atual.temMais && !carregandoAntigas) anteriores()
  }

  async function anteriores() {
    if (!atual.mensagens?.length) return
    setCarregandoAntigas(true)
    try {
      const r = await lerConversaDirect(conversaRef, { antes: atual.mensagens[0].id })
      alturaAntes.current = rolagem.current?.scrollHeight ?? null
      setEstado((e) => ({ ...e, mensagens: [...r.mensagens, ...e.mensagens], temMais: r.temMais }))
    } catch (e) {
      setErro(e.message)
    } finally {
      setCarregandoAntigas(false)
    }
  }

  async function enviar(conteudo) {
    const limpo = (conteudo ?? texto).trim()
    if ((!limpo && !anexo) || enviando) return
    if (limpo.length > LIMITE) return setErro(`Use até ${LIMITE} caracteres.`)
    setEnviando(true)
    setErro('')
    try {
      const corpo = { texto: limpo, ...(anexo && conteudo === undefined ? { imagem: anexo.dataUrl, largura: anexo.largura, altura: anexo.altura } : {}) }
      const r = await enviarDirect(conversaRef, corpo)
      colado.current = true
      setEstado((e) => (e.mensagens.some((m) => m.id === r.mensagem.id) ? e : { ...e, mensagens: [...e.mensagens, r.mensagem] }))
      if (conteudo === undefined) {
        setTexto('')
        setAnexo(null)
        if (campo.current) campo.current.style.height = ''
      }
      if (conversa.estado === 'pendente' && !conversa.enviadaPorMim) setEstado((e) => ({ ...e, conversa: { ...e.conversa, estado: 'aceita' } }))
      aoMudarLista?.()
      campo.current?.focus()
    } catch (e) {
      setErro(e.message)
    } finally {
      setEnviando(false)
    }
  }

  function digitar(valor) {
    setTexto(valor)
    const el = campo.current
    if (el) {
      el.style.height = 'auto'
      el.style.height = `${Math.min(el.scrollHeight, 140)}px`
    }
    if (valor && Date.now() - ultimoAviso.current > 2500) {
      ultimoAviso.current = Date.now()
      avisarDigitando(conversaRef)
    }
  }

  async function escolherImagem(e) {
    const escolhido = e.target.files?.[0]
    e.target.value = ''
    if (!escolhido) return
    setErro('')
    try {
      setAnexo(await prepararImagem(escolhido))
      campo.current?.focus()
    } catch (falha) {
      setErro(falha.message)
    }
  }

  async function apagar(m) {
    try {
      const r = await apagarDirect(conversaRef, m.id)
      setEstado((e) => ({ ...e, mensagens: e.mensagens.map((x) => (x.id === m.id ? { ...x, ...r.mensagem } : x)) }))
      aoMudarLista?.()
    } catch (e) {
      setErro(e.message)
    }
  }

  async function responder(acao) {
    setErro('')
    try {
      const r = await responderSolicitacao(conversaRef, acao)
      if (r.estado === 'recusada') {
        aoMudarLista?.()
        navigate(base, { replace: true })
        return
      }
      setEstado((e) => ({ ...e, conversa: { ...e.conversa, estado: r.estado } }))
      aoMudarLista?.()
    } catch (e) {
      setErro(e.message)
    }
  }

  async function alternarBloqueio() {
    setErro('')
    try {
      const r = await bloquearDirect(conversaRef, conversa.bloqueio !== 'eu')
      setEstado((e) => ({ ...e, conversa: { ...e.conversa, bloqueio: r.bloqueio, ...(r.bloqueio === 'eu' && e.conversa.estado === 'pendente' && !e.conversa.enviadaPorMim ? { estado: 'recusada' } : {}) } }))
      aoMudarLista?.()
    } catch (e) {
      setErro(e.message)
    }
  }

  async function excluir() {
    try {
      await ocultarConversa(conversaRef)
      aoMudarLista?.()
      navigate(base, { replace: true })
    } catch (e) {
      setErro(e.message)
    }
  }

  if (atual.tipo === 'carregando') {
    return (
      <div className="flex flex-1 flex-col" aria-busy="true">
        <div className="flex h-[4.5rem] items-center gap-3 border-b border-rosa/10 px-4">
          <span className="size-11 animate-pulse rounded-full bg-blush" />
          <span className="h-4 w-40 animate-pulse rounded bg-blush" />
        </div>
        <div className="flex-1" />
      </div>
    )
  }
  if (atual.tipo === 'erro') {
    return (
      <div className="grid flex-1 place-items-center p-6 text-center">
        <div>
          <p className="font-display text-xl text-vinho-escuro">Conversa indisponível</p>
          <p className="mt-1 text-sm text-suave">{atual.texto}</p>
          <Botao as={Link} to={base} variante="secundario" className="mt-4">
            Voltar às mensagens
          </Botao>
        </div>
      </div>
    )
  }

  const p = conversa.participante
  const perfil = linkDoParticipante(p, base)
  const mensagens = atual.mensagens
  const minhas = mensagens.filter((m) => m.minha && !m.apagada)
  const ultimaMinha = minhas.at(-1)
  const ultimaGeral = mensagens.at(-1)
  const solicitacaoRecebida = conversa.estado === 'pendente' && !conversa.enviadaPorMim
  const solicitacaoEnviada = conversa.estado === 'pendente' && conversa.enviadaPorMim
  const recusada = conversa.estado === 'recusada'
  const presenca = textoPresenca(conversa.presenca)
  const digitando = digitandoAte > Date.now()
  const podeEscrever = !solicitacaoRecebida && !conversa.bloqueio && !recusada

  return (
    <div className="relative flex min-w-0 flex-1">
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[4.5rem] shrink-0 items-center gap-3 border-b border-rosa/10 bg-white/80 px-3 backdrop-blur sm:px-4">
          {aoVoltar && (
            <button type="button" onClick={aoVoltar} aria-label="Voltar para a lista" className="grid size-9 place-items-center rounded-full text-tinta-2 hover:bg-blush md:hidden">
              <Icone nome="voltar" tamanho={20} />
            </button>
          )}
          <Link to={perfil ?? '#'} className="group flex min-w-0 flex-1 items-center gap-3">
            <span className="relative shrink-0">
              <Avatar nome={p.nome} foto={p.foto} tamanho="md" className={p.tipo === 'empresa' ? 'rounded-xl' : undefined} />
              {conversa.presenca?.online && <span className="absolute right-0 bottom-0 size-3 rounded-full bg-sucesso ring-2 ring-white" aria-hidden="true" />}
            </span>
            <span className="min-w-0">
              <span className="block truncate font-bold text-tinta group-hover:text-vinho">{p.nome}</span>
              <span className="block truncate text-xs text-suave">{digitando ? <span className="font-semibold text-rosa">digitando…</span> : presenca || (conversa.vaga ? `Candidatura: ${conversa.vaga}` : p.detalhe)}</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setDetalhes((v) => !v)}
            aria-expanded={detalhes}
            aria-label="Detalhes da conversa"
            className={cn('grid size-10 place-items-center rounded-full transition-colors hover:bg-blush', detalhes ? 'text-white' : 'text-tinta-2')}
            style={detalhes ? { backgroundImage: tema.balao } : undefined}
          >
            <Icone nome="info" tamanho={20} />
          </button>
        </header>

        <div ref={rolagem} onScroll={aoRolar} className="relative min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-5" style={{ backgroundImage: tema.fundo }}>
          {carregandoAntigas && <p className="pb-2 text-center text-xs text-suave">Carregando mensagens anteriores…</p>}
          {!atual.temMais && (
            <div className="flex flex-col items-center pt-4 pb-6 text-center">
              <Avatar nome={p.nome} foto={p.foto} tamanho="xl" className={cn('size-24 text-3xl sm:size-24', p.tipo === 'empresa' && 'rounded-3xl')} />
              <p className="mt-3 font-display text-2xl text-vinho-escuro">{p.nome}</p>
              <p className="text-sm text-suave">{conversa.vaga ? `Conversa sobre a candidatura para ${conversa.vaga}` : p.detalhe}</p>
              {perfil && (
                <Botao as={Link} to={perfil} variante="secundario" tamanho="sm" className="mt-3">
                  Ver perfil
                </Botao>
              )}
            </div>
          )}
          <ol className="flex flex-col">
            {mensagens.map((m, i) => {
              const anterior = mensagens[i - 1]
              const proxima = mensagens[i + 1]
              const novoDia = !anterior || !mesmoDia(anterior.enviadaEm, m.enviadaEm)
              const intervalo = anterior && new Date(m.enviadaEm) - new Date(anterior.enviadaEm) > 15 * 60000
              const primeiraDoGrupo = novoDia || intervalo || anterior?.minha !== m.minha
              const ultimaDoGrupo = !proxima || proxima.minha !== m.minha || !mesmoDia(proxima.enviadaEm, m.enviadaEm)
              return (
                <FragmentoMensagem key={m.id} rotulo={novoDia ? rotuloDia(m.enviadaEm) : intervalo ? hora(m.enviadaEm) : null}>
                  <Balao
                    m={m}
                    tema={tema}
                    participante={p}
                    comAvatar={!m.minha && ultimaDoGrupo}
                    primeiraDoGrupo={primeiraDoGrupo}
                    ultimaDoGrupo={ultimaDoGrupo}
                    base={base}
                    aoApagar={apagar}
                    aoAmpliar={setAmpliada}
                  />
                  {m === ultimaMinha && ultimaGeral?.minha && (
                    <li className="mt-1 flex justify-end pr-1 text-[11px] font-medium text-suave" aria-live="polite">
                      {m.status === 'vista' ? 'Visto' : m.status === 'entregue' ? 'Entregue' : 'Enviada'}
                    </li>
                  )}
                </FragmentoMensagem>
              )
            })}
            {digitando && <Digitando participante={p} />}
          </ol>
        </div>

        {erro && <p role="alert" className="border-t border-erro/20 bg-erro-claro px-4 py-2 text-sm text-erro">{erro}</p>}

        {solicitacaoRecebida ? (
          <div className="shrink-0 border-t border-rosa/10 bg-white px-4 py-4 text-center">
            <p className="font-semibold text-tinta">{p.nome} quer te enviar uma mensagem</p>
            <p className="mt-0.5 text-xs text-suave">Ela só vai saber que você viu se você aceitar.</p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:justify-center">
              <Botao onClick={() => responder('aceitar')}>Aceitar</Botao>
              <Botao variante="secundario" onClick={() => responder('recusar')}>
                Recusar
              </Botao>
              <Botao variante="fantasma" className="text-erro" onClick={alternarBloqueio}>
                <Icone nome="cadeado" tamanho={15} /> Bloquear
              </Botao>
              <Botao variante="fantasma" className="text-erro" onClick={() => setDenunciando((v) => !v)}>
                <Icone nome="info" tamanho={15} /> Denunciar
              </Botao>
            </div>
            {denunciando && <FormularioDenuncia alvoTipo="perfil" alvoId={p.id} aoFechar={() => setDenunciando(false)} className="mt-3 text-left" />}
          </div>
        ) : !podeEscrever ? (
          <div className="shrink-0 border-t border-rosa/10 bg-white px-4 py-4 text-center text-sm text-tinta-2">
            {conversa.bloqueio === 'eu' ? (
              <>
                Você bloqueou {p.nome.split(' ')[0]}.{' '}
                <button type="button" onClick={alternarBloqueio} className="font-semibold text-rosa hover:underline">
                  Desbloquear
                </button>
              </>
            ) : recusada ? (
              'Esta pessoa não aceitou sua solicitação de mensagem.'
            ) : (
              'Não é possível enviar mensagens nesta conversa.'
            )}
          </div>
        ) : (
          <div className="shrink-0 border-t border-rosa/10 bg-white px-3 pt-2 pb-3 sm:px-4">
            {solicitacaoEnviada && <p className="pb-2 text-center text-xs text-suave">Solicitação enviada. {p.nome.split(' ')[0]} verá suas mensagens quando aceitar.</p>}
            {anexo && (
              <div className="mb-2 flex items-center gap-3 rounded-2xl border border-rosa/15 bg-blush/30 p-2">
                <img src={anexo.dataUrl} alt="Imagem escolhida" className="size-16 rounded-xl object-cover" />
                <span className="flex-1 text-sm text-tinta-2">Imagem pronta para enviar</span>
                <button type="button" onClick={() => setAnexo(null)} aria-label="Remover imagem" className="grid size-8 place-items-center rounded-full text-tinta-2 hover:bg-white hover:text-erro">
                  <Icone nome="fechar" tamanho={16} />
                </button>
              </div>
            )}
            {emojis && (
              <div className="mb-2 flex flex-wrap gap-1 rounded-2xl border border-rosa/15 bg-white p-2 shadow-[0_14px_30px_-22px_rgba(94,26,50,0.6)]" role="listbox" aria-label="Emojis">
                {EMOJIS.map((e) => (
                  <button key={e} type="button" onClick={() => { digitar(texto + e); campo.current?.focus() }} className="grid size-9 place-items-center rounded-xl text-xl transition-transform hover:scale-125 hover:bg-blush/50">
                    {e}
                  </button>
                ))}
              </div>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                enviar()
              }}
              className="flex items-end gap-1 rounded-[1.6rem] border border-rosa/20 bg-white py-1 pr-1 pl-1.5 transition-[border-color,box-shadow] focus-within:border-rosa focus-within:ring-4 focus-within:ring-rosa/10"
            >
              <button type="button" onClick={() => setEmojis((v) => !v)} aria-expanded={emojis} aria-label="Emojis" className="grid size-9 shrink-0 place-items-center rounded-full text-xl transition-colors hover:bg-blush/60">
                😊
              </button>
              <label htmlFor={`campo-${conversaRef}`} className="sr-only">
                Mensagem
              </label>
              <textarea
                ref={campo}
                id={`campo-${conversaRef}`}
                value={texto}
                onChange={(e) => digitar(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    enviar()
                  }
                }}
                rows={1}
                maxLength={LIMITE + 20}
                placeholder="Mensagem…"
                className="max-h-36 min-h-9 flex-1 resize-none border-0 bg-transparent px-1 py-2 text-[15px] leading-snug text-tinta placeholder:text-suave focus:ring-0 focus:outline-none"
              />
              <input ref={arquivo} type="file" accept={ACEITAR_IMAGEM} className="sr-only" tabIndex={-1} onChange={escolherImagem} />
              {texto.trim() || anexo ? (
                <button type="submit" disabled={enviando} className="h-9 shrink-0 rounded-full px-4 text-sm font-bold text-white transition-opacity disabled:opacity-60" style={{ backgroundImage: tema.balao }}>
                  {enviando ? '…' : 'Enviar'}
                </button>
              ) : (
                <>
                  <button type="button" onClick={() => arquivo.current?.click()} aria-label="Enviar imagem" className="grid size-9 shrink-0 place-items-center rounded-full text-tinta-2 transition-colors hover:bg-blush/60 hover:text-vinho">
                    <Icone nome="imagem" tamanho={20} />
                  </button>
                  <button type="button" onClick={() => enviar('💜')} aria-label="Enviar coração" className="grid size-9 shrink-0 place-items-center rounded-full transition-transform hover:scale-110" style={{ color: tema.destaque }}>
                    <Icone nome="coracao" tamanho={21} />
                  </button>
                </>
              )}
            </form>
          </div>
        )}
      </div>

      {detalhes && (
        <PainelDetalhes
          conversa={conversa}
          base={base}
          aoFechar={() => setDetalhes(false)}
          aoMudar={(prefs) => {
            setEstado((e) => ({ ...e, conversa: { ...e.conversa, ...prefs } }))
            aoMudarLista?.()
          }}
          aoExcluir={excluir}
          aoBloquear={alternarBloqueio}
        />
      )}
      {ampliada && <Lightbox src={ampliada} aoFechar={() => setAmpliada(null)} />}
    </div>
  )
}

function FragmentoMensagem({ rotulo, children }) {
  return (
    <>
      {rotulo && (
        <li className="my-4 flex justify-center" aria-hidden="false">
          <span className="rounded-full bg-white/80 px-3 py-1 text-[11px] font-semibold text-suave shadow-sm backdrop-blur">{rotulo}</span>
        </li>
      )}
      {children}
    </>
  )
}

export default JanelaConversa
