import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import Icone from '../Icone'
import { Borboleta } from '../Logo'
import Avatar from '../comunidade/Avatar'
import { ICONE_TIPO } from '../comunidade/tipos'
import Botao from '../ui/Botao'
import { Aviso } from '../ui/Campo'
import GaleriaImagens from './GaleriaImagens'
import { LIMITE_PUBLICACAO, TIPOS } from '../../services/comunidade'
import { ACEITAR_IMAGEM, prepararImagem } from '../../services/imagemPublicacao'
import { MAX_IMAGENS, gravarPublicacao } from '../../services/social'
import { urlImagem } from '../../services/api'
import { cn } from '../../lib/cn'
import { comNegrito } from '../../lib/negrito'

const rotuloTipo = (id) => TIPOS.find((t) => t.id === id)?.rotulo ?? id

// Anel que enche conforme o texto se aproxima do limite (como no X).
function Contador({ usados }) {
  const pct = Math.min(1, usados / LIMITE_PUBLICACAO)
  const restantes = LIMITE_PUBLICACAO - usados
  const perto = restantes <= 100
  const r = 9
  const c = 2 * Math.PI * r
  return (
    <span className="inline-flex items-center gap-1.5" aria-live="polite">
      <svg viewBox="0 0 24 24" className="size-6 -rotate-90" aria-hidden="true">
        <circle cx="12" cy="12" r={r} fill="none" stroke="#f0dde3" strokeWidth="2.5" />
        <circle
          cx="12"
          cy="12"
          r={r}
          fill="none"
          stroke={restantes <= 0 ? 'var(--color-erro)' : perto ? 'var(--color-alerta)' : 'var(--color-rosa)'}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          className="transition-[stroke-dashoffset] duration-300"
        />
      </svg>
      <span className={cn('text-xs tabular-nums', perto ? 'font-semibold text-alerta' : 'text-suave')}>{perto ? restantes : `${usados}/${LIMITE_PUBLICACAO}`}</span>
    </span>
  )
}

function Previa({ autor, texto, tipo, imagens }) {
  return (
    <article className="overflow-hidden rounded-2xl border border-rosa/15 bg-white shadow-[0_14px_32px_-24px_rgba(94,26,50,0.4)]">
      <header className="flex items-center gap-3 p-4">
        <Avatar nome={autor.nome} foto={autor.foto} tamanho="md" className={autor.tipo === 'empresa' ? 'rounded-xl' : undefined} />
        <div className="min-w-0">
          <p className="truncate font-bold text-tinta">{autor.nome}</p>
          <p className="text-xs text-suave">Agora · {rotuloTipo(tipo)}</p>
        </div>
      </header>
      {texto.trim() && <p className="px-4 pb-4 text-[15px] leading-relaxed break-words whitespace-pre-line text-tinta">{comNegrito(texto, 0)}</p>}
      <GaleriaImagens imagens={imagens} descricao="Prévia da imagem" />
      <div className="flex items-center gap-4 px-4 py-3 text-suave" aria-hidden="true">
        <Icone nome="coracao" tamanho={21} />
        <Icone nome="mensagem" tamanho={21} />
        <Icone nome="compartilhar" tamanho={20} />
        <Icone nome="salvar" tamanho={20} className="ml-auto" />
      </div>
    </article>
  )
}

/**
 * Janela de criação/edição de publicação (candidata ou empresa).
 * `existente` abre em modo edição, com o texto, o tipo e as imagens atuais.
 */
export function JanelaPublicacao({ autor, comoEmpresa = false, existente, tipoInicial, modelos, aoConcluir, aoFechar }) {
  const idTitulo = useId()
  const [texto, setTexto] = useState(existente?.texto ?? '')
  const [tipo, setTipo] = useState(existente?.tipo ?? tipoInicial ?? (comoEmpresa ? 'oportunidade' : 'dica'))
  const [imagens, setImagens] = useState(() => (existente?.imagens ?? []).map((i) => ({ ...i })))
  const [vendoPrevia, setVendoPrevia] = useState(false)
  const [preparando, setPreparando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [descartando, setDescartando] = useState(false)
  const entrada = useRef(null)
  const caixaTexto = useRef(null)

  const original = useRef({ texto: existente?.texto ?? '', tipo, imagens: (existente?.imagens ?? []).map((i) => i.chave).join() })
  const alterado = texto !== original.current.texto || tipo !== original.current.tipo || imagens.map((i) => i.chave ?? i.dataUrl).join() !== original.current.imagens
  const vazio = !texto.trim() && imagens.length === 0
  const podeEnviar = !vazio && !enviando && !preparando && texto.length <= LIMITE_PUBLICACAO && (!existente || alterado)

  function pedirFechar() {
    if (alterado && !vazio && !enviando) setDescartando(true)
    else aoFechar()
  }

  useEffect(() => {
    const rolagem = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const anterior = document.activeElement
    caixaTexto.current?.focus()
    return () => {
      document.body.style.overflow = rolagem
      anterior?.focus?.()
    }
  }, [])

  useEffect(() => {
    const tecla = (e) => {
      if (e.key === 'Escape') pedirFechar()
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && podeEnviar) enviar()
    }
    document.addEventListener('keydown', tecla)
    return () => document.removeEventListener('keydown', tecla)
  })

  // Caixa de texto cresce com o conteúdo.
  useEffect(() => {
    const el = caixaTexto.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 320)}px`
  }, [texto, vendoPrevia])

  async function escolher(evento) {
    const arquivos = [...(evento.target.files ?? [])]
    evento.target.value = ''
    if (!arquivos.length) return
    const vagas = MAX_IMAGENS - imagens.length
    if (vagas <= 0) return setErro(`Use até ${MAX_IMAGENS} imagens por publicação.`)
    setErro(arquivos.length > vagas ? `Só cabem mais ${vagas} ${vagas === 1 ? 'imagem' : 'imagens'}. As demais foram ignoradas.` : '')
    setPreparando(true)
    try {
      const prontas = []
      for (const arquivo of arquivos.slice(0, vagas)) prontas.push(await prepararImagem(arquivo))
      setImagens((lista) => [...lista, ...prontas].slice(0, MAX_IMAGENS))
    } catch (e) {
      setErro(e.message)
    } finally {
      setPreparando(false)
    }
  }

  function mover(indice, passo) {
    setImagens((lista) => {
      const nova = [...lista]
      const destino = indice + passo
      if (destino < 0 || destino >= nova.length) return lista
      ;[nova[indice], nova[destino]] = [nova[destino], nova[indice]]
      return nova
    })
  }

  async function enviar(evento) {
    evento?.preventDefault?.()
    if (!podeEnviar) return
    setEnviando(true)
    setErro('')
    try {
      const publicacao = await gravarPublicacao({ comoEmpresa, existente, texto, tipo, imagens })
      aoConcluir(publicacao)
    } catch (e) {
      setErro(e.message)
      setEnviando(false)
    }
  }

  const titulo = existente ? 'Editar publicação' : 'Nova publicação'

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-vinho-escuro/30 backdrop-blur-[3px] sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && pedirFechar()}
    >
      <form
        onSubmit={enviar}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        className="relative flex max-h-[94dvh] w-full max-w-xl animate-[subirModal_.32s_cubic-bezier(.2,.8,.2,1)] flex-col overflow-hidden rounded-t-3xl border border-rosa/15 bg-[linear-gradient(180deg,#ffffff,#fdf7f9)] shadow-[0_30px_60px_-30px_rgba(94,26,50,0.55)] sm:rounded-3xl"
      >
        <Borboleta tamanho={160} className="pointer-events-none absolute -right-10 -bottom-10 rotate-[-14deg] text-rosa/[0.05]" />

        <header className="relative flex items-center gap-2 border-b border-rosa/10 px-3 py-2.5 sm:px-4">
          <Botao variante="fantasma" tamanho="sm" onClick={pedirFechar} disabled={enviando}>
            Cancelar
          </Botao>
          <h2 id={idTitulo} className="flex-1 text-center font-display text-lg text-vinho-escuro">
            {titulo}
          </h2>
          <Botao type="submit" tamanho="sm" className="px-4" disabled={!podeEnviar}>
            {enviando ? (existente ? 'Salvando…' : 'Publicando…') : existente ? 'Salvar' : 'Publicar'}
          </Botao>
        </header>

        <div role="tablist" aria-label="Etapas da publicação" className="relative mx-auto mt-3 flex w-fit rounded-full border border-rosa/15 bg-white/70 p-1">
          {[
            { id: false, rotulo: 'Escrever', icone: 'editar' },
            { id: true, rotulo: 'Pré-visualizar', icone: 'olho' },
          ].map((aba) => (
            <button
              key={aba.rotulo}
              type="button"
              role="tab"
              aria-selected={vendoPrevia === aba.id}
              onClick={() => setVendoPrevia(aba.id)}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition-[background-color,color] duration-300',
                vendoPrevia === aba.id ? 'bg-[linear-gradient(120deg,var(--color-rosa),var(--color-vinho))] text-white shadow' : 'text-tinta-2 hover:text-vinho-escuro'
              )}
            >
              <Icone nome={aba.icone} tamanho={14} /> {aba.rotulo}
            </button>
          ))}
        </div>

        <div className="relative min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          {vendoPrevia ? (
            vazio ? (
              <p className="rounded-2xl border border-dashed border-rosa/25 px-5 py-10 text-center text-sm text-suave">Escreva algo ou adicione imagens para ver a prévia.</p>
            ) : (
              <Previa autor={autor} texto={texto} tipo={tipo} imagens={imagens} />
            )
          ) : (
            <>
              <div className="flex gap-3">
                <Avatar nome={autor.nome} foto={autor.foto} tamanho="md" className={autor.tipo === 'empresa' ? 'rounded-xl' : undefined} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-tinta">{autor.nome}</p>
                  <label htmlFor={`${idTitulo}-texto`} className="sr-only">
                    Texto da publicação
                  </label>
                  <textarea
                    ref={caixaTexto}
                    id={`${idTitulo}-texto`}
                    value={texto}
                    onChange={(e) => setTexto(e.target.value)}
                    maxLength={LIMITE_PUBLICACAO + 50}
                    rows={4}
                    placeholder={modelos?.[tipo] ?? 'O que você quer compartilhar?'}
                    className="mt-1 w-full resize-none border-0 bg-transparent p-0 text-[17px] leading-relaxed text-tinta placeholder:text-suave focus:ring-0 focus:outline-none"
                  />
                </div>
              </div>

              {imagens.length > 0 && (
                <ul className={cn('mt-3 grid gap-2', imagens.length === 1 ? 'grid-cols-1' : 'grid-cols-2')} aria-label="Imagens da publicação">
                  {imagens.map((img, i) => (
                    <li key={img.chave ?? img.dataUrl.slice(-40) + i} className="group/img relative animate-[surgir_.3s_var(--ease-bloom)_both] overflow-hidden rounded-2xl border border-rosa/15 bg-blush/40">
                      <img src={urlImagem(img.url ?? img.dataUrl)} alt={`Imagem ${i + 1}`} className={cn('w-full object-cover', imagens.length === 1 ? 'max-h-80' : 'aspect-square')} />
                      <span className="absolute top-2 left-2 rounded-full bg-vinho-escuro/70 px-2 py-0.5 text-[11px] font-bold text-white">{i + 1}</span>
                      <div className="absolute top-2 right-2 flex gap-1">
                        {imagens.length > 1 && (
                          <>
                            <button type="button" onClick={() => mover(i, -1)} disabled={i === 0} aria-label={`Mover imagem ${i + 1} para antes`} className="grid size-8 place-items-center rounded-full bg-white/90 text-vinho-escuro shadow transition hover:bg-white disabled:opacity-40">
                              <Icone nome="seta" tamanho={14} className="rotate-180" />
                            </button>
                            <button type="button" onClick={() => mover(i, 1)} disabled={i === imagens.length - 1} aria-label={`Mover imagem ${i + 1} para depois`} className="grid size-8 place-items-center rounded-full bg-white/90 text-vinho-escuro shadow transition hover:bg-white disabled:opacity-40">
                              <Icone nome="seta" tamanho={14} />
                            </button>
                          </>
                        )}
                        <button type="button" onClick={() => setImagens((l) => l.filter((_, j) => j !== i))} aria-label={`Remover imagem ${i + 1}`} className="grid size-8 place-items-center rounded-full bg-white/90 text-erro shadow transition hover:bg-white">
                          <Icone nome="fechar" tamanho={14} />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <fieldset className="mt-4 min-w-0">
                <legend className="sobretitulo mb-2">Tipo de publicação</legend>
                <div role="radiogroup" className="flex flex-wrap gap-1.5">
                  {TIPOS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      role="radio"
                      aria-checked={tipo === t.id}
                      onClick={() => setTipo(t.id)}
                      className={cn(
                        'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] font-semibold transition-[background-color,color,border-color] duration-300',
                        tipo === t.id ? 'border-rosa/40 bg-blush text-vinho-escuro' : 'border-rosa/10 bg-white/70 text-tinta-2 hover:border-rosa/30 hover:text-vinho-escuro'
                      )}
                    >
                      <Icone nome={ICONE_TIPO[t.id]} tamanho={15} /> {t.rotulo}
                    </button>
                  ))}
                </div>
              </fieldset>
            </>
          )}

          {erro && (
            <Aviso tipo="erro" className="mt-4">
              {erro}
            </Aviso>
          )}
        </div>

        <footer className="relative flex items-center gap-2 border-t border-rosa/10 bg-white/70 px-3 py-2.5 backdrop-blur sm:px-4">
          <input ref={entrada} type="file" accept={ACEITAR_IMAGEM} multiple className="sr-only" tabIndex={-1} onChange={escolher} />
          <button
            type="button"
            onClick={() => entrada.current?.click()}
            disabled={preparando || enviando || imagens.length >= MAX_IMAGENS}
            className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-rosa transition-colors hover:bg-blush/70 disabled:opacity-50"
          >
            <Icone nome="imagem" tamanho={18} />
            {preparando ? 'Preparando…' : `Imagens ${imagens.length}/${MAX_IMAGENS}`}
          </button>
          <span className="ml-auto">
            <Contador usados={texto.length} />
          </span>
        </footer>

        {descartando && (
          <div role="alertdialog" aria-label="Descartar publicação" className="absolute inset-0 z-10 grid place-items-center bg-white/80 p-6 backdrop-blur-sm">
            <div className="w-full max-w-xs animate-[surgir_.25s_var(--ease-bloom)_both] rounded-2xl border border-rosa/15 bg-white p-5 text-center shadow-xl">
              <p className="font-display text-xl text-vinho-escuro">{existente ? 'Descartar alterações?' : 'Descartar publicação?'}</p>
              <p className="mt-1 text-sm text-tinta-2">O que você escreveu não será salvo.</p>
              <div className="mt-4 flex flex-col gap-2">
                <Botao className="bg-erro hover:bg-erro/90" onClick={aoFechar}>
                  Descartar
                </Botao>
                <Botao variante="secundario" onClick={() => setDescartando(false)}>
                  Continuar editando
                </Botao>
              </div>
            </div>
          </div>
        )}
      </form>
    </div>,
    document.body
  )
}

/** Linha "O que está acontecendo?" do topo do feed (como no X), que abre a janela de publicação. */
function Compositor({ autor, comoEmpresa = false, modelos, aoPublicar, pedidoAbrir = 0 }) {
  const [aberto, setAberto] = useState(null)
  const [publicado, setPublicado] = useState(false)

  // Atalho externo (ex.: o "Publicar" dos stories) abre a janela de publicação.
  const [ultimoPedido, setUltimoPedido] = useState(pedidoAbrir)
  if (ultimoPedido !== pedidoAbrir) {
    setUltimoPedido(pedidoAbrir)
    setAberto({})
  }

  useEffect(() => {
    if (!publicado) return undefined
    const t = setTimeout(() => setPublicado(false), 3000)
    return () => clearTimeout(t)
  }, [publicado])

  const atalhos = [
    { tipo: undefined, icone: 'imagem', rotulo: 'Adicionar imagens' },
    ...(comoEmpresa ? ['oportunidade', 'conquista', 'projeto'] : ['dica', 'projeto', 'conquista']).map((t) => ({ tipo: t, icone: ICONE_TIPO[t], rotulo: rotuloTipo(t) })),
  ]

  return (
    <section aria-label="Nova publicação" className="flex gap-3 px-4 pt-4 pb-3 sm:px-5">
      <span className="h-fit shrink-0 rounded-full bg-[conic-gradient(from_200deg,#e3a1b5,var(--color-rosa),var(--color-vinho),#e3a1b5)] p-[2px]">
        <span className={cn('block bg-white p-[2px]', autor.tipo === 'empresa' ? 'rounded-[14px]' : 'rounded-full')}>
          <Avatar nome={autor.nome} foto={autor.foto} tamanho="md" className={autor.tipo === 'empresa' ? 'rounded-xl' : undefined} />
        </span>
      </span>
      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={() => setAberto({})}
          className="block w-full truncate py-2.5 text-left font-display text-xl text-suave transition-colors hover:text-tinta-2"
        >
          {comoEmpresa ? 'O que há de novo na empresa?' : 'O que está acontecendo?'}
        </button>
        <div className="flex items-center gap-1 border-t border-rosa/10 pt-2.5">
          {atalhos.map((a) => (
            <button
              key={a.rotulo}
              type="button"
              onClick={() => setAberto({ tipo: a.tipo })}
              title={a.rotulo}
              aria-label={a.rotulo}
              className="grid size-9 place-items-center rounded-full text-rosa transition-[background-color,transform] duration-300 hover:scale-105 hover:bg-blush"
            >
              <Icone nome={a.icone} tamanho={18} />
            </button>
          ))}
          {publicado ? (
            <span role="status" className="ml-auto inline-flex animate-[surgir_.3s_var(--ease-bloom)_both] items-center gap-1 rounded-full bg-sucesso-claro px-3 py-1.5 text-xs font-bold text-sucesso">
              <Icone nome="check" tamanho={14} /> Publicado
            </span>
          ) : (
            <Botao tamanho="sm" className="ml-auto h-9 px-5" onClick={() => setAberto({})}>
              Publicar
            </Botao>
          )}
        </div>
      </div>
      {aberto && (
        <JanelaPublicacao
          autor={autor}
          comoEmpresa={comoEmpresa}
          tipoInicial={aberto.tipo}
          modelos={modelos}
          aoFechar={() => setAberto(null)}
          aoConcluir={(p) => {
            setAberto(null)
            setPublicado(true)
            aoPublicar(p)
          }}
        />
      )}
    </section>
  )
}

export default Compositor
