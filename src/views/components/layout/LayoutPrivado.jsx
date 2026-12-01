import { useEffect, useId, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'

import Icone from '../Icone'
import Logo, { Borboleta } from '../Logo'
import Avatar from '../comunidade/Avatar'
import SeloPremium from '../conta/SeloPremium'
import { BotaoTema } from '../ui/AlternarTema'
import { sair } from '../../services/auth'
import { contarMensagensNaoLidas, contarNaoLidas, EVENTO_MENSAGENS, EVENTO_NOTIFICACOES } from '../../services/recursos'
import { iniciarTempoReal, ouvirTempoReal } from '../../services/direct'
import { cn } from '../../lib/cn'

function lerRecolhido(chave) {
  try {
    return localStorage.getItem(chave) === '1'
  } catch {
    return false
  }
}

function usaPrefixo(item, pathname) {
  return item.tambem?.some((prefixo) => pathname.startsWith(prefixo))
}

function Rotulo({ recolhido, children }) {
  return (
    <>
      <span
        className={cn(
          'min-w-0 truncate whitespace-nowrap transition-[opacity,max-width] duration-300 ease-out',
          recolhido ? 'sr-only' : 'max-w-[200px] opacity-100'
        )}
      >
        {children}
      </span>
      {recolhido && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-full z-50 ml-3 -translate-y-1/2 rounded-lg bg-vinho-escuro px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-white opacity-0 shadow-dica transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          {children}
        </span>
      )}
    </>
  )
}

function ItemMenu({ item, recolhido, sub = false, aoNavegar }) {
  const { pathname } = useLocation()
  const ativoExtra = usaPrefixo(item, pathname)
  const estilo = (ativo) =>
    cn(
      'group relative flex items-center gap-3 rounded-xl font-medium transition-[background-color,color,box-shadow,transform] duration-300 ease-(--ease-bloom)',
      recolhido ? 'h-11 justify-center px-0' : sub ? 'h-10 px-3 pl-11 text-sm' : 'h-11 px-3 text-[15px]',
      ativo ? 'item-ativo-bloom' : 'text-tinta-2 hover:translate-x-0.5 hover:bg-blush/70 hover:text-vinho-escuro'
    )
  const conteudo = (
    <>
      <Icone
        nome={item.icone}
        tamanho={sub && !recolhido ? 18 : 20}
        className={cn('shrink-0 transition-transform duration-300 group-hover:scale-110', sub && !recolhido && 'absolute left-4')}
      />
      <Rotulo recolhido={recolhido}>{item.rotulo}</Rotulo>
      {item.contador > 0 && (
        <span
          className={cn(
            'grid min-w-5 place-items-center rounded-full bg-rosa px-1.5 text-[11px] leading-5 font-bold text-white tabular-nums',
            recolhido ? 'absolute top-1 right-1 min-w-4 px-1 text-[10px] leading-4' : 'ml-auto',
            'group-[.item-ativo-bloom]:bg-white group-[.item-ativo-bloom]:text-vinho'
          )}
          aria-label={`${item.contador} pendentes`}
        >
          {item.contador > 99 ? '99+' : item.contador}
        </span>
      )}
    </>
  )

  if (ativoExtra) {
    return (
      <Link to={item.para} onClick={aoNavegar} className={estilo(true)} aria-current="page" title={recolhido ? item.rotulo : undefined}>
        {conteudo}
      </Link>
    )
  }
  return (
    <NavLink to={item.para} end={item.fim} onClick={aoNavegar} className={({ isActive }) => estilo(isActive)} title={recolhido ? item.rotulo : undefined}>
      {conteudo}
    </NavLink>
  )
}

function Grupo({ secao, recolhido, aoNavegar }) {
  const idLista = useId()
  const [aberto, setAberto] = useState(true)
  const { pathname } = useLocation()
  const contemAtivo = secao.itens.some((item) => pathname.startsWith(item.para) || usaPrefixo(item, pathname))

  if (recolhido) {
    return (
      <div className="flex flex-col gap-1 border-t border-rosa/10 pt-1">
        {secao.itens.map((item) => (
          <ItemMenu key={item.para} item={item} recolhido aoNavegar={aoNavegar} />
        ))}
      </div>
    )
  }

  return (
    <div>
      <button
        type="button"
        aria-expanded={aberto}
        aria-controls={idLista}
        onClick={() => setAberto((v) => !v)}
        className={cn(
          'group flex h-11 w-full items-center gap-3 rounded-xl px-3 text-[15px] font-medium transition-colors duration-300 hover:bg-blush/70 hover:text-vinho-escuro',
          contemAtivo && !aberto ? 'text-vinho' : 'text-tinta-2'
        )}
      >
        <Icone nome={secao.icone} tamanho={20} className="shrink-0 transition-transform duration-300 group-hover:scale-110" />
        <span className="flex-1 text-left">{secao.grupo}</span>
        <svg viewBox="0 0 12 12" className={cn('size-3 transition-transform duration-200', aberto && 'rotate-180')} aria-hidden="true">
          <path d="m2.5 4.5 3.5 3.5 3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
      <div id={idLista} className={cn('grid transition-[grid-template-rows] duration-300 ease-out', aberto ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
        <div className="flex flex-col gap-0.5 overflow-hidden pt-0.5" inert={!aberto}>
          {secao.itens.map((item) => (
            <ItemMenu key={item.para} item={item} sub aoNavegar={aoNavegar} />
          ))}
        </div>
      </div>
    </div>
  )
}

// Cartão de boas-vindas no topo do menu, com a borboleta como marca d'água.
function CartaoUsuaria({ usuario, foto, config, premium, aoNavegar }) {
  const primeiroNome = usuario?.nome?.split(' ')[0]
  return (
    <Link
      to={config.perfil.para}
      onClick={aoNavegar}
      className="group relative mx-4 mt-4 flex shrink-0 items-center gap-3 overflow-hidden rounded-2xl border border-rosa/10 bg-[linear-gradient(120deg,rgba(255,255,255,0.85),rgba(244,228,233,0.8))] p-3 [@media(max-height:560px)]:hidden transition-[box-shadow,border-color] duration-300 hover:border-rosa/30 hover:shadow-[0_12px_26px_-18px_rgba(94,26,50,0.6)]"
    >
      <Borboleta tamanho={70} className="pointer-events-none absolute -right-3 -bottom-4 rotate-[-12deg] text-rosa/[0.09]" />
      <span className="relative shrink-0">
        <Avatar nome={usuario?.nome} foto={foto} tamanho="md" />
        {premium && <SeloPremium compacto className="absolute -right-1 -bottom-1 size-4 ring-2 ring-branco" />}
      </span>
      <span className="relative min-w-0">
        <span className="block text-[10px] font-bold tracking-[0.2em] text-rosa uppercase">{config.selo ?? 'Olá,'}</span>
        <span className="block truncate font-display text-[17px] leading-tight text-vinho-escuro">{primeiroNome || 'Minha conta'}</span>
      </span>
      <Icone
        nome="seta"
        tamanho={15}
        className="relative ml-auto shrink-0 text-rosa opacity-0 transition-[opacity,transform] duration-300 group-hover:translate-x-0.5 group-hover:opacity-100"
      />
    </Link>
  )
}

function ConteudoMenu({ config, recolhido, aoNavegar, aoSair, usuario, foto, premium }) {
  return (
    <>
      {!recolhido && <CartaoUsuaria usuario={usuario} foto={foto} config={config} premium={premium} aoNavegar={aoNavegar} />}
      <nav aria-label={config.rotuloNav} className={cn('flex min-h-0 flex-1 flex-col gap-1 py-4 [&>*]:shrink-0', recolhido ? 'overflow-visible px-3 [scrollbar-width:none] [@media(max-height:760px)]:overflow-y-auto' : 'overflow-y-auto px-4')}>
        {config.secoes.map((secao, i) =>
          secao.divisor ? (
            <div key={i} className="my-2 h-px shrink-0 bg-[linear-gradient(90deg,transparent,rgba(156,74,99,0.22),transparent)]" role="presentation" />
          ) : secao.grupo ? (
            <Grupo key={secao.grupo} secao={secao} recolhido={recolhido} aoNavegar={aoNavegar} />
          ) : (
            secao.itens.map((item) => <ItemMenu key={item.para} item={item} recolhido={recolhido} aoNavegar={aoNavegar} />)
          )
        )}
      </nav>

      {!recolhido && config.promo && (
        <div className="relative mx-4 mb-3 shrink-0 overflow-hidden rounded-2xl [@media(max-height:760px)]:hidden border border-rosa/15 bg-[radial-gradient(ellipse_90%_80%_at_100%_0%,#f2c9d5,transparent_70%),linear-gradient(140deg,#fbf1f4,#f4e4e9)] p-4">
          <Borboleta
            tamanho={96}
            className="pointer-events-none absolute -right-5 -bottom-6 rotate-[-14deg] text-rosa/[0.14] motion-safe:animate-[flutuar_8s_ease-in-out_infinite]"
          />
          <p className="relative flex items-center gap-2 text-sm font-semibold text-vinho-escuro">
            <span className="grid size-7 place-items-center rounded-full bg-white/80 text-rosa">
              <Icone nome="broto" tamanho={15} />
            </span>
            {config.promo.titulo}
          </p>
          <p className="relative mt-2 text-xs leading-relaxed text-tinta-2">{config.promo.texto}</p>
          <Link
            to={config.promo.para}
            onClick={aoNavegar}
            className="relative mt-3 inline-flex h-8 items-center gap-1.5 rounded-full bg-rosa px-3 text-xs font-semibold text-white shadow-[0_8px_18px_-10px_rgba(156,74,99,0.9)] transition-[background-color,transform] duration-300 hover:-translate-y-px hover:bg-vinho"
          >
            {config.promo.rotuloAcao} <Icone nome="seta" tamanho={13} />
          </Link>
        </div>
      )}

      <div className={cn('border-t border-rosa/10 py-3', recolhido ? 'px-3' : 'px-4')}>
        <button
          type="button"
          onClick={aoSair}
          title={recolhido ? 'Sair da conta' : undefined}
          className={cn(
            'group relative flex h-11 w-full items-center gap-3 rounded-xl text-[15px] font-medium text-tinta-2 transition-colors hover:bg-erro-claro hover:text-erro',
            recolhido ? 'justify-center' : 'px-3'
          )}
        >
          <Icone nome="sair" tamanho={20} className="shrink-0" />
          <Rotulo recolhido={recolhido}>Sair da conta</Rotulo>
        </button>
      </div>
    </>
  )
}

function MenuConta({ usuario, foto, config, aoSair, premium }) {
  const [aberto, setAberto] = useState(false)
  const caixa = useRef(null)

  useEffect(() => {
    if (!aberto) return
    const fora = (e) => !caixa.current?.contains(e.target) && setAberto(false)
    const esc = (e) => e.key === 'Escape' && setAberto(false)
    document.addEventListener('mousedown', fora)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', fora)
      document.removeEventListener('keydown', esc)
    }
  }, [aberto])

  const item =
    'group flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-tinta-2 transition-colors hover:bg-blush/70 hover:text-vinho-escuro'
  const chip = 'grid size-8 shrink-0 place-items-center rounded-full bg-blush/70 text-rosa transition-colors group-hover:bg-white'

  return (
    <div ref={caixa} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={aberto}
        onClick={() => setAberto((v) => !v)}
        className="flex items-center gap-1.5 rounded-full border border-transparent p-1 transition-colors hover:border-rosa/20 hover:bg-white/70 aria-expanded:border-rosa/25 aria-expanded:bg-white sm:pr-2"
      >
        <span className="relative">
          <Avatar nome={usuario?.nome} foto={foto} tamanho="sm" />
          {premium && <SeloPremium compacto className="absolute -right-1 -bottom-1 size-4 ring-2 ring-branco" />}
        </span>
        <svg viewBox="0 0 12 12" className={cn('hidden size-3 text-suave transition-transform sm:block', aberto && 'rotate-180')} aria-hidden="true">
          <path d="m2.5 4.5 3.5 3.5 3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
        <span className="sr-only">Abrir menu da conta</span>
      </button>
      {aberto && (
        <div
          role="menu"
          className="animar-menu absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-rosa/15 bg-white/95 p-1.5 shadow-[0_24px_48px_-24px_rgba(94,26,50,0.45)] backdrop-blur-xl"
        >
          <div className="relative mb-1 flex items-center gap-3 overflow-hidden rounded-xl bg-[linear-gradient(120deg,#fbf1f4,#f4e4e9)] px-3 py-3">
            <Borboleta tamanho={64} className="pointer-events-none absolute -right-2 -bottom-3 rotate-[-12deg] text-rosa/[0.12]" />
            <Avatar nome={usuario?.nome} foto={foto} tamanho="md" className="relative" />
            <div className="relative min-w-0">
              <p className="flex items-center gap-2 text-sm font-semibold text-vinho-escuro">
                <span className="truncate">{usuario?.nome}</span>
                {premium && <SeloPremium />}
              </p>
              <p className="truncate text-xs text-tinta-2">{usuario?.email}</p>
            </div>
          </div>
          <Link role="menuitem" to={config.perfil.para} className={item} onClick={() => setAberto(false)}>
            <span className={chip}>
              <Icone nome={config.perfil.icone ?? 'perfil'} tamanho={16} />
            </span>
            {config.perfil.rotulo}
          </Link>
          <Link role="menuitem" to={config.configuracoes} className={item} onClick={() => setAberto(false)}>
            <span className={chip}>
              <Icone nome="engrenagem" tamanho={16} />
            </span>
            Configurações
          </Link>
          <div className="my-1 h-px bg-rosa/10" role="presentation" />
          <button role="menuitem" type="button" className={cn(item, 'hover:bg-erro-claro hover:text-erro')} onClick={aoSair}>
            <span className={cn(chip, 'group-hover:text-erro')}>
              <Icone nome="sair" tamanho={16} />
            </span>
            Sair
          </button>
        </div>
      )}
    </div>
  )
}

function BuscaGeral({ busca }) {
  const navigate = useNavigate()
  const [termo, setTermo] = useState('')

  function enviar(e) {
    e.preventDefault()
    navigate(busca.para(termo.trim()))
  }

  return (
    <form role="search" onSubmit={enviar} className="relative hidden w-full max-w-md sm:block">
      <Icone nome="busca" tamanho={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-rosa" />
      <input
        type="search"
        value={termo}
        onChange={(e) => setTermo(e.target.value)}
        placeholder={busca.placeholder}
        aria-label={busca.rotulo}
        className="h-11 w-full rounded-full border border-rosa/15 bg-white/70 pr-4 pl-11 text-sm text-tinta placeholder:text-suave transition-[border-color,box-shadow,background-color] duration-300 hover:border-rosa/40 focus:border-rosa focus:bg-white focus:ring-4 focus:ring-rosa/15 focus:outline-none"
      />
    </form>
  )
}

function useNaoLidas(ativo = true, contar = contarNaoLidas, evento = EVENTO_NOTIFICACOES) {
  const { pathname } = useLocation()
  const [total, setTotal] = useState(0)
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    const atualizar = () => setVersao((v) => v + 1)
    const relogio = setInterval(() => document.visibilityState === 'visible' && atualizar(), 60000)
    window.addEventListener(evento, atualizar)
    return () => {
      clearInterval(relogio)
      window.removeEventListener(evento, atualizar)
    }
  }, [evento])

  useEffect(() => {
    if (!ativo) return
    let vivo = true
    contar()
      .then((n) => vivo && setTotal(n))
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [pathname, versao, ativo, contar])

  return total
}

function LayoutPrivado({ config, usuario, foto, contexto, faixa, premium = false }) {
  const { pathname: paginaAtual } = useLocation()
  const naoLidas = useNaoLidas(Boolean(config.notificacoes))
  const mensagensNaoLidas = useNaoLidas(Boolean(config.mensagens), contarMensagensNaoLidas, EVENTO_MENSAGENS)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [recolhido, setRecolhido] = useState(() => lerRecolhido(config.chavePreferencia))
  const [gaveta, setGaveta] = useState(false)
  const botaoFecharGaveta = useRef(null)

  // Uma conexão de tempo real por aba: mensagens, digitação, entrega e presença.
  useEffect(() => iniciarTempoReal(), [])
  useEffect(
    () =>
      ouvirTempoReal(['mensagem', 'lida', 'conversa'], (dados, tipo) => {
        if (tipo === 'mensagem' && dados?.propria) return
        window.dispatchEvent(new Event(EVENTO_MENSAGENS))
        if (tipo === 'mensagem') window.dispatchEvent(new Event(EVENTO_NOTIFICACOES))
      }),
    []
  )

  const [paginaAnterior, setPaginaAnterior] = useState(pathname)
  if (paginaAnterior !== pathname) {
    setPaginaAnterior(pathname)
    setGaveta(false)
  }
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  useEffect(() => {
    if (!gaveta) return
    botaoFecharGaveta.current?.focus()
    const esc = (e) => e.key === 'Escape' && setGaveta(false)
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [gaveta])

  function alternarMenu() {
    setRecolhido((v) => {
      try {
        localStorage.setItem(config.chavePreferencia, v ? '0' : '1')
      } catch {
      }
      return !v
    })
  }

  function handleSair() {
    sair()
    navigate(config.aoSair ?? '/login', { replace: true })
  }

  const atalho =
    'grid size-10 place-items-center rounded-full border border-transparent text-tinta-2 transition-[background-color,color,border-color,transform] duration-300 hover:-translate-y-px hover:border-rosa/20 hover:bg-white/80 hover:text-vinho aria-[current=page]:border-rosa/20 aria-[current=page]:bg-blush aria-[current=page]:text-vinho'

  return (
    <div className="area-bloom fundo-bloom relative isolate min-h-screen overflow-x-clip">
      {/* Borboleta da Bloom grande e translúcida ao fundo, como nas telas de acesso */}
      <Borboleta
        tamanho={100}
        className="pointer-events-none fixed -right-[22vw] bottom-[-8vh] -z-10 h-auto w-[80vw] rotate-[-10deg] text-[#d98ba3] opacity-[0.10] lg:-right-[6vw] lg:w-[min(46vw,100vh)]"
      />
      <a
        href="#conteudo"
        className="sr-only z-[70] rounded-md bg-vinho px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Pular para o conteúdo
      </a>

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-rosa/10 bg-white/75 backdrop-blur-xl transition-[width] duration-300 ease-out lg:flex',
          recolhido ? 'w-[76px]' : 'w-64'
        )}
      >
        <div className={cn('flex h-16 shrink-0 items-center border-b border-rosa/10', recolhido ? 'justify-center px-2' : 'justify-between pr-3 pl-6')}>
          {!recolhido && (
            <Link to={config.inicio} aria-label="BLOOM, ir para o início" className="flex items-center gap-2 rounded-sm">
              <Logo />
              {config.selo && <span className="rounded-full bg-blush px-2 py-0.5 text-[10px] font-bold tracking-wide text-vinho uppercase ring-1 ring-rosa/15">{config.selo}</span>}
            </Link>
          )}
          <button
            type="button"
            onClick={alternarMenu}
            aria-expanded={!recolhido}
            aria-label={recolhido ? 'Expandir menu lateral' : 'Recolher menu lateral'}
            title={recolhido ? 'Expandir menu' : 'Recolher menu'}
            className="grid size-10 place-items-center rounded-xl text-tinta-2 transition-colors hover:bg-blush/70 hover:text-vinho"
          >
            {recolhido ? (
              <Borboleta tamanho={24} className="text-vinho" />
            ) : (
              <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <rect x="3" y="3.5" width="14" height="13" rx="2" />
                <path d="M8 3.5v13M13.5 8 11.5 10l2 2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </button>
        </div>
        <ConteudoMenu config={config} recolhido={recolhido} aoSair={handleSair} usuario={usuario} foto={foto} premium={premium} />
      </aside>

      <div className={cn('transition-[padding] duration-300 ease-out', recolhido ? 'lg:pl-[76px]' : 'lg:pl-64')}>
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-rosa/10 bg-white/70 px-4 backdrop-blur-xl sm:px-6 lg:px-10">
          <button
            type="button"
            className="grid size-10 shrink-0 place-items-center rounded-xl text-vinho-escuro transition-colors hover:bg-blush/70 lg:hidden"
            aria-label="Abrir menu"
            aria-expanded={gaveta}
            aria-controls={config.idGaveta}
            onClick={() => setGaveta(true)}
          >
            <Icone nome="menu" tamanho={22} />
          </button>
          <Link to={config.inicio} className="shrink-0 sm:hidden max-[359px]:[&_span]:hidden" aria-label="BLOOM, ir para o início">
            <Logo tamanho={22} />
          </Link>

          <BuscaGeral busca={config.busca} />

          <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1">
            <BotaoTema />
            {config.mensagens && (
              <NavLink
                to={config.mensagens}
                className={cn(atalho, 'relative')}
                aria-label={mensagensNaoLidas ? `Mensagens: ${mensagensNaoLidas} não lidas` : 'Mensagens'}
                title="Mensagens"
              >
                <Icone nome="mensagem" tamanho={20} />
                {mensagensNaoLidas > 0 && (
                  <span aria-hidden="true" className="absolute top-0.5 right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-[linear-gradient(120deg,var(--color-rosa),var(--color-vinho))] px-1 text-[10px] leading-none font-bold text-white ring-2 ring-white motion-safe:animate-[surgir_0.4s_var(--ease-bloom)_both]">
                    {mensagensNaoLidas > 9 ? '9+' : mensagensNaoLidas}
                  </span>
                )}
              </NavLink>
            )}
            {config.notificacoes && (
            <NavLink
              to={config.notificacoes}
              className={cn(atalho, 'relative')}
              aria-label={naoLidas ? `Notificações: ${naoLidas} não lidas` : 'Notificações'}
              title="Notificações"
            >
              <Icone nome="sino" tamanho={20} />
              {naoLidas > 0 && (
                <span aria-hidden="true" className="absolute top-0.5 right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-[linear-gradient(120deg,var(--color-rosa),var(--color-vinho))] px-1 text-[10px] leading-none font-bold text-white ring-2 ring-white motion-safe:animate-[surgir_0.4s_var(--ease-bloom)_both]">
                  {naoLidas > 9 ? '9+' : naoLidas}
                </span>
              )}
            </NavLink>
            )}
            <MenuConta usuario={usuario} foto={foto} config={config} aoSair={handleSair} premium={premium} />
          </div>
        </header>

        <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-6xl px-4 py-8 focus:outline-none sm:px-6 lg:px-10 lg:py-10">
          {faixa}
          <div key={paginaAtual.split('/').slice(0, 3).join('/')} className="animar-pagina">
            <Outlet context={contexto} />
          </div>
        </main>
      </div>

      <div
        id={config.idGaveta}
        className={cn('fixed inset-0 z-[60] lg:hidden', gaveta ? 'visible' : 'invisible delay-300')}
        aria-hidden={!gaveta}
        inert={!gaveta}
      >
        <button
          type="button"
          tabIndex={-1}
          className={cn('absolute inset-0 bg-vinho-escuro/30 backdrop-blur-[2px] transition-opacity duration-300', gaveta ? 'opacity-100' : 'opacity-0')}
          aria-label="Fechar menu"
          onClick={() => setGaveta(false)}
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className={cn(
            'absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col overflow-hidden bg-[linear-gradient(170deg,#ffffff,#fbf1f4)] shadow-gaveta transition-transform duration-300 ease-out',
            gaveta ? 'translate-x-0' : '-translate-x-full'
          )}
        >
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-rosa/10 pr-3 pl-6">
            <Logo tamanho={22} />
            <button
              ref={botaoFecharGaveta}
              type="button"
              className="grid size-10 place-items-center rounded-xl text-tinta-2 transition-colors hover:bg-blush/70 hover:text-vinho"
              aria-label="Fechar menu"
              onClick={() => setGaveta(false)}
            >
              <Icone nome="fechar" tamanho={20} />
            </button>
          </div>
          <ConteudoMenu
            config={config}
            recolhido={false}
            aoNavegar={() => setGaveta(false)}
            aoSair={handleSair}
            usuario={usuario}
            foto={foto}
            premium={premium}
          />
        </div>
      </div>
    </div>
  )
}

export default LayoutPrivado
