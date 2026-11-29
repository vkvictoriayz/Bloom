import { useMemo } from 'react'
import { Link } from 'react-router-dom'

import Icone from '../Icone'
import { Borboleta } from '../Logo'
import Avatar from '../comunidade/Avatar'
import { corDaTecnologia } from '../perfil/tecnologias'
import { rotasProjetos, urlCapa } from '../../services/projetosApi'
import { cn } from '../../lib/cn'

// Peças visuais do portfólio, inspiradas na organização de repositórios do GitHub, com a identidade da Bloom.

export const ICONE_CATEGORIA = {
  Web: 'globo',
  Mobile: 'celular',
  Dados: 'dados',
  'Inteligência artificial': 'robo',
  'UX/UI': 'paleta',
  'DevOps e nuvem': 'nuvem',
  Segurança: 'escudo',
  Jogos: 'estrela',
  Acadêmico: 'livro',
  'Open source': 'codigo',
  Outro: 'pasta',
}

export function PontoTecnologia({ nome, className }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5', className)}>
      <span className="size-3 shrink-0 rounded-full ring-1 ring-black/5" style={{ backgroundColor: corDaTecnologia(nome) }} aria-hidden="true" />
      {nome}
    </span>
  )
}

export function BadgeTecnologia({ nome, ativo, onClick }) {
  const cor = corDaTecnologia(nome)
  const Tag = onClick ? 'button' : 'span'
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      aria-pressed={onClick ? Boolean(ativo) : undefined}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-[background-color,border-color,color]',
        ativo ? 'border-transparent text-white' : 'border-rosa/15 bg-white text-tinta-2 hover:border-rosa/40'
      )}
      style={ativo ? { backgroundColor: cor } : undefined}
    >
      {!ativo && <span className="size-2 rounded-full" style={{ backgroundColor: cor }} aria-hidden="true" />}
      {nome}
    </Tag>
  )
}

export function StatusProjeto({ fim }) {
  const andamento = !fim
  return (
    <span className={cn('inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-px text-[11px] font-semibold', andamento ? 'border-rosa/30 text-rosa' : 'border-sucesso/30 text-sucesso')}>
      <span className={cn('size-1.5 rounded-full', andamento ? 'bg-rosa' : 'bg-sucesso')} aria-hidden="true" />
      {andamento ? 'Em andamento' : 'Concluído'}
    </span>
  )
}

export function Categoria({ nome }) {
  if (!nome) return null
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-blush/70 px-2.5 py-0.5 text-[11px] font-bold text-vinho">
      <Icone nome={ICONE_CATEGORIA[nome] ?? 'pasta'} tamanho={12} /> {nome}
    </span>
  )
}

/** Avatares empilhados da autora e das colaboradoras. */
export function PilhaPessoas({ autora, colaboradoras = [], limite = 4, tamanho = 'size-7' }) {
  const todas = [autora, ...colaboradoras].filter(Boolean)
  const visiveis = todas.slice(0, limite)
  return (
    <span className="flex items-center">
      <span className="flex -space-x-2">
        {visiveis.map((p, i) => (
          <span key={p.id} className="rounded-full ring-2 ring-white" style={{ zIndex: visiveis.length - i }} title={i === 0 ? `${p.nome} (criadora)` : p.nome}>
            <Avatar nome={p.nome} foto={p.foto} tamanho="sm" className={cn(tamanho, 'text-[10px]')} />
          </span>
        ))}
      </span>
      {todas.length > limite && <span className="ml-1.5 text-xs font-semibold text-suave">+{todas.length - limite}</span>}
    </span>
  )
}

export function CapaProjeto({ projeto, className, grande = false }) {
  const capa = urlCapa(projeto.capa)
  if (capa) return <img src={capa} alt="" loading="lazy" className={cn('h-full w-full object-cover', className)} />
  const iniciais = projeto.nome
    .split(/[\s-_]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('')
  const cor = corDaTecnologia(projeto.tecnologias?.[0] ?? projeto.nome)
  return (
    <div className={cn('relative grid h-full w-full place-items-center overflow-hidden', className)} style={{ backgroundImage: `radial-gradient(ellipse 80% 90% at 100% 0%, ${cor}55, transparent 65%), linear-gradient(135deg,#fbf1f4,#f2c9d5)` }}>
      <Borboleta tamanho={grande ? 220 : 120} className="pointer-events-none absolute -right-6 -bottom-8 rotate-[-14deg] text-rosa/[0.12]" />
      <span className={cn('relative font-display text-vinho-escuro/80', grande ? 'text-7xl' : 'text-4xl')}>{iniciais || <Icone nome="codigo" tamanho={36} />}</span>
    </div>
  )
}

/** Cartão de projeto (como um repositório), com capa, autora, tecnologias e curtidas. */
export function CartaoProjeto({ projeto, visao = 'candidata', destaque = false }) {
  const rotas = rotasProjetos(visao)
  return (
    <article className={cn('group relative flex h-full flex-col overflow-hidden rounded-3xl border border-rosa/10 bg-white shadow-[0_1px_2px_rgba(94,26,50,0.04),0_18px_40px_-32px_rgba(94,26,50,0.5)] transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-rosa/30 hover:shadow-[0_28px_50px_-30px_rgba(94,26,50,0.6)]')}>
      <Link to={rotas.projeto(projeto.id)} className={cn('relative block overflow-hidden', destaque ? 'aspect-[16/9]' : 'aspect-[2/1]')} tabIndex={-1} aria-hidden="true">
        <CapaProjeto projeto={projeto} className="transition-transform duration-700 ease-(--ease-bloom) group-hover:scale-105" grande={destaque} />
        {destaque && (
          <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-vinho-escuro/80 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur">
            <Icone nome="estrela" tamanho={12} /> Em destaque
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-center gap-2 text-[13px] text-suave">
          <Link to={rotas.pessoa(projeto.autora.id)} className="truncate font-semibold text-tinta-2 hover:text-vinho">
            {projeto.autora.nome.split(' ')[0]}
          </Link>
          <span aria-hidden="true">/</span>
          <Categoria nome={projeto.categoria} />
        </div>
        <h3 className="mt-1 flex items-center gap-2">
          <Icone nome="pasta" tamanho={16} className="shrink-0 text-suave" />
          <Link to={rotas.projeto(projeto.id)} className="truncate font-display text-xl leading-tight text-vinho transition-colors hover:text-rosa">
            {projeto.nome}
          </Link>
        </h3>
        <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-tinta-2">{projeto.descricao || 'Sem descrição.'}</p>
        {projeto.tecnologias.length > 0 && (
          <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-tinta-2">
            {projeto.tecnologias.slice(0, 3).map((t) => (
              <PontoTecnologia key={t} nome={t} />
            ))}
            {projeto.tecnologias.length > 3 && <span className="text-suave">+{projeto.tecnologias.length - 3}</span>}
          </p>
        )}
        <div className="mt-4 flex items-center gap-3 border-t border-rosa/10 pt-3">
          <PilhaPessoas autora={projeto.autora} colaboradoras={projeto.colaboradoras} />
          <span className="ml-auto flex items-center gap-3 text-xs font-semibold text-suave">
            <span className={cn('inline-flex items-center gap-1', projeto.curtiu && 'text-rosa')} title="Curtidas">
              <Icone nome="coracao" tamanho={14} preenchido={projeto.curtiu} /> {projeto.curtidas}
            </span>
            <span className="inline-flex items-center gap-1" title="Comentários">
              <Icone nome="mensagem" tamanho={14} /> {projeto.comentarios}
            </span>
          </span>
          <Link to={rotas.projeto(projeto.id)} className="inline-flex h-8 items-center gap-1 rounded-full border border-rosa/20 px-3 text-xs font-bold text-vinho-escuro transition-colors hover:border-rosa hover:bg-blush/60">
            Ver projeto <Icone nome="seta" tamanho={12} />
          </Link>
        </div>
      </div>
    </article>
  )
}

/** Barra de tecnologias (como a barra de linguagens de um repositório). */
export function BarraTecnologias({ projetos, titulo = 'Tecnologias mais usadas' }) {
  const tecnologias = useMemo(() => {
    const mapa = new Map()
    for (const p of projetos) for (const t of p.tecnologias ?? []) mapa.set(t, (mapa.get(t) ?? 0) + 1)
    return [...mapa.entries()].map(([nome, total]) => ({ nome, total, cor: corDaTecnologia(nome) })).sort((a, b) => b.total - a.total)
  }, [projetos])
  if (!tecnologias.length) return null
  const total = tecnologias.reduce((s, t) => s + t.total, 0)
  const principais = tecnologias.slice(0, 8)
  return (
    <section aria-label={titulo} className="rounded-3xl border border-rosa/10 bg-white p-5">
      <h2 className="text-base font-semibold text-tinta">{titulo}</h2>
      <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-blush/50" role="img" aria-label={principais.map((t) => `${t.nome} ${Math.round((t.total / total) * 100)}%`).join(', ')}>
        {principais.map((t) => (
          <span key={t.nome} className="h-full border-r-2 border-white last:border-r-0" style={{ width: `${(t.total / total) * 100}%`, backgroundColor: t.cor }} />
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs">
        {principais.map((t) => (
          <li key={t.nome} className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full" style={{ backgroundColor: t.cor }} />
            <span className="font-semibold text-tinta">{t.nome}</span>
            <span className="text-suave">{Math.round((t.total / total) * 1000) / 10}%</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/**
 * Gráfico de contribuições (53 semanas × 7 dias), como no GitHub.
 * Só usa dias com atividade real registrada (criação, edições, entrada em projetos e contribuições).
 */
export function GradeContribuicoes({ contribuicoes }) {
  const { semanas, total, maximo, meses } = useMemo(() => {
    const porDia = new Map(contribuicoes.map((c) => [c.dia, c.total]))
    const hoje = new Date()
    hoje.setHours(12, 0, 0, 0)
    const inicio = new Date(hoje)
    inicio.setDate(inicio.getDate() - 364 - inicio.getDay())
    const lista = []
    const rotulosMes = []
    let semana = []
    for (let d = new Date(inicio), i = 0; d <= hoje; d.setDate(d.getDate() + 1), i++) {
      const chave = d.toLocaleDateString('sv-SE')
      semana.push({ chave, total: porDia.get(chave) ?? 0, data: new Date(d) })
      if (d.getDate() === 1) rotulosMes.push({ semana: Math.floor(i / 7), rotulo: d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '') })
      if (semana.length === 7) {
        lista.push(semana)
        semana = []
      }
    }
    if (semana.length) lista.push(semana)
    const valores = contribuicoes.map((c) => c.total)
    return { semanas: lista, total: valores.reduce((a, b) => a + b, 0), maximo: Math.max(1, ...valores), meses: rotulosMes }
  }, [contribuicoes])

  const tom = (n) => (n === 0 ? 'bg-blush/50' : n / maximo <= 0.25 ? 'bg-[#f2c9d5]' : n / maximo <= 0.5 ? 'bg-[#d98ba3]' : n / maximo <= 0.75 ? 'bg-rosa' : 'bg-vinho')

  return (
    <section aria-label="Contribuições no último ano" className="rounded-3xl border border-rosa/10 bg-white p-5">
      <h2 className="text-base font-semibold text-tinta">
        {total} {total === 1 ? 'contribuição' : 'contribuições'} no último ano
      </h2>
      <div className="mt-4 overflow-x-auto pb-1">
        <div className="relative inline-flex min-w-full flex-col gap-1">
          <div className="relative h-4 text-[10px] text-suave capitalize">
            {meses.map((m) => (
              <span key={`${m.semana}-${m.rotulo}`} className="absolute" style={{ left: `${m.semana * 14}px` }}>
                {m.rotulo}
              </span>
            ))}
          </div>
          <div className="flex gap-[3px]">
            {semanas.map((s, i) => (
              <div key={i} className="flex flex-col gap-[3px]">
                {s.map((d) => (
                  <span
                    key={d.chave}
                    className={cn('size-[11px] rounded-[3px] ring-1 ring-black/[0.03]', tom(d.total))}
                    title={`${d.total ? `${d.total} ${d.total === 1 ? 'contribuição' : 'contribuições'}` : 'Nenhuma contribuição'} em ${d.data.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long' })}`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-suave">
        <span>{total ? 'Conta criação, atualização e colaboração em projetos.' : 'As contribuições aparecem conforme você cria, atualiza e colabora em projetos.'}</span>
        <span className="flex items-center gap-1">
          Menos
          {['bg-blush/50', 'bg-[#f2c9d5]', 'bg-[#d98ba3]', 'bg-rosa', 'bg-vinho'].map((c) => (
            <span key={c} className={cn('size-[11px] rounded-[3px]', c)} />
          ))}
          Mais
        </span>
      </div>
    </section>
  )
}
