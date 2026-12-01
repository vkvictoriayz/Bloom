import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import Icone from '../Icone'
import { Borboleta } from '../Logo'
import Avatar from '../comunidade/Avatar'
import { periodo } from '../candidata/utilPerfil'
import Botao from '../ui/Botao'
import { Aviso } from '../ui/Campo'
import Esqueleto from '../ui/Esqueleto'
import { Vazio, VazioAcoes, VazioDescricao, VazioIcone, VazioTitulo } from '../ui/Vazio'
import { BadgeTecnologia, BarraTecnologias, CapaProjeto, Categoria, CartaoProjeto, GradeContribuicoes, PilhaPessoas, PontoTecnologia, StatusProjeto } from './Elementos'
import { tempoRelativo } from '../../services/comunidade'
import { lerPortfolio, ROTULO_ATIVIDADE, rotasProjetos } from '../../services/projetosApi'
import { cn } from '../../lib/cn'

/** Linha de projeto (como a lista de repositórios do GitHub), com miniatura da capa. */
function LinhaProjeto({ p, visao, extra }) {
  const rotas = rotasProjetos(visao)
  return (
    <li className="group flex animate-[entrar_.4s_var(--ease-bloom)_both] gap-4 px-4 py-5 transition-colors hover:bg-blush/25 sm:px-5">
      <Link to={rotas.projeto(p.id)} tabIndex={-1} aria-hidden="true" className="hidden h-20 w-32 shrink-0 overflow-hidden rounded-2xl ring-1 ring-rosa/10 sm:block">
        <CapaProjeto projeto={p} className="transition-transform duration-500 group-hover:scale-105" />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Icone nome="pasta" tamanho={15} className="shrink-0 text-suave" />
          <Link to={rotas.projeto(p.id)} className="font-display text-xl leading-tight text-vinho hover:text-rosa hover:underline">
            {p.nome}
          </Link>
          <StatusProjeto fim={p.fim} />
          <Categoria nome={p.categoria} />
        </div>
        {p.descricao && <p className="mt-1.5 line-clamp-2 max-w-2xl text-sm leading-relaxed text-tinta-2">{p.descricao}</p>}
        {extra}
        {p.tecnologias.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {p.tecnologias.slice(0, 5).map((t) => (
              <BadgeTecnologia key={t} nome={t} />
            ))}
            {p.tecnologias.length > 5 && <span className="self-center text-xs text-suave">+{p.tecnologias.length - 5}</span>}
          </div>
        )}
        <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-suave">
          <span className={cn('inline-flex items-center gap-1', p.curtiu && 'text-rosa')}>
            <Icone nome="coracao" tamanho={13} preenchido={p.curtiu} /> {p.curtidas}
          </span>
          <span className="inline-flex items-center gap-1">
            <Icone nome="mensagem" tamanho={13} /> {p.comentarios}
          </span>
          {p.colaboradoras.length > 0 && <PilhaPessoas autora={p.autora} colaboradoras={p.colaboradoras} limite={3} tamanho="size-5" />}
          <span>Atualizado {tempoRelativo(p.atualizadoEm)}</span>
        </p>
      </div>
      {p.podeEditar && visao === 'candidata' && (
        <Link
          to={`/candidata/projetos/${p.id}/editar`}
          aria-label={`Editar ${p.nome}`}
          title="Editar"
          className="grid size-9 shrink-0 place-items-center self-start rounded-full border border-rosa/15 text-tinta-2 opacity-100 transition-[opacity,background-color] hover:bg-blush hover:text-vinho sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
        >
          <Icone nome="editar" tamanho={15} />
        </Link>
      )}
    </li>
  )
}

const FILTROS_STATUS = [
  { id: '', rotulo: 'Todos' },
  { id: 'andamento', rotulo: 'Em andamento' },
  { id: 'concluidos', rotulo: 'Concluídos' },
]

function ListaProjetos({ projetos, visao, podeCriar, extra }) {
  const [busca, setBusca] = useState('')
  const [tecnologia, setTecnologia] = useState('')
  const [status, setStatus] = useState('')
  const [ordem, setOrdem] = useState('atualizados')
  const [formato, setFormato] = useState('lista')
  const tecnologias = [...new Set(projetos.flatMap((p) => p.tecnologias))].sort((a, b) => a.localeCompare(b, 'pt-BR'))
  const termo = busca.trim().toLowerCase()
  let lista = projetos.filter(
    (p) =>
      (!termo || `${p.nome} ${p.descricao} ${p.tecnologias.join(' ')}`.toLowerCase().includes(termo)) &&
      (!tecnologia || p.tecnologias.includes(tecnologia)) &&
      (!status || (status === 'andamento' ? !p.fim : Boolean(p.fim)))
  )
  if (ordem === 'atualizados') lista = [...lista].sort((a, b) => new Date(b.atualizadoEm) - new Date(a.atualizadoEm))
  if (ordem === 'nome') lista = [...lista].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  if (ordem === 'curtidas') lista = [...lista].sort((a, b) => b.curtidas - a.curtidas)
  const controle = 'h-9 rounded-full border border-rosa/20 bg-white px-3 text-sm text-tinta-2 transition-colors hover:border-rosa/40 focus:border-rosa focus:ring-4 focus:ring-rosa/15 focus:outline-none'
  const filtrando = Boolean(termo || tecnologia || status)

  return (
    <div className="overflow-hidden rounded-3xl border border-rosa/10 bg-white shadow-[0_18px_40px_-34px_rgba(94,26,50,0.5)]">
      <div className="flex flex-col gap-3 border-b border-rosa/10 bg-[linear-gradient(180deg,rgba(251,241,244,0.7),rgba(255,255,255,0))] p-4 sm:p-5">
        <div className="flex flex-col gap-2 lg:flex-row">
          <label className="relative flex-1">
            <span className="sr-only">Encontrar um projeto</span>
            <Icone nome="busca" tamanho={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-rosa" />
            <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Encontrar um projeto…" className={cn(controle, 'w-full pl-9')} />
          </label>
          <div className="flex flex-wrap gap-2">
            <select aria-label="Filtrar por tecnologia" value={tecnologia} onChange={(e) => setTecnologia(e.target.value)} className={cn(controle, 'cursor-pointer pr-8 font-semibold')}>
              <option value="">Tecnologia: todas</option>
              {tecnologias.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <select aria-label="Ordenar" value={ordem} onChange={(e) => setOrdem(e.target.value)} className={cn(controle, 'cursor-pointer pr-8 font-semibold')}>
              <option value="atualizados">Ordenar: atualização</option>
              <option value="curtidas">Ordenar: curtidas</option>
              <option value="nome">Ordenar: nome</option>
            </select>
            <div role="group" aria-label="Formato" className="flex rounded-full border border-rosa/20 bg-white p-0.5">
              {[
                { id: 'lista', icone: 'menu', rotulo: 'Ver em lista' },
                { id: 'grade', icone: 'imagem', rotulo: 'Ver em grade' },
              ].map((f) => (
                <button key={f.id} type="button" aria-pressed={formato === f.id} aria-label={f.rotulo} title={f.rotulo} onClick={() => setFormato(f.id)} className={cn('grid size-8 place-items-center rounded-full transition-colors', formato === f.id ? 'bg-vinho text-white' : 'text-tinta-2 hover:bg-blush')}>
                  <Icone nome={f.icone} tamanho={14} />
                </button>
              ))}
            </div>
            {podeCriar && (
              <Botao as={Link} to="/candidata/projetos/criar" tamanho="sm" className="h-9">
                <Icone nome="mais" tamanho={14} /> Novo
              </Botao>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTROS_STATUS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={status === f.id}
              onClick={() => setStatus(f.id)}
              className={cn('h-8 rounded-full px-3 text-xs font-semibold transition-colors', status === f.id ? 'bg-vinho-escuro text-white' : 'bg-blush/50 text-tinta-2 hover:bg-blush')}
            >
              {f.rotulo}
            </button>
          ))}
          <span className="ml-auto text-xs text-suave" aria-live="polite">
            <strong className="text-tinta">{lista.length}</strong> de {projetos.length} {projetos.length === 1 ? 'projeto' : 'projetos'}
          </span>
        </div>
      </div>
      {lista.length === 0 ? (
        <div className="px-5 py-12 text-center">
          <p className="text-sm text-suave">{filtrando ? 'Nenhum projeto com esses filtros.' : 'Nenhum projeto ainda.'}</p>
          {filtrando && (
            <button
              type="button"
              onClick={() => {
                setBusca('')
                setTecnologia('')
                setStatus('')
              }}
              className="mt-2 text-sm font-semibold text-rosa hover:text-vinho"
            >
              Limpar filtros
            </button>
          )}
        </div>
      ) : formato === 'grade' ? (
        <ul className="animar-lista grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
          {lista.map((p) => (
            <li key={p.id}>
              <CartaoProjeto projeto={p} visao={visao} />
            </li>
          ))}
        </ul>
      ) : (
        <ul className="divide-y divide-rosa/10">
          {lista.map((p) => (
            <LinhaProjeto key={p.id} p={p} visao={visao} extra={extra?.(p)} />
          ))}
        </ul>
      )}
    </div>
  )
}

/** Número em destaque na lateral do portfólio. */
function Estatistica({ valor, rotulo, icone }) {
  return (
    <div className="flex flex-col items-center rounded-2xl bg-blush/40 px-2 py-3 text-center">
      <Icone nome={icone} tamanho={15} className="text-rosa" />
      <strong className="mt-1 font-display text-2xl leading-none text-vinho-escuro tabular-nums">{valor}</strong>
      <span className="mt-1 text-[11px] font-semibold text-tinta-2">{rotulo}</span>
    </div>
  )
}

function Atividade({ itens, visao }) {
  if (!itens.length) return null
  const rotas = rotasProjetos(visao)
  return (
    <section aria-label="Atividade recente" className="rounded-3xl border border-rosa/10 bg-white p-5 shadow-[0_18px_40px_-34px_rgba(94,26,50,0.5)]">
      <h2 className="flex items-center gap-2 text-base font-semibold text-tinta">
        <Icone nome="relogio" tamanho={16} className="text-rosa" /> Atividade recente
      </h2>
      <ol className="relative mt-4 flex flex-col gap-4 border-l-2 border-rosa/15 pl-5">
        {itens.map((a) => (
          <li key={a.id} className="relative">
            <span className="absolute top-1 -left-[27px] grid size-3 place-items-center rounded-full bg-rosa ring-4 ring-white" aria-hidden="true" />
            <p className="text-sm text-tinta-2">
              {ROTULO_ATIVIDADE[a.tipo] ?? a.tipo}{' '}
              <Link to={rotas.projeto(a.projeto.id)} className="font-semibold text-vinho hover:underline">
                {a.projeto.nome}
              </Link>
            </p>
            {a.tipo === 'contribuiu' && a.detalhe && <p className="mt-0.5 text-xs text-suave">“{a.detalhe}”</p>}
            <time className="text-xs text-suave" dateTime={a.em}>
              {tempoRelativo(a.em)}
            </time>
          </li>
        ))}
      </ol>
    </section>
  )
}

/** Portfólio de uma candidata, no formato de um perfil do GitHub. */
function Portfolio({ usuariaId = 'eu', visao = 'candidata', abaInicial = 'visao' }) {
  const [dados, setDados] = useState(null)
  const [erro, setErro] = useState('')
  const [aba, setAba] = useState(abaInicial)
  const rotas = rotasProjetos(visao)

  useEffect(() => {
    let ativo = true
    lerPortfolio(usuariaId)
      .then((r) => ativo && setDados(r))
      .catch((e) => ativo && setErro(e.message))
    return () => {
      ativo = false
    }
  }, [usuariaId])

  if (erro) return <Aviso tipo="erro">{erro}</Aviso>
  if (!dados) {
    return (
      <div className="grid gap-8 md:grid-cols-[260px_1fr]">
        <Esqueleto className="h-96 rounded-3xl" />
        <div className="flex flex-col gap-4">
          <Esqueleto className="h-12 rounded-2xl" />
          <Esqueleto className="h-36 rounded-3xl" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Esqueleto className="h-64 rounded-3xl" />
            <Esqueleto className="h-64 rounded-3xl" />
          </div>
        </div>
      </div>
    )
  }

  const { pessoa, projetos, colaboracoes, competencias, contribuicoes, atividade, souEu } = dados
  const todos = [...projetos, ...colaboracoes]
  const destaques = [...todos].sort((a, b) => b.curtidas + b.comentarios - (a.curtidas + a.comentarios) || new Date(b.atualizadoEm) - new Date(a.atualizadoEm)).slice(0, 4)
  const curtidas = todos.reduce((s, p) => s + p.curtidas, 0)
  const tecnologias = new Set(todos.flatMap((p) => p.tecnologias))
  const emAndamento = todos.filter((p) => !p.fim).length
  const primeiro = pessoa.nome.split(' ')[0]
  const podeCriar = souEu && visao === 'candidata'

  const abas = [
    { id: 'visao', rotulo: 'Visão geral', icone: 'documento' },
    { id: 'projetos', rotulo: 'Projetos', icone: 'pasta', total: projetos.length },
    { id: 'colaboracoes', rotulo: 'Colaborações', icone: 'grupo', total: colaboracoes.length },
  ]

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-[250px_minmax(0,1fr)] lg:grid-cols-[290px_minmax(0,1fr)] lg:gap-8">
      <aside aria-label="Perfil" className="flex flex-col gap-4 md:sticky md:top-24 md:self-start">
        <div className="overflow-hidden rounded-3xl border border-rosa/10 bg-white shadow-[0_24px_50px_-38px_rgba(94,26,50,0.6)]">
          <div className="relative h-24 overflow-hidden bg-[radial-gradient(ellipse_90%_120%_at_100%_0%,#e3a1b5,transparent_60%),linear-gradient(120deg,var(--color-vinho-escuro),var(--color-vinho)_55%,var(--color-rosa))]">
            <Borboleta tamanho={150} className="pointer-events-none absolute -top-6 -right-8 rotate-[-14deg] text-white/15" />
          </div>
          <div className="px-5 pb-5">
            <span className="relative z-10 -mt-12 block w-fit rounded-full bg-[conic-gradient(from_200deg,#e3a1b5,var(--color-rosa),var(--color-vinho),#e3a1b5)] p-[3px] shadow-[0_18px_40px_-22px_rgba(94,26,50,0.7)]">
              <span className="block rounded-full bg-white p-1">
                <Avatar nome={pessoa.nome} foto={pessoa.foto} tamanho="xl" className="size-24 text-3xl sm:size-24" />
              </span>
            </span>
            <h1 className="mt-3 font-display text-2xl leading-tight text-vinho-escuro">{pessoa.nome}</h1>
            <p className="mt-0.5 text-sm text-suave">{pessoa.area || 'Portfólio na Bloom'}</p>

            <div className="mt-4 grid grid-cols-3 gap-2">
              <Estatistica valor={projetos.length} rotulo={projetos.length === 1 ? 'projeto' : 'projetos'} icone="pasta" />
              <Estatistica valor={colaboracoes.length} rotulo={colaboracoes.length === 1 ? 'colaboração' : 'colaborações'} icone="grupo" />
              <Estatistica valor={curtidas} rotulo="curtidas" icone="coracao" />
            </div>
            {emAndamento > 0 && (
              <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-tinta-2">
                <span className="size-2 rounded-full bg-rosa motion-safe:animate-pulse" aria-hidden="true" /> {emAndamento} {emAndamento === 1 ? 'projeto em andamento' : 'projetos em andamento'}
              </p>
            )}

            <div className="mt-4 flex gap-2">
              {podeCriar ? (
                <>
                  <Botao as={Link} to="/candidata/projetos/criar" tamanho="sm" className="h-10 flex-1">
                    <Icone nome="mais" tamanho={15} /> Novo projeto
                  </Botao>
                  <Botao as={Link} to="/candidata/perfil/editar" variante="secundario" tamanho="sm" className="h-10" aria-label="Editar perfil" title="Editar perfil">
                    <Icone nome="editar" tamanho={15} />
                  </Botao>
                </>
              ) : (
                <Botao as={Link} to={rotas.pessoa(pessoa.id)} variante="secundario" tamanho="sm" className="h-10 w-full">
                  Ver perfil completo
                </Botao>
              )}
            </div>
          </div>
        </div>

        {(competencias.length > 0 || tecnologias.size > 0 || pessoa.interesses.length > 0) && (
          <div className="flex flex-col gap-4 rounded-3xl border border-rosa/10 bg-white p-5">
            {tecnologias.size > 0 && (
              <div>
                <p className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-suave uppercase">
                  <Icone nome="codigo" tamanho={13} className="text-rosa" /> Tecnologias
                </p>
                <ul className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-tinta-2">
                  {[...tecnologias].slice(0, 14).map((t) => (
                    <li key={t}>
                      <PontoTecnologia nome={t} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {competencias.length > 0 && (
              <div className={cn(tecnologias.size > 0 && 'border-t border-rosa/10 pt-4')}>
                <p className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-suave uppercase">
                  <Icone nome="estrela" tamanho={13} className="text-rosa" /> Habilidades
                </p>
                <ul className="mt-2.5 flex flex-wrap gap-1.5">
                  {competencias.map((c) => (
                    <li key={c} className="rounded-full bg-vinho-escuro px-2.5 py-0.5 text-xs font-semibold text-white">
                      {c}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {pessoa.interesses.length > 0 && (
              <div className={cn((tecnologias.size > 0 || competencias.length > 0) && 'border-t border-rosa/10 pt-4')}>
                <p className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-suave uppercase">
                  <Icone nome="lampada" tamanho={13} className="text-rosa" /> Interesses
                </p>
                <ul className="mt-2.5 flex flex-wrap gap-1.5">
                  {pessoa.interesses.map((i) => (
                    <li key={i} className="rounded-full bg-blush/70 px-2.5 py-0.5 text-xs font-semibold text-vinho">
                      {i}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </aside>

      <div className="min-w-0">
        <nav aria-label="Seções do portfólio" className="mb-5 flex gap-1 overflow-x-auto rounded-2xl border border-rosa/10 bg-white p-1 [scrollbar-width:none]">
          {abas.map((a) => (
            <button
              key={a.id}
              type="button"
              aria-current={aba === a.id ? 'page' : undefined}
              onClick={() => setAba(a.id)}
              className={cn(
                'inline-flex h-10 shrink-0 items-center gap-2 rounded-xl px-4 text-sm transition-colors',
                aba === a.id ? 'bg-[linear-gradient(120deg,var(--color-rosa),var(--color-vinho))] font-semibold text-white shadow-[0_10px_20px_-14px_rgba(94,26,50,0.8)]' : 'text-tinta-2 hover:bg-blush/60 hover:text-tinta'
              )}
            >
              <Icone nome={a.icone} tamanho={16} className={aba === a.id ? 'text-white' : 'text-suave'} /> {a.rotulo}
              {a.total !== undefined && <span className={cn('rounded-full px-2 text-xs font-semibold tabular-nums', aba === a.id ? 'bg-white/25 text-white' : 'bg-blush text-vinho')}>{a.total}</span>}
            </button>
          ))}
        </nav>

        {aba === 'visao' && (
          <div className="flex flex-col gap-6">
            <section className="relative overflow-hidden rounded-3xl border border-rosa/10 bg-white shadow-[0_18px_40px_-34px_rgba(94,26,50,0.5)]">
              <p className="flex items-center gap-1.5 border-b border-rosa/10 bg-blush/25 px-5 py-2.5 text-xs text-suave">
                <Icone nome="documento" tamanho={13} />
                <span className="font-semibold text-tinta">{primeiro}</span> / README.md
              </p>
              <div className="relative p-5">
                <Borboleta tamanho={130} className="pointer-events-none absolute -right-6 -bottom-10 rotate-[-14deg] text-rosa/[0.08]" />
                <h2 className="flex items-center gap-2 font-display text-2xl text-vinho-escuro">
                  Olá, eu sou {primeiro} <Borboleta tamanho={22} className="text-rosa" />
                </h2>
                <p className="relative mt-2 max-w-2xl text-sm leading-relaxed whitespace-pre-line text-tinta-2">
                  {pessoa.bio || (souEu ? 'Escreva sua apresentação em Editar perfil para ela aparecer aqui, como o README de um perfil do GitHub.' : `${primeiro} ainda não escreveu uma apresentação.`)}
                </p>
                {souEu && !pessoa.bio && (
                  <Link to="/candidata/perfil/editar" className="relative mt-3 inline-flex items-center gap-1 text-sm font-semibold text-rosa hover:text-vinho">
                    <Icone nome="editar" tamanho={13} /> Escrever apresentação
                  </Link>
                )}
              </div>
            </section>

            {todos.length === 0 ? (
              <Vazio>
                <VazioIcone>
                  <Icone nome="pasta" />
                </VazioIcone>
                <VazioTitulo>{souEu ? 'Comece seu portfólio' : 'Nenhum projeto ainda'}</VazioTitulo>
                <VazioDescricao>{souEu ? 'Mostre o que você construiu: um site, uma análise de dados, um app ou um trabalho da faculdade.' : `${primeiro} ainda não publicou projetos.`}</VazioDescricao>
                {podeCriar && (
                  <VazioAcoes>
                    <Botao as={Link} to="/candidata/projetos/criar">
                      <Icone nome="mais" tamanho={15} /> Criar primeiro projeto
                    </Botao>
                  </VazioAcoes>
                )}
              </Vazio>
            ) : (
              <section aria-labelledby="titulo-destaques">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h2 id="titulo-destaques" className="flex items-center gap-2 font-display text-xl text-vinho-escuro">
                    <Icone nome="estrela" tamanho={18} className="text-rosa" /> Projetos em destaque
                  </h2>
                  {todos.length > destaques.length && (
                    <button type="button" onClick={() => setAba('projetos')} className="inline-flex items-center gap-1 text-sm font-semibold text-rosa hover:text-vinho">
                      Ver todos <Icone nome="seta" tamanho={13} />
                    </button>
                  )}
                </div>
                <ul className="animar-lista grid gap-4 sm:grid-cols-2">
                  {destaques.map((p) => (
                    <li key={p.id}>
                      <CartaoProjeto projeto={p} visao={visao} />
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <GradeContribuicoes contribuicoes={contribuicoes} />
            <div className="grid gap-6 xl:grid-cols-2">
              <BarraTecnologias projetos={todos} />
              <Atividade itens={atividade} visao={visao} />
            </div>
          </div>
        )}

        {aba === 'projetos' && <ListaProjetos projetos={projetos} visao={visao} podeCriar={podeCriar} />}

        {aba === 'colaboracoes' &&
          (colaboracoes.length ? (
            <ListaProjetos
              projetos={colaboracoes}
              visao={visao}
              extra={(p) => (
                <p className="mt-2 rounded-xl bg-blush/30 px-3 py-2 text-sm text-tinta-2">
                  <span className="font-semibold text-tinta">Projeto de {p.autora.nome}.</span> {p.minhaContribuicao ? `Contribuição: ${p.minhaContribuicao}` : 'Contribuição ainda não descrita.'}
                  {(p.inicio || p.fim) && <span className="text-suave"> · {periodo(p.inicio, p.fim, 'atual')}</span>}
                </p>
              )}
            />
          ) : (
            <Vazio>
              <VazioIcone>
                <Icone nome="grupo" />
              </VazioIcone>
              <VazioTitulo>Nenhuma colaboração ainda</VazioTitulo>
              <VazioDescricao>{souEu ? 'Use “Quero colaborar” em um projeto de outra integrante para começar.' : `${primeiro} ainda não colabora em projetos de outras integrantes.`}</VazioDescricao>
              {souEu && visao === 'candidata' && (
                <VazioAcoes>
                  <Botao as={Link} to="/candidata/projetos" variante="secundario">
                    <Icone nome="busca" tamanho={15} /> Explorar projetos
                  </Botao>
                </VazioAcoes>
              )}
            </Vazio>
          ))}
      </div>
    </div>
  )
}

export default Portfolio
