import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import Icone from '../Icone'
import { Borboleta } from '../Logo'
import Avatar from '../comunidade/Avatar'
import Esqueleto from '../ui/Esqueleto'
import AvataresEmpilhados from '../movimento/AvataresEmpilhados'
import CartaoBrilho from '../movimento/CartaoBrilho'
import { definirSeguindo, lerPerfis } from '../../services/comunidade'
import { listarTalentos } from '../../services/empresa'
import { lerEmAltaSocial, linkDoAssunto } from '../../services/social'
import { cn } from '../../lib/cn'

/* ------------------------------------------------------------------ dados */

export function useEmAlta() {
  const [assuntos, setAssuntos] = useState(null)
  useEffect(() => {
    let ativo = true
    lerEmAltaSocial()
      .then((r) => ativo && setAssuntos(r.assuntos))
      .catch(() => ativo && setAssuntos([]))
    return () => {
      ativo = false
    }
  }, [])
  return assuntos
}

export function usePerfisSugeridos(visao, limite = 5, excluir) {
  const [pessoas, setPessoas] = useState(null)
  const [erro, setErro] = useState('')
  useEffect(() => {
    let ativo = true
    const carregar = visao === 'empresa' ? listarTalentos().then((r) => r.talentos) : lerPerfis().then((r) => r.perfis.filter((p) => !p.seguindo))
    carregar.then((lista) => ativo && setPessoas(lista.filter((p) => String(p.id) !== String(excluir)).slice(0, limite))).catch(() => ativo && setPessoas([]))
    return () => {
      ativo = false
    }
  }, [visao, limite, excluir])

  async function alternarSeguir(pessoa) {
    setErro('')
    try {
      const r = await definirSeguindo(pessoa.id, !pessoa.seguindo)
      setPessoas((lista) => lista.map((p) => (p.id === pessoa.id ? { ...p, seguindo: r.seguindo } : p)))
    } catch (e) {
      setErro(e.message)
    }
  }
  return { pessoas, erro, alternarSeguir }
}

const linkPessoa = (p, visao) => (visao === 'empresa' ? `/empresa/talentos/${p.id}` : `/candidata/pessoas/${p.id}`)
const explorarPessoas = (visao) => (visao === 'empresa' ? '/empresa/explorar' : '/candidata/explorar?categoria=profissionais')

function AnelAvatar({ pessoa, tamanho = 'md', className }) {
  return (
    <span className={cn('rounded-full bg-[conic-gradient(from_200deg,#e3a1b5,var(--color-rosa),var(--color-vinho),#e3a1b5)] p-[2px]', className)}>
      <span className="block rounded-full bg-white p-[2px]">
        <Avatar nome={pessoa.nome} foto={pessoa.foto} tamanho={tamanho} />
      </span>
    </span>
  )
}

function BotaoSeguirCompacto({ pessoa, visao, aoAlternar }) {
  if (visao === 'empresa') {
    return (
      <Link to={linkPessoa(pessoa, visao)} className="h-8 shrink-0 rounded-full border border-rosa/25 px-3.5 text-xs leading-8 font-bold text-vinho-escuro transition-colors hover:border-rosa hover:bg-blush/60">
        Ver perfil
      </Link>
    )
  }
  return (
    <button
      type="button"
      onClick={() => aoAlternar(pessoa)}
      aria-pressed={pessoa.seguindo}
      aria-label={`${pessoa.seguindo ? 'Deixar de seguir' : 'Seguir'} ${pessoa.nome}`}
      className={cn(
        'h-8 shrink-0 rounded-full px-3.5 text-xs font-bold transition-[background-color,color,border-color,box-shadow] duration-300',
        pessoa.seguindo
          ? 'border border-rosa/25 bg-white text-vinho-escuro hover:border-erro/40 hover:text-erro'
          : 'bg-tinta text-white hover:bg-vinho active:scale-95'
      )}
    >
      {pessoa.seguindo ? 'Seguindo' : 'Seguir'}
    </button>
  )
}

/* ------------------------------------------------------------------ lateral (computador) */

const caixa = 'overflow-hidden rounded-3xl border border-rosa/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.92),rgba(251,243,245,0.9))] shadow-[0_18px_40px_-32px_rgba(94,26,50,0.5)] backdrop-blur'

function EmAlta({ visao }) {
  const assuntos = useEmAlta()
  return (
    <CartaoBrilho duracao={12} className="rounded-3xl shadow-[0_18px_40px_-32px_rgba(94,26,50,0.5)]" conteudoClassName="rounded-[calc(1.5rem-1.5px)]">
    <section aria-labelledby="titulo-em-alta">
      <header className="relative overflow-hidden px-5 pt-5 pb-3">
        <Borboleta tamanho={90} className="pointer-events-none absolute -top-3 -right-4 rotate-[14deg] text-rosa/[0.08]" />
        <p className="sobretitulo">Na Bloom agora</p>
        <h2 id="titulo-em-alta" className="mt-1 text-xl leading-tight font-extrabold tracking-tight text-tinta">
          O que está acontecendo
        </h2>
      </header>
      {assuntos === null ? (
        <div className="flex flex-col gap-3 px-5 pb-5">
          {[0, 1, 2].map((i) => (
            <Esqueleto key={i} className="h-10" />
          ))}
        </div>
      ) : assuntos.length === 0 ? (
        <p className="px-5 pb-5 text-sm leading-relaxed text-suave">
          Use <span className="font-semibold text-rosa">#assuntos</span> nas publicações (como #react ou #primeiroemprego) para os temas da rede aparecerem aqui.
        </p>
      ) : (
        <ol className="pb-2">
          {assuntos.map((a, i) => (
            <li key={a.tag}>
              <Link to={linkDoAssunto(a.tag, visao)} className="group flex items-center gap-3 px-5 py-2.5 transition-colors hover:bg-blush/40">
                <span className={cn('grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold tabular-nums', i === 0 ? 'bg-[linear-gradient(135deg,var(--color-rosa),var(--color-vinho))] text-white' : 'bg-blush/70 text-vinho')}>
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] text-suave">{i === 0 ? 'Assunto do momento' : 'Em alta'}</span>
                  <span className="block truncate text-[15px] font-bold text-tinta transition-colors group-hover:text-vinho">#{a.tag}</span>
                  <span className="block text-xs text-suave">
                    {a.publicacoes} {a.publicacoes === 1 ? 'publicação' : 'publicações'}
                  </span>
                </span>
                <Icone nome="seta" tamanho={14} className="shrink-0 text-rosa opacity-0 transition-[opacity,transform] duration-300 group-hover:translate-x-0.5 group-hover:opacity-100" />
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
    </CartaoBrilho>
  )
}

export function PerfisParaConhecer({ visao, excluir }) {
  const { pessoas, erro, alternarSeguir } = usePerfisSugeridos(visao, 5, excluir)
  if (pessoas !== null && pessoas.length === 0) return null
  return (
    <section aria-labelledby="titulo-perfis" className={caixa}>
      <header className="flex items-end justify-between gap-3 px-5 pt-5 pb-3">
        <div className="min-w-0">
          <p className="sobretitulo">{visao === 'empresa' ? 'Talentos' : 'Sugestões'}</p>
          <h2 id="titulo-perfis" className="mt-1 text-xl leading-tight font-extrabold tracking-tight text-tinta">
            {visao === 'empresa' ? 'Talentos para conhecer' : 'Quem seguir'}
          </h2>
        </div>
        {pessoas?.length > 1 && <AvataresEmpilhados pessoas={pessoas.slice(0, 4).map((p) => ({ id: p.id, nome: p.nome, foto: p.foto, to: linkPessoa(p, visao) }))} className="mb-0.5 shrink-0" />}
      </header>
      {pessoas === null ? (
        <div className="flex flex-col gap-3 px-5 pb-5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-3">
              <Esqueleto className="size-11 rounded-full" />
              <Esqueleto className="h-8 flex-1" />
            </div>
          ))}
        </div>
      ) : (
        <ul>
          {pessoas.map((p) => (
            <li key={p.id} className="flex items-center gap-3 px-5 py-2.5 transition-colors hover:bg-blush/40">
              <Link to={linkPessoa(p, visao)} className="group flex min-w-0 flex-1 items-center gap-3">
                <AnelAvatar pessoa={p} className="shrink-0 transition-transform duration-300 group-hover:scale-105" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold text-tinta group-hover:text-vinho">{p.nome}</span>
                  <span className="block truncate text-xs text-suave">{p.area || 'Integrante da Bloom'}</span>
                </span>
              </Link>
              <BotaoSeguirCompacto pessoa={p} visao={visao} aoAlternar={alternarSeguir} />
            </li>
          ))}
        </ul>
      )}
      {erro && <p className="px-5 text-xs text-erro">{erro}</p>}
      <Link to={explorarPessoas(visao)} className="flex items-center gap-1 border-t border-rosa/10 px-5 py-3.5 text-sm font-semibold text-rosa transition-colors hover:bg-blush/40 hover:text-vinho">
        Ver mais perfis <Icone nome="seta" tamanho={14} />
      </Link>
    </section>
  )
}

/** Lateral do feed: apenas "Em alta" e "Perfis para conhecer" (como no X). */
function LateralSocial({ visao }) {
  const config = visao === 'empresa' ? '/empresa/configuracoes' : '/candidata/configuracoes'
  return (
    <div className="flex flex-col gap-5">
      <EmAlta visao={visao} />
      <PerfisParaConhecer visao={visao} />
      <p className="px-3 text-xs leading-relaxed text-suave">
        <Link to="/termos" className="hover:text-vinho hover:underline">
          Termos
        </Link>
        {' · '}
        <Link to="/privacidade" className="hover:text-vinho hover:underline">
          Privacidade
        </Link>
        {' · '}
        <Link to={config} className="hover:text-vinho hover:underline">
          Configurações
        </Link>
        <span className="mt-1 flex items-center gap-1.5">
          <Borboleta tamanho={14} className="text-rosa" /> Bloom · a rede das mulheres da tecnologia
        </span>
      </p>
    </div>
  )
}

/* ------------------------------------------------------------------ faixas (celular e tablet) */

/** Perfis para conhecer em faixa horizontal, como os stories do Instagram. */
export function FaixaPerfis({ visao }) {
  const { pessoas } = usePerfisSugeridos(visao, 12)
  if (pessoas !== null && pessoas.length === 0) return null
  return (
    <section aria-label="Perfis para conhecer" className="border-b border-rosa/10 py-3">
      <div className="flex items-center justify-between px-4 pb-2 sm:px-5">
        <p className="sobretitulo">Perfis para conhecer</p>
        <Link to={explorarPessoas(visao)} className="text-xs font-bold text-rosa hover:text-vinho">
          Ver todos
        </Link>
      </div>
      <ul className="flex gap-2 overflow-x-auto px-3 [scrollbar-width:none] sm:px-4">
        {(pessoas ?? Array.from({ length: 6 }, (_, i) => ({ id: `e${i}` }))).map((p) =>
          p.nome ? (
            <li key={p.id} className="shrink-0">
              <Link to={linkPessoa(p, visao)} className="group flex w-[4.5rem] flex-col items-center gap-1 text-center">
                <AnelAvatar pessoa={p} tamanho="lg" className="transition-transform duration-300 group-hover:scale-105" />
                <span className="w-full truncate text-[11px] font-semibold text-tinta-2">{p.nome.split(' ')[0]}</span>
              </Link>
            </li>
          ) : (
            <li key={p.id} className="flex w-[4.5rem] shrink-0 flex-col items-center gap-1">
              <Esqueleto className="size-[4.25rem] rounded-full" />
              <Esqueleto className="h-2.5 w-10" />
            </li>
          )
        )}
      </ul>
    </section>
  )
}

/** Em alta em faixa horizontal de etiquetas. */
export function FaixaEmAlta({ visao }) {
  const assuntos = useEmAlta()
  if (!assuntos?.length) return null
  return (
    <section aria-label="Em alta" className="flex items-center gap-2 overflow-x-auto border-b border-rosa/10 px-4 py-3 [scrollbar-width:none] sm:px-5">
      <span className="sobretitulo shrink-0">Em alta</span>
      {assuntos.map((a) => (
        <Link key={a.tag} to={linkDoAssunto(a.tag, visao)} className="shrink-0 rounded-full border border-rosa/15 bg-white px-3 py-1 text-xs font-bold text-vinho-escuro transition-colors hover:border-rosa/40 hover:bg-blush/60">
          #{a.tag}
        </Link>
      ))}
    </section>
  )
}

export default LateralSocial
