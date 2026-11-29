import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

import Icone from '../Icone'
import Avatar from '../comunidade/Avatar'
import { ICONE_TIPO } from '../comunidade/tipos'
import { FormularioDenuncia } from '../conta/Denunciar'
import SeloPremium from '../conta/SeloPremium'
import EnviarPublicacao from '../mensagens/EnviarPublicacao'
import Botao from '../ui/Botao'
import { Aviso } from '../ui/Campo'
import { JanelaPublicacao } from './Compositor'
import { MODELOS_CANDIDATA, MODELOS_EMPRESA } from '../../data/modelosPublicacao'
import GaleriaImagens from './GaleriaImagens'
import { useSessao } from '../../hooks/useSessao'
import { LIMITE_COMENTARIO, TIPOS, linkAssunto, seguirPerfil, tempoRelativo } from '../../services/comunidade'
import {
  apagarPublicacao,
  comentarPublicacao,
  curtirPublicacao,
  dataCompleta,
  definirSalva,
  excluirComentarioPublicacao,
  lerComentariosPublicacao,
  linkDaPublicacao,
  linkDoAutor,
  refDa,
} from '../../services/social'
import { cn } from '../../lib/cn'
import { comNegrito } from '../../lib/negrito'

const rotuloTipo = (id) => TIPOS.find((t) => t.id === id)?.rotulo ?? id
const LIMITE_RESUMO = 320

// Aceita o formato novo (autor) e o antigo (autora), usado por algumas telas.
function normalizar(p) {
  const autor = p.autor ?? { ...p.autora, tipo: 'usuaria' }
  return {
    ...p,
    origem: p.origem ?? 'integrante',
    ref: refDa(p),
    imagens: p.imagens ?? (p.imagem ? [p.imagem] : []),
    autor: { ...autor, minha: Boolean(p.minha) },
    curtidas: p.curtidas ?? 0,
    comentarios: p.comentarios ?? 0,
    compartilhamentos: p.compartilhamentos ?? 0,
    salva: Boolean(p.salva),
  }
}

function useMenu() {
  const [aberto, setAberto] = useState(false)
  const caixa = useRef(null)
  useEffect(() => {
    if (!aberto) return undefined
    const fora = (e) => !caixa.current?.contains(e.target) && setAberto(false)
    const esc = (e) => e.key === 'Escape' && setAberto(false)
    document.addEventListener('mousedown', fora)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', fora)
      document.removeEventListener('keydown', esc)
    }
  }, [aberto])
  return { aberto, setAberto, caixa }
}

function Menu({ rotulo, itens, pequeno = false }) {
  const { aberto, setAberto, caixa } = useMenu()
  const visiveis = itens.filter(Boolean)
  if (!visiveis.length) return null
  return (
    <div ref={caixa} className="relative shrink-0">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={aberto}
        aria-label={rotulo}
        onClick={() => setAberto((v) => !v)}
        className={cn(
          'grid place-items-center rounded-full text-suave transition-colors hover:bg-blush/70 hover:text-vinho-escuro aria-expanded:bg-blush aria-expanded:text-vinho',
          pequeno ? 'size-7' : 'size-9'
        )}
      >
        <Icone nome="mais_opcoes" tamanho={pequeno ? 16 : 20} />
      </button>
      {aberto && (
        <div role="menu" className="animar-menu absolute right-0 z-30 mt-1 w-56 overflow-hidden rounded-2xl border border-rosa/15 bg-white/95 p-1.5 shadow-[0_24px_48px_-24px_rgba(94,26,50,0.45)] backdrop-blur-xl">
          {visiveis.map((item) => (
            <button
              key={item.rotulo}
              role="menuitem"
              type="button"
              onClick={() => {
                setAberto(false)
                item.aoClicar()
              }}
              className={cn(
                'flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors',
                item.perigo ? 'text-erro hover:bg-erro-claro' : 'text-tinta-2 hover:bg-blush/70 hover:text-vinho-escuro'
              )}
            >
              <Icone nome={item.icone} tamanho={16} /> {item.rotulo}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

const HASHTAG = /(^|[^\p{L}\p{N}_&/])#([\p{L}\p{N}_]{2,40})/gu
function Texto({ texto, visao }) {
  const partes = []
  let ultimo = 0
  for (const m of texto.matchAll(HASHTAG)) {
    const inicio = m.index + m[1].length
    if (inicio > ultimo) partes.push(...comNegrito(texto.slice(ultimo, inicio), ultimo))
    const destino = visao === 'empresa' ? `/empresa/explorar?visao=publicacoes&q=${encodeURIComponent(`#${m[2]}`)}` : linkAssunto(m[2])
    partes.push(
      <Link key={inicio} to={destino} className="font-semibold text-rosa hover:text-vinho hover:underline">
        #{m[2]}
      </Link>
    )
    ultimo = inicio + m[2].length + 1
  }
  if (ultimo < texto.length) partes.push(...comNegrito(texto.slice(ultimo), ultimo))
  return partes
}

function NomeAutor({ autor, link, className }) {
  const conteudo = <span className="truncate">{autor.nome}</span>
  return link ? (
    <Link to={link} className={cn('flex min-w-0 items-center font-bold text-tinta transition-colors hover:text-vinho', className)}>
      {conteudo}
    </Link>
  ) : (
    <span className={cn('flex min-w-0 items-center font-bold text-tinta', className)}>{conteudo}</span>
  )
}

function SelosAutor({ autor }) {
  return (
    <>
      {autor.tipo === 'empresa' && (
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-vinho-escuro px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase">
          <Icone nome="predio" tamanho={11} /> Empresa
        </span>
      )}
      {autor.verificada && (
        <span title="Empresa verificada" className="grid size-4 shrink-0 place-items-center rounded-full bg-rosa text-white">
          <Icone nome="check" tamanho={10} />
          <span className="sr-only">Verificada</span>
        </span>
      )}
      {autor.premium && <SeloPremium compacto className="size-4" />}
    </>
  )
}

export function Comentarios({ publicacao, visao, aoMudarTotal, aoErro }) {
  const sessao = useSessao()
  const [lista, setLista] = useState(null)
  const [novo, setNovo] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [excluindo, setExcluindo] = useState(null)
  const [denunciando, setDenunciando] = useState(null)
  const campo = useRef(null)

  useEffect(() => {
    let ativo = true
    lerComentariosPublicacao(publicacao.ref)
      .then((r) => ativo && setLista(r.comentarios))
      .catch((e) => {
        if (!ativo) return
        aoErro(e.message)
        setLista([])
      })
    campo.current?.focus({ preventScroll: true })
    return () => {
      ativo = false
    }
  }, [publicacao.ref, aoErro])

  async function enviar(evento) {
    evento.preventDefault()
    if (!novo.trim() || enviando) return
    setEnviando(true)
    try {
      const r = await comentarPublicacao(publicacao.ref, novo.trim())
      setLista((l) => [...(l ?? []), r.comentario])
      aoMudarTotal(r.comentarios)
      setNovo('')
    } catch (e) {
      aoErro(e.message)
    } finally {
      setEnviando(false)
    }
  }

  async function excluir(c) {
    try {
      const r = await excluirComentarioPublicacao(c.id)
      setLista((l) => l.filter((x) => x.id !== c.id))
      aoMudarTotal(r.comentarios)
      setExcluindo(null)
    } catch (e) {
      aoErro(e.message)
    }
  }

  return (
    <div className="mt-3 rounded-2xl border border-rosa/10 bg-[linear-gradient(180deg,rgba(251,241,244,0.7),rgba(255,255,255,0.6))] p-3 sm:p-4">
      {lista === null ? (
        <div className="flex flex-col gap-3" aria-busy="true" aria-label="Carregando comentários">
          {[0, 1].map((i) => (
            <div key={i} className="flex gap-3">
              <span className="size-9 shrink-0 animate-pulse rounded-full bg-blush" />
              <span className="h-12 flex-1 animate-pulse rounded-2xl bg-blush/60" />
            </div>
          ))}
        </div>
      ) : lista.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-suave">
          <Icone nome="mensagem" tamanho={16} className="text-rosa" /> Ainda não há comentários. Comece a conversa.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {lista.map((c) => {
            const link = linkDoAutor({ ...c.autor, minha: c.minha }, visao)
            return (
              <li key={c.id} className="flex animate-[entrar_.35s_var(--ease-bloom)_both] gap-2.5">
                {link ? (
                  <Link to={link} className="shrink-0 rounded-full" aria-label={`Ver o perfil de ${c.autor.nome}`}>
                    <Avatar nome={c.autor.nome} foto={c.autor.foto} tamanho="sm" className={c.autor.tipo === 'empresa' ? 'rounded-lg' : undefined} />
                  </Link>
                ) : (
                  <Avatar nome={c.autor.nome} foto={c.autor.foto} tamanho="sm" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="rounded-2xl rounded-tl-md border border-rosa/10 bg-white px-3.5 py-2.5">
                    <div className="flex items-start gap-2">
                      <p className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm">
                        <NomeAutor autor={c.autor} link={link} className="text-sm" />
                        {c.autor.tipo === 'empresa' && <span className="rounded-full bg-blush px-1.5 text-[10px] font-bold text-vinho uppercase">Empresa</span>}
                        <time dateTime={c.criadoEm} title={dataCompleta(c.criadoEm)} className="text-xs text-suave">
                          · {tempoRelativo(c.criadoEm)}
                        </time>
                      </p>
                      <Menu
                        pequeno
                        rotulo="Opções do comentário"
                        itens={[
                          c.podeExcluir && { rotulo: 'Excluir comentário', icone: 'lixeira', perigo: true, aoClicar: () => setExcluindo(c.id) },
                          !c.minha && c.idDenuncia && { rotulo: 'Denunciar comentário', icone: 'info', aoClicar: () => setDenunciando(c.id) },
                        ]}
                      />
                    </div>
                    <p className="mt-0.5 text-sm leading-relaxed break-words whitespace-pre-line text-tinta-2">{c.texto}</p>
                  </div>
                  {denunciando === c.id && <FormularioDenuncia alvoTipo="comentario" alvoId={c.idDenuncia} aoFechar={() => setDenunciando(null)} className="mt-2" />}
                  {excluindo === c.id && (
                    <div role="alertdialog" aria-label="Confirmar exclusão do comentário" className="mt-2 flex flex-wrap items-center gap-2 rounded-xl bg-erro-claro px-3 py-2 text-sm">
                      <span className="flex-1 font-semibold text-erro">Excluir este comentário?</span>
                      <Botao tamanho="sm" className="h-8 bg-erro hover:bg-erro/90" onClick={() => excluir(c)}>
                        Excluir
                      </Botao>
                      <Botao tamanho="sm" variante="secundario" className="h-8" onClick={() => setExcluindo(null)}>
                        Cancelar
                      </Botao>
                    </div>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <form onSubmit={enviar} className="mt-4 flex items-center gap-2.5">
        <Avatar nome={sessao?.usuario?.nome} tamanho="sm" className="max-sm:hidden" />
        <label htmlFor={`comentario-${publicacao.ref}`} className="sr-only">
          Escreva um comentário
        </label>
        <div className="relative flex-1">
          <input
            ref={campo}
            id={`comentario-${publicacao.ref}`}
            value={novo}
            onChange={(e) => setNovo(e.target.value)}
            maxLength={LIMITE_COMENTARIO}
            placeholder="Adicione um comentário…"
            autoComplete="off"
            className="h-11 w-full rounded-full border border-rosa/15 bg-white pr-12 pl-4 text-sm text-tinta placeholder:text-suave transition-[border-color,box-shadow] duration-300 hover:border-rosa/40 focus:border-rosa focus:ring-4 focus:ring-rosa/15 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!novo.trim() || enviando}
            aria-label="Enviar comentário"
            className="absolute top-1/2 right-1.5 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-rosa text-white shadow-[0_6px_14px_-8px_rgba(156,74,99,0.9)] transition-[background-color,transform,opacity] duration-300 hover:scale-105 hover:bg-vinho disabled:scale-90 disabled:opacity-0"
          >
            <Icone nome="compartilhar" tamanho={15} />
          </button>
        </div>
      </form>
    </div>
  )
}

/**
 * Publicação no estilo do Instagram, com a identidade da Bloom.
 * Serve para publicações de candidatas e de empresas, vistas por candidatas ou por empresas.
 */
function CartaoPost({ publicacao, aoExcluir, aoAtualizar, acoesExtras = [], comentariosAbertos = false, variante = 'cartao', className }) {
  const sessao = useSessao()
  const visao = sessao?.usuario?.tipo === 'empresa' ? 'empresa' : 'candidata'
  const [dados, setDados] = useState(() => normalizar(publicacao))
  const [abertos, setAbertos] = useState(comentariosAbertos)
  const [editando, setEditando] = useState(false)
  const [confirmando, setConfirmando] = useState(false)
  const [denunciando, setDenunciando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [expandido, setExpandido] = useState(false)
  const [seguindo, setSeguindo] = useState(Boolean(dados.autor.seguindo))
  const [coracao, setCoracao] = useState(0)
  const [pulso, setPulso] = useState(0)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    if (!aviso) return undefined
    const t = setTimeout(() => setAviso(''), 2600)
    return () => clearTimeout(t)
  }, [aviso])

  const autor = dados.autor
  const linkAutor = linkDoAutor(autor, visao)
  const daEmpresa = autor.tipo === 'empresa'

  async function curtir() {
    const antes = { curtiu: dados.curtiu, curtidas: dados.curtidas }
    setPulso((v) => v + 1)
    setErro('')
    setDados((d) => ({ ...d, curtiu: !d.curtiu, curtidas: d.curtidas + (d.curtiu ? -1 : 1) }))
    try {
      const r = await curtirPublicacao(dados.ref)
      setDados((d) => ({ ...d, curtiu: r.curtiu, curtidas: r.curtidas }))
    } catch (e) {
      setDados((d) => ({ ...d, ...antes }))
      setErro(e.message)
    }
  }

  function curtirComDuploClique() {
    setCoracao((v) => v + 1)
    if (!dados.curtiu) curtir()
  }

  async function salvar() {
    const salvar = !dados.salva
    setDados((d) => ({ ...d, salva: salvar }))
    try {
      await definirSalva(dados.ref, salvar)
      setAviso(salvar ? (visao === 'candidata' ? 'Salva no seu perfil' : 'Publicação salva') : 'Removida dos salvos')
    } catch (e) {
      setDados((d) => ({ ...d, salva: !salvar }))
      setErro(e.message)
    }
  }

  async function seguir() {
    try {
      const r = await seguirPerfil(autor.id)
      setSeguindo(r.seguindo)
      if (r.seguindo) setAviso(`Agora você segue ${autor.nome.split(' ')[0]}`)
    } catch (e) {
      setErro(e.message)
    }
  }

  async function copiar(valor, mensagem) {
    try {
      await navigator.clipboard.writeText(valor)
      setAviso(mensagem)
    } catch {
      setAviso('Não foi possível copiar.')
    }
  }

  async function excluir() {
    setOcupado(true)
    setErro('')
    try {
      await apagarPublicacao(dados)
      aoExcluir?.(dados.id, dados.ref)
    } catch (e) {
      setErro(e.message)
      setOcupado(false)
      setConfirmando(false)
    }
  }

  const texto = dados.texto ?? ''
  const longo = texto.length > LIMITE_RESUMO
  const textoVisivel = longo && !expandido ? `${texto.slice(0, LIMITE_RESUMO).trimEnd()}…` : texto

  // Ações no estilo do X: cada uma com sua cor ao passar o mouse e o contador ao lado.
  const acao = (cor) =>
    cn(
      'group/acao inline-flex h-9 items-center gap-1 rounded-full pr-2.5 text-[13px] font-semibold text-suave tabular-nums transition-colors duration-300',
      cor
    )
  const bolha = 'grid size-9 place-items-center rounded-full transition-[background-color,transform] duration-300 group-hover/acao:scale-105'

  return (
    <article
      className={cn(
        'group/post relative animar-entrada',
        variante === 'linha'
          ? 'px-4 py-4 transition-colors duration-300 hover:bg-[linear-gradient(90deg,rgba(251,241,244,0.55),rgba(255,255,255,0))] sm:px-5'
          : 'overflow-hidden rounded-3xl border border-rosa/10 bg-white px-4 py-4 shadow-[0_1px_2px_rgba(94,26,50,0.04),0_18px_40px_-30px_rgba(94,26,50,0.45)] sm:px-5',
        className
      )}
      aria-label={`Publicação de ${autor.nome}`}
    >
      {daEmpresa && dados.tipo === 'oportunidade' && (
        <span aria-hidden="true" className="absolute inset-y-4 left-0 w-[3px] rounded-r-full bg-[linear-gradient(180deg,var(--color-vinho),var(--color-rosa),#f2c9d5)]" />
      )}

      <div className="flex gap-3">
        <Link
          to={linkAutor ?? '#'}
          aria-label={`Ver o perfil de ${autor.nome}`}
          className={cn(
            'h-fit shrink-0 bg-[conic-gradient(from_200deg,#e3a1b5,var(--color-rosa),var(--color-vinho),#e3a1b5)] p-[2px] transition-transform duration-300 hover:scale-105',
            daEmpresa ? 'rounded-2xl' : 'rounded-full'
          )}
        >
          <span className={cn('block bg-white p-[2px]', daEmpresa ? 'rounded-[14px]' : 'rounded-full')}>
            <Avatar nome={autor.nome} foto={autor.foto} tamanho="md" className={daEmpresa ? 'rounded-xl' : undefined} />
          </span>
        </Link>

        <div className="min-w-0 flex-1">
          <header className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <p className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[15px] leading-snug">
                <NomeAutor autor={autor} link={linkAutor} className="max-w-full" />
                <SelosAutor autor={autor} />
                <span aria-hidden="true" className="text-suave">·</span>
                <Link to={linkDaPublicacao(dados, visao)} className="shrink-0 text-sm text-suave hover:text-vinho hover:underline">
                  <time dateTime={dados.criadaEm} title={dataCompleta(dados.criadaEm)}>
                    {tempoRelativo(dados.criadaEm)}
                  </time>
                </Link>
                {dados.editadaEm && <span className="shrink-0 text-xs text-suave">(editada)</span>}
              </p>
              <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[13px] text-suave">
                <span className="truncate">{autor.detalhe || (daEmpresa ? 'Empresa' : 'Integrante da Bloom')}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-rosa">
                  <Icone nome={ICONE_TIPO[dados.tipo] ?? 'info'} tamanho={12} /> {rotuloTipo(dados.tipo)}
                </span>
              </p>
            </div>
            {visao === 'candidata' && !daEmpresa && !dados.minha && !seguindo && (
              <button
                type="button"
                onClick={seguir}
                aria-label={`Seguir ${autor.nome}`}
                className="h-8 shrink-0 rounded-full bg-vinho-escuro px-3.5 text-xs font-bold text-white opacity-90 shadow-[0_8px_18px_-10px_rgba(94,26,50,0.9)] transition-[background-color,opacity] duration-300 hover:bg-rosa hover:opacity-100"
              >
                Seguir
              </button>
            )}
            <Menu
              rotulo="Mais opções da publicação"
              itens={[
                { rotulo: dados.salva ? 'Remover dos salvos' : 'Salvar publicação', icone: 'salvar', aoClicar: salvar },
                { rotulo: 'Copiar link', icone: 'link', aoClicar: () => copiar(`${window.location.origin}${linkDaPublicacao(dados, visao)}`, 'Link copiado') },
                texto && { rotulo: 'Copiar texto', icone: 'documento', aoClicar: () => copiar(texto, 'Texto copiado') },
                dados.minha && { rotulo: 'Editar publicação', icone: 'editar', aoClicar: () => setEditando(true) },
                !dados.minha && { rotulo: 'Denunciar publicação', icone: 'info', aoClicar: () => setDenunciando(true) },
                ...acoesExtras.map((x) => ({ rotulo: x.rotulo, icone: x.icone ?? 'fechar', aoClicar: x.aoClicar })),
                dados.minha && { rotulo: 'Excluir publicação', icone: 'lixeira', perigo: true, aoClicar: () => setConfirmando(true) },
              ]}
            />
          </header>

          {texto && (
            <p className="mt-2 text-[15px] leading-relaxed break-words whitespace-pre-line text-tinta">
              <Texto texto={textoVisivel} visao={visao} />
              {longo && (
                <button type="button" onClick={() => setExpandido((v) => !v)} className="ml-1 font-semibold text-rosa hover:text-vinho">
                  {expandido ? 'ver menos' : 'ver mais'}
                </button>
              )}
            </p>
          )}

          {dados.imagens.length > 0 && (
            <GaleriaImagens
              imagens={dados.imagens}
              descricao={`Imagem publicada por ${autor.nome}`}
              aoDuploClique={curtirComDuploClique}
              className="mt-3 rounded-2xl border border-rosa/10 shadow-[0_14px_30px_-24px_rgba(94,26,50,0.55)]"
            >
              {coracao > 0 && (
                <span key={coracao} aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center">
                  <Icone nome="coracao" preenchido tamanho={96} className="animate-[curtir-grande_.9s_var(--ease-bloom)_both] text-white drop-shadow-[0_8px_24px_rgba(94,26,50,0.55)]" />
                </span>
              )}
            </GaleriaImagens>
          )}

          {denunciando && (
            <FormularioDenuncia alvoTipo={dados.origem === 'empresa' ? 'publicacao_empresa' : 'publicacao'} alvoId={dados.id} aoFechar={() => setDenunciando(false)} className="mt-3" />
          )}

          {confirmando && (
            <div role="alertdialog" aria-label="Confirmar exclusão" className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl bg-erro-claro px-4 py-3 text-sm">
              <span className="flex-1 font-semibold text-erro">Excluir esta publicação? Não dá para desfazer.</span>
              <Botao tamanho="sm" className="bg-erro hover:bg-erro/90" onClick={excluir} disabled={ocupado}>
                Excluir
              </Botao>
              <Botao tamanho="sm" variante="secundario" onClick={() => setConfirmando(false)}>
                Cancelar
              </Botao>
            </div>
          )}

          <div className="-ml-2 mt-2 flex max-w-md items-center justify-between">
            <button
              type="button"
              onClick={() => setAbertos((v) => !v)}
              aria-expanded={abertos}
              aria-label={`Comentários (${dados.comentarios})`}
              className={acao(cn('hover:text-vinho', abertos && 'text-vinho'))}
            >
              <span className={cn(bolha, 'group-hover/acao:bg-blush', abertos && 'bg-blush')}>
                <Icone nome="mensagem" tamanho={19} />
              </span>
              {dados.comentarios || ''}
            </button>
            <button type="button" onClick={() => setEnviando(true)} aria-label={`Compartilhar pela Bloom (${dados.compartilhamentos})`} title="Enviar por mensagem" className={acao('hover:text-sucesso')}>
              <span className={cn(bolha, 'group-hover/acao:bg-sucesso-claro')}>
                <Icone nome="compartilhar" tamanho={18} className="transition-transform duration-300 group-hover/acao:translate-x-0.5 group-hover/acao:-translate-y-0.5" />
              </span>
              {dados.compartilhamentos || ''}
            </button>
            <button
              type="button"
              onClick={curtir}
              aria-pressed={dados.curtiu}
              aria-label={`${dados.curtiu ? 'Descurtir' : 'Curtir'} (${dados.curtidas})`}
              className={acao(cn('hover:text-rosa', dados.curtiu && 'text-rosa'))}
            >
              <span className={cn(bolha, 'group-hover/acao:bg-blush')}>
                <span key={pulso} className={cn('inline-flex', pulso > 0 && 'animate-[pulsar_.45s_ease-out]')}>
                  <Icone nome="coracao" tamanho={20} preenchido={dados.curtiu} />
                </span>
              </span>
              {dados.curtidas || ''}
            </button>
            <button
              type="button"
              onClick={salvar}
              aria-pressed={dados.salva}
              aria-label={dados.salva ? 'Remover dos salvos' : 'Salvar publicação'}
              title={dados.salva ? 'Remover dos salvos' : 'Salvar'}
              className={acao(cn('hover:text-vinho', dados.salva && 'text-vinho'))}
            >
              <span className={cn(bolha, 'group-hover/acao:bg-blush')}>
                <Icone nome="salvar" tamanho={19} preenchido={dados.salva} className={cn('transition-transform duration-300', dados.salva && 'scale-110')} />
              </span>
            </button>
          </div>

          {aviso && (
            <p role="status" className="mt-1 inline-flex animate-[surgir_.3s_var(--ease-bloom)_both] items-center gap-1 rounded-full bg-sucesso-claro px-2.5 py-1 text-xs font-bold text-sucesso">
              <Icone nome="check" tamanho={13} /> {aviso}
            </p>
          )}

          {erro && (
            <Aviso tipo="erro" className="mt-2">
              {erro}
            </Aviso>
          )}

          {dados.comentarios > 0 && !abertos && (
            <button type="button" onClick={() => setAbertos(true)} className="mt-1 text-[13px] text-suave transition-colors hover:text-vinho">
              Ver {dados.comentarios === 1 ? 'o comentário' : `os ${dados.comentarios} comentários`}
            </button>
          )}

          {abertos && <Comentarios publicacao={dados} visao={visao} aoErro={setErro} aoMudarTotal={(n) => setDados((d) => ({ ...d, comentarios: n }))} />}
        </div>
      </div>

      {enviando && (
        <EnviarPublicacao
          daEmpresa={visao === 'empresa'}
          referencia={dados.ref}
          previa={{ autor: autor.nome, texto }}
          aoFechar={() => setEnviando(false)}
          aoEnviar={() => setDados((d) => ({ ...d, compartilhamentos: d.compartilhamentos + 1 }))}
        />
      )}

      {editando && (
        <JanelaPublicacao
          autor={autor}
          comoEmpresa={daEmpresa}
          existente={dados}
          modelos={daEmpresa ? MODELOS_EMPRESA : MODELOS_CANDIDATA}
          aoFechar={() => setEditando(false)}
          aoConcluir={(nova) => {
            const atualizada = normalizar({ ...dados, ...nova })
            setDados(atualizada)
            setEditando(false)
            setAviso('Publicação atualizada')
            aoAtualizar?.(atualizada)
          }}
        />
      )}
    </article>
  )
}

export default CartaoPost
