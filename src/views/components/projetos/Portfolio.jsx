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
import { BarraTecnologias, Categoria, CartaoProjeto, GradeContribuicoes, PontoTecnologia, StatusProjeto } from './Elementos'
import { tempoRelativo } from '../../services/comunidade'
import { lerPortfolio, ROTULO_ATIVIDADE, rotasProjetos } from '../../services/projetosApi'
import { cn } from '../../lib/cn'

function LinhaProjeto({ p, visao, extra }) {
  const rotas = rotasProjetos(visao)
  return (
    <li className="flex animate-[entrar_.4s_var(--ease-bloom)_both] gap-4 py-6">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link to={rotas.projeto(p.id)} className="font-display text-xl text-vinho hover:text-rosa hover:underline">
            {p.nome}
          </Link>
          <StatusProjeto fim={p.fim} />
          <Categoria nome={p.categoria} />
        </div>
        {p.descricao && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-tinta-2">{p.descricao}</p>}
        {extra}
        <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-suave">
          {p.tecnologias[0] && <PontoTecnologia nome={p.tecnologias[0]} />}
          <span className="inline-flex items-center gap-1">
            <Icone nome="coracao" tamanho={13} /> {p.curtidas}
          </span>
          <span className="inline-flex items-center gap-1">
            <Icone nome="mensagem" tamanho={13} /> {p.comentarios}
          </span>
          {p.colaboradoras.length > 0 && (
            <span className="inline-flex items-center gap-1">
              <Icone nome="grupo" tamanho={13} /> {p.colaboradoras.length + 1} pessoas
            </span>
          )}
          <span>Atualizado {tempoRelativo(p.atualizadoEm)}</span>
        </p>
      </div>
    </li>
  )
}

function ListaProjetos({ projetos, visao }) {
  const [busca, setBusca] = useState('')
  const [tecnologia, setTecnologia] = useState('')
  const [ordem, setOrdem] = useState('atualizados')
  const tecnologias = [...new Set(projetos.flatMap((p) => p.tecnologias))].sort((a, b) => a.localeCompare(b, 'pt-BR'))
  const termo = busca.trim().toLowerCase()
  let lista = projetos.filter((p) => (!termo || `${p.nome} ${p.descricao} ${p.tecnologias.join(' ')}`.toLowerCase().includes(termo)) && (!tecnologia || p.tecnologias.includes(tecnologia)))
  if (ordem === 'atualizados') lista = [...lista].sort((a, b) => new Date(b.atualizadoEm) - new Date(a.atualizadoEm))
  if (ordem === 'nome') lista = [...lista].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  if (ordem === 'curtidas') lista = [...lista].sort((a, b) => b.curtidas - a.curtidas)
  const controle = 'h-9 rounded-full border border-rosa/20 bg-white px-3 text-sm text-tinta-2 transition-colors hover:border-rosa/40 focus:border-rosa focus:ring-4 focus:ring-rosa/15 focus:outline-none'

  return (
    <div>
      <div className="flex flex-col gap-2 border-b border-rosa/10 pb-4 lg:flex-row">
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
        </div>
      </div>
      {lista.length === 0 ? <p className="py-10 text-center text-sm text-suave">Nenhum projeto encontrado.</p> : <ul className="divide-y divide-rosa/10">{lista.map((p) => <LinhaProjeto key={p.id} p={p} visao={visao} />)}</ul>}
    </div>
  )
}

function Atividade({ itens, visao }) {
  if (!itens.length) return null
  const rotas = rotasProjetos(visao)
  return (
    <section aria-label="Atividade recente" className="rounded-3xl border border-rosa/10 bg-white p-5">
      <h2 className="text-base font-semibold text-tinta">Atividade recente</h2>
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
        <Esqueleto className="h-80 rounded-3xl" />
        <div className="flex flex-col gap-4">
          <Esqueleto className="h-32 rounded-3xl" />
          <Esqueleto className="h-48 rounded-3xl" />
        </div>
      </div>
    )
  }

  const { pessoa, projetos, colaboracoes, competencias, contribuicoes, atividade, souEu } = dados
  const todos = [...projetos, ...colaboracoes]
  const destaques = [...todos].sort((a, b) => b.curtidas + b.comentarios - (a.curtidas + a.comentarios) || new Date(b.atualizadoEm) - new Date(a.atualizadoEm)).slice(0, 6)
  const curtidas = todos.reduce((s, p) => s + p.curtidas, 0)
  const tecnologias = new Set(todos.flatMap((p) => p.tecnologias))
  const primeiro = pessoa.nome.split(' ')[0]

  const abas = [
    { id: 'visao', rotulo: 'Visão geral', icone: 'documento' },
    { id: 'projetos', rotulo: 'Projetos', icone: 'pasta', total: projetos.length },
    { id: 'colaboracoes', rotulo: 'Colaborações', icone: 'grupo', total: colaboracoes.length },
  ]

  return (
    <div className="grid grid-cols-1 gap-8 md:grid-cols-[240px_minmax(0,1fr)] lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside aria-label="Perfil" className="flex flex-col gap-4 md:sticky md:top-24 md:self-start">
        <div className="flex items-center gap-4 md:block">
          <span className="block w-fit shrink-0 rounded-full bg-[conic-gradient(from_200deg,#e3a1b5,var(--color-rosa),var(--color-vinho),#e3a1b5)] p-[3px] shadow-[0_18px_40px_-22px_rgba(94,26,50,0.7)]">
            <span className="block rounded-full bg-white p-1">
              <Avatar nome={pessoa.nome} foto={pessoa.foto} tamanho="xl" className="size-20 text-2xl sm:size-24 md:size-52 md:text-5xl lg:size-60" />
            </span>
          </span>
          <div className="min-w-0 md:mt-4">
            <h1 className="font-display text-2xl leading-tight text-vinho-escuro md:text-3xl">{pessoa.nome}</h1>
            <p className="mt-0.5 text-suave md:text-lg">{pessoa.area || 'Portfólio na Bloom'}</p>
          </div>
        </div>
        {souEu ? (
          <div className="flex gap-2">
            <Botao as={Link} to="/candidata/projetos/criar" className="flex-1">
              <Icone nome="mais" tamanho={15} /> Novo projeto
            </Botao>
            <Botao as={Link} to="/candidata/perfil/editar" variante="secundario">
              Editar perfil
            </Botao>
          </div>
        ) : (
          <Botao as={Link} to={rotas.pessoa(pessoa.id)} variante="secundario" className="w-full">
            Ver perfil completo
          </Botao>
        )}
        <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-tinta-2">
          <span>
            <strong className="text-tinta">{projetos.length}</strong> {projetos.length === 1 ? 'projeto' : 'projetos'}
          </span>
          <span>·</span>
          <span>
            <strong className="text-tinta">{colaboracoes.length}</strong> {colaboracoes.length === 1 ? 'colaboração' : 'colaborações'}
          </span>
          <span>·</span>
          <span>
            <strong className="text-tinta">{curtidas}</strong> curtidas
          </span>
        </p>
        {competencias.length > 0 && (
          <div className="border-t border-rosa/10 pt-4">
            <p className="text-sm font-bold text-tinta">Habilidades</p>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {competencias.map((c) => (
                <li key={c} className="rounded-full bg-vinho-escuro px-2.5 py-0.5 text-xs font-semibold text-white">
                  {c}
                </li>
              ))}
            </ul>
          </div>
        )}
        {tecnologias.size > 0 && (
          <div className="border-t border-rosa/10 pt-4">
            <p className="text-sm font-bold text-tinta">Tecnologias dominadas</p>
            <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-tinta-2">
              {[...tecnologias].slice(0, 14).map((t) => (
                <li key={t}>
                  <PontoTecnologia nome={t} />
                </li>
              ))}
            </ul>
          </div>
        )}
        {pessoa.interesses.length > 0 && (
          <div className="border-t border-rosa/10 pt-4">
            <p className="text-sm font-bold text-tinta">Interesses</p>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {pessoa.interesses.map((i) => (
                <li key={i} className="rounded-full bg-blush/70 px-2.5 py-0.5 text-xs font-semibold text-vinho">
                  {i}
                </li>
              ))}
            </ul>
          </div>
        )}
      </aside>

      <div className="min-w-0">
        <nav aria-label="Seções do portfólio" className="mb-6 flex gap-1 overflow-x-auto border-b border-rosa/15 [scrollbar-width:none]">
          {abas.map((a) => (
            <button key={a.id} type="button" aria-current={aba === a.id ? 'page' : undefined} onClick={() => setAba(a.id)} className={cn('relative inline-flex h-12 shrink-0 items-center px-2 text-sm', aba === a.id ? 'font-semibold text-tinta' : 'text-tinta-2 hover:text-tinta')}>
              <span className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-blush/60">
                <Icone nome={a.icone} tamanho={16} className={aba === a.id ? 'text-rosa' : 'text-suave'} /> {a.rotulo}
                {a.total !== undefined && <span className="rounded-full bg-blush px-2 text-xs font-semibold text-vinho">{a.total}</span>}
              </span>
              <span aria-hidden="true" className={cn('absolute inset-x-2 -bottom-px h-[3px] rounded-full bg-[linear-gradient(90deg,var(--color-rosa),var(--color-vinho))] transition-opacity', aba === a.id ? 'opacity-100' : 'opacity-0')} />
            </button>
          ))}
        </nav>

        {aba === 'visao' && (
          <div className="flex flex-col gap-6">
            <section className="relative overflow-hidden rounded-3xl border border-rosa/10 bg-white p-5">
              <Borboleta tamanho={120} className="pointer-events-none absolute -right-6 -bottom-8 rotate-[-14deg] text-rosa/[0.07]" />
              <p className="text-xs text-suave">
                <span className="font-semibold text-tinta">{primeiro}</span> / README
              </p>
              <h2 className="mt-1 flex items-center gap-2 font-display text-2xl text-vinho-escuro">
                Olá, eu sou {primeiro} <Borboleta tamanho={22} className="text-rosa" />
              </h2>
              <p className="relative mt-2 max-w-2xl text-sm leading-relaxed text-tinta-2">
                {pessoa.bio || (souEu ? 'Escreva sua apresentação em Editar perfil para ela aparecer aqui, como o README de um perfil do GitHub.' : `${primeiro} ainda não escreveu uma apresentação.`)}
              </p>
            </section>

            {todos.length === 0 ? (
              <Vazio>
                <VazioIcone>
                  <Icone nome="pasta" />
                </VazioIcone>
                <VazioTitulo>{souEu ? 'Comece seu portfólio' : 'Nenhum projeto ainda'}</VazioTitulo>
                <VazioDescricao>{souEu ? 'Mostre o que você construiu: um site, uma análise de dados, um app ou um trabalho da faculdade.' : `${primeiro} ainda não publicou projetos.`}</VazioDescricao>
                {souEu && (
                  <VazioAcoes>
                    <Botao as={Link} to="/candidata/projetos/criar">
                      <Icone nome="mais" tamanho={15} /> Criar primeiro projeto
                    </Botao>
                  </VazioAcoes>
                )}
              </Vazio>
            ) : (
              <section aria-label="Projetos em destaque">
                <h2 className="mb-3 text-base font-semibold text-tinta">Projetos em destaque</h2>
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
            <BarraTecnologias projetos={todos} />
            <Atividade itens={atividade} visao={visao} />
          </div>
        )}

        {aba === 'projetos' && (projetos.length ? <ListaProjetos projetos={projetos} visao={visao} /> : <p className="py-10 text-center text-sm text-suave">Nenhum projeto criado.</p>)}

        {aba === 'colaboracoes' &&
          (colaboracoes.length ? (
            <ul className="divide-y divide-rosa/10">
              {colaboracoes.map((p) => (
                <LinhaProjeto
                  key={p.id}
                  p={p}
                  visao={visao}
                  extra={
                    <p className="mt-2 text-sm text-tinta-2">
                      <span className="font-semibold text-tinta">Projeto de {p.autora.nome}.</span> {p.minhaContribuicao ? `Contribuição: ${p.minhaContribuicao}` : 'Contribuição ainda não descrita.'}
                      {(p.inicio || p.fim) && <span className="text-suave"> · {periodo(p.inicio, p.fim, 'atual')}</span>}
                    </p>
                  }
                />
              ))}
            </ul>
          ) : (
            <p className="py-10 text-center text-sm text-suave">{souEu ? 'Você ainda não colabora em projetos de outras integrantes. Use “Quero colaborar” em um projeto para começar.' : `${primeiro} ainda não colabora em projetos de outras integrantes.`}</p>
          ))}
      </div>
    </div>
  )
}

export default Portfolio
