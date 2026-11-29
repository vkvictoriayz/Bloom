import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'

import Icone from '../../components/Icone'
import { Borboleta } from '../../components/Logo'
import { periodo } from '../../components/candidata/utilPerfil'
import Avatar from '../../components/comunidade/Avatar'
import EnviarPublicacao from '../../components/mensagens/EnviarPublicacao'
import { BadgeTecnologia, CapaProjeto, Categoria, ICONE_CATEGORIA, PilhaPessoas, StatusProjeto } from '../../components/projetos/Elementos'
import Markdown from '../../components/projetos/Markdown'
import { Comentarios } from '../../components/social/CartaoPost'
import Botao from '../../components/ui/Botao'
import BotaoVoltar from '../../components/ui/BotaoVoltar'
import { AreaTexto, Aviso } from '../../components/ui/Campo'
import Esqueleto from '../../components/ui/Esqueleto'
import { Vazio, VazioAcoes, VazioDescricao, VazioTitulo } from '../../components/ui/Vazio'
import { useSessao } from '../../hooks/useSessao'
import { lerPerfis, tempoRelativo } from '../../services/comunidade'
import { acaoParticipante, convidarParaProjeto, excluirProjeto, lerProjeto, querColaborar, ROTULO_ATIVIDADE, rotasProjetos, sairDoProjeto } from '../../services/projetosApi'
import { curtirPublicacao, dataCompleta, definirSalva } from '../../services/social'
import { cn } from '../../lib/cn'

const dataCurta = (d) => new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })

function LinkExterno({ url, icone, rotulo }) {
  if (!url) return null
  return (
    <li>
      <a href={url} target="_blank" rel="noreferrer" className="group flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-sm transition-colors hover:bg-blush/50">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-blush text-vinho">
          <Icone nome={icone} tamanho={15} />
        </span>
        <span className="min-w-0">
          <span className="block font-semibold text-tinta group-hover:text-vinho">{rotulo}</span>
          <span className="block truncate text-xs text-suave">{url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</span>
        </span>
      </a>
    </li>
  )
}

function Convidar({ projeto, aoConvidar }) {
  const [busca, setBusca] = useState('')
  const [pessoas, setPessoas] = useState([])
  const [estado, setEstado] = useState({})

  useEffect(() => {
    if (busca.trim().length < 2) return undefined
    let ativo = true
    const t = setTimeout(() => {
      lerPerfis({ busca: busca.trim() })
        .then((r) => ativo && setPessoas(r.perfis.slice(0, 6)))
        .catch(() => ativo && setPessoas([]))
    }, 250)
    return () => {
      ativo = false
      clearTimeout(t)
    }
  }, [busca])

  const ja = new Set([projeto.autora.id, ...projeto.colaboradoras.map((c) => c.id), ...(projeto.pendentes ?? []).map((p) => p.id)])

  async function convidar(p) {
    setEstado((e) => ({ ...e, [p.id]: 'enviando' }))
    try {
      await convidarParaProjeto(projeto.id, p.id)
      setEstado((e) => ({ ...e, [p.id]: 'ok' }))
      aoConvidar()
    } catch (falha) {
      setEstado((e) => ({ ...e, [p.id]: falha.message }))
    }
  }

  return (
    <div className="rounded-2xl border border-dashed border-rosa/25 bg-blush/20 p-4">
      <p className="flex items-center gap-2 text-sm font-bold text-tinta">
        <Icone nome="mais" tamanho={15} className="text-rosa" /> Convidar integrantes
      </p>
      <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Busque pelo nome ou pela área" className="mt-2 h-10 w-full rounded-full border border-rosa/20 bg-white px-4 text-sm focus:border-rosa focus:ring-4 focus:ring-rosa/15 focus:outline-none" />
      {busca.trim().length >= 2 && (
        <ul className="mt-2 flex flex-col">
          {pessoas.length === 0 && <li className="px-2 py-2 text-sm text-suave">Ninguém encontrado.</li>}
          {pessoas.map((p) => (
            <li key={p.id} className="flex items-center gap-3 px-2 py-2">
              <Avatar nome={p.nome} foto={p.foto} tamanho="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-tinta">{p.nome}</span>
                <span className="block truncate text-xs text-suave">{typeof estado[p.id] === 'string' && !['ok', 'enviando'].includes(estado[p.id]) ? estado[p.id] : p.area || 'Integrante da Bloom'}</span>
              </span>
              {ja.has(p.id) || estado[p.id] === 'ok' ? (
                <span className="text-xs font-semibold text-sucesso">{estado[p.id] === 'ok' ? 'Convidada' : 'Já participa'}</span>
              ) : (
                <Botao tamanho="sm" disabled={estado[p.id] === 'enviando'} onClick={() => convidar(p)}>
                  Convidar
                </Botao>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function ContribuicaoEditavel({ projeto, pessoa, podeEditar, aoSalvar }) {
  const [editando, setEditando] = useState(false)
  const [valor, setValor] = useState(pessoa.contribuicao ?? '')
  const [erro, setErro] = useState('')
  if (!editando) {
    return (
      <p className="mt-1 text-sm text-tinta-2">
        {pessoa.contribuicao ? pessoa.contribuicao : <span className="text-suave italic">Contribuição ainda não descrita.</span>}
        {podeEditar && (
          <button type="button" onClick={() => setEditando(true)} className="ml-2 text-xs font-semibold text-rosa hover:text-vinho">
            {pessoa.contribuicao ? 'Editar' : 'Descrever'}
          </button>
        )}
      </p>
    )
  }
  return (
    <form
      className="mt-2 flex flex-col gap-2"
      onSubmit={async (e) => {
        e.preventDefault()
        try {
          await acaoParticipante(projeto.id, pessoa.id, { acao: 'contribuicao', contribuicao: valor })
          setEditando(false)
          aoSalvar()
        } catch (falha) {
          setErro(falha.message)
        }
      }}
    >
      <AreaTexto value={valor} onChange={(e) => setValor(e.target.value)} maxLength={300} rows={2} placeholder="Ex.: interface, testes, documentação, análise dos dados…" className="min-h-0" />
      <div className="flex gap-2">
        <Botao type="submit" tamanho="sm">
          Salvar
        </Botao>
        <Botao tamanho="sm" variante="fantasma" onClick={() => setEditando(false)}>
          Cancelar
        </Botao>
      </div>
      {erro && <p className="text-xs text-erro">{erro}</p>}
    </form>
  )
}

/** Página de um projeto (como a página de um repositório), para candidatas e empresas. */
function ProjetoDetalhe({ visao = 'candidata' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const sessao = useSessao()
  const meuId = sessao?.usuario?.id
  const rotas = rotasProjetos(visao)
  const [parametros, setParametros] = useSearchParams()
  const aba = ['participantes', 'atividade', 'comentarios'].includes(parametros.get('aba')) ? parametros.get('aba') : 'visao'
  const [projeto, setProjeto] = useState(null)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [pedido, setPedido] = useState(null)
  const [excluindo, setExcluindo] = useState(false)
  const [ocupado, setOcupado] = useState(false)

  const carregar = useCallback(async () => {
    try {
      const r = await lerProjeto(id)
      setProjeto(r.projeto)
      document.title = `${r.projeto.nome} · BLOOM`
    } catch (e) {
      setErro(e.message)
    }
  }, [id])

  useEffect(() => {
    carregar()
  }, [carregar])

  useEffect(() => {
    if (!aviso) return undefined
    const t = setTimeout(() => setAviso(''), 2600)
    return () => clearTimeout(t)
  }, [aviso])

  async function agir(fn, mensagem) {
    setOcupado(true)
    setErro('')
    try {
      await fn()
      if (mensagem) setAviso(mensagem)
      await carregar()
    } catch (e) {
      setErro(e.message)
    } finally {
      setOcupado(false)
    }
  }

  async function curtir() {
    const antes = projeto
    setProjeto((p) => ({ ...p, curtiu: !p.curtiu, curtidas: p.curtidas + (p.curtiu ? -1 : 1) }))
    try {
      const r = await curtirPublicacao(projeto.ref)
      setProjeto((p) => ({ ...p, curtiu: r.curtiu, curtidas: r.curtidas }))
    } catch (e) {
      setProjeto(antes)
      setErro(e.message)
    }
  }

  async function salvar() {
    const salvar = !projeto.salvo
    setProjeto((p) => ({ ...p, salvo: salvar, salvos: p.salvos + (salvar ? 1 : -1) }))
    try {
      await definirSalva(projeto.ref, salvar)
      setAviso(salvar ? 'Projeto salvo' : 'Removido dos salvos')
    } catch (e) {
      setProjeto((p) => ({ ...p, salvo: !salvar }))
      setErro(e.message)
    }
  }

  if (erro && !projeto) {
    return (
      <Vazio>
        <VazioTitulo>Projeto indisponível</VazioTitulo>
        <VazioDescricao>{erro}</VazioDescricao>
        <VazioAcoes>
          <Botao as={Link} to={rotas.inicio} variante="secundario">
            Voltar aos projetos
          </Botao>
        </VazioAcoes>
      </Vazio>
    )
  }
  if (!projeto) {
    return (
      <div className="flex flex-col gap-5">
        <Esqueleto className="h-10 w-72" />
        <Esqueleto className="h-64 rounded-3xl" />
        <Esqueleto className="h-80 rounded-3xl" />
      </div>
    )
  }

  const p = projeto
  const empresa = visao === 'empresa'
  const links = p.links
  const total = p.colaboradoras.length + 1
  const abas = [
    { id: 'visao', rotulo: 'Visão geral', icone: 'livro' },
    { id: 'participantes', rotulo: 'Participantes', icone: 'grupo', total },
    { id: 'atividade', rotulo: 'Atividade', icone: 'relogio' },
    { id: 'comentarios', rotulo: 'Comentários', icone: 'mensagem', total: p.comentarios },
  ]
  const acaoBotao = 'inline-flex h-9 items-center gap-1.5 rounded-full border border-rosa/20 bg-white px-3.5 text-sm font-semibold text-tinta-2 transition-colors hover:border-rosa/50 hover:bg-blush/50'
  const pedidos = (p.pendentes ?? []).filter((x) => x.status === 'solicitada')
  const convitesEnviados = (p.pendentes ?? []).filter((x) => x.status === 'convidada')

  return (
    <div className="flex flex-col gap-5">
      <BotaoVoltar para={rotas.inicio} rotulo="Projetos" />

      {p.relacao === 'convidada' && (
        <div className="relative flex flex-wrap items-center gap-3 overflow-hidden rounded-3xl border border-rosa/20 bg-[radial-gradient(ellipse_80%_120%_at_100%_0%,#f2c9d5,transparent_70%),linear-gradient(120deg,#fdf6f8,#f6e6eb)] p-4">
          <Borboleta tamanho={90} className="pointer-events-none absolute -right-4 -bottom-6 rotate-[-14deg] text-rosa/[0.12]" />
          <p className="relative flex-1 text-sm text-tinta">
            <strong>{p.autora.nome}</strong> convidou você para colaborar neste projeto.
          </p>
          <div className="relative flex gap-2">
            <Botao tamanho="sm" disabled={ocupado} onClick={() => agir(() => acaoParticipante(p.id, meuId, { acao: 'aceitar' }), 'Agora você colabora neste projeto')}>
              Aceitar convite
            </Botao>
            <Botao tamanho="sm" variante="secundario" disabled={ocupado} onClick={() => agir(() => acaoParticipante(p.id, meuId, { acao: 'recusar' }), 'Convite recusado')}>
              Recusar
            </Botao>
          </div>
        </div>
      )}

      {/* Cabeçalho: autora / nome e ações */}
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 text-lg">
              <Icone nome="pasta" tamanho={20} className="text-suave" />
              <Link to={rotas.pessoa(p.autora.id)} className="text-tinta-2 hover:text-vinho hover:underline">
                {p.autora.nome}
              </Link>
              <span className="text-suave">/</span>
              <span className="font-display text-2xl text-vinho-escuro sm:text-3xl">{p.nome}</span>
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <StatusProjeto fim={p.fim} />
              <Categoria nome={p.categoria} />
              {p.relacao === 'criadora' && <span className="rounded-full bg-vinho-escuro px-2.5 py-0.5 text-[11px] font-bold text-white">Você criou</span>}
              {p.relacao === 'colaboradora' && <span className="rounded-full bg-rosa px-2.5 py-0.5 text-[11px] font-bold text-white">Você colabora</span>}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={curtir} aria-pressed={p.curtiu} className={cn(acaoBotao, p.curtiu && 'border-rosa/50 text-rosa')}>
              <Icone nome="coracao" tamanho={16} preenchido={p.curtiu} /> {p.curtiu ? 'Curtido' : 'Curtir'}
              <span className="rounded-full bg-blush px-1.5 text-xs tabular-nums">{p.curtidas}</span>
            </button>
            <button type="button" onClick={salvar} aria-pressed={p.salvo} className={cn(acaoBotao, p.salvo && 'border-vinho/40 text-vinho')}>
              <Icone nome="salvar" tamanho={16} preenchido={p.salvo} /> {p.salvo ? 'Salvo' : 'Salvar'}
            </button>
            <button type="button" onClick={() => setEnviando(true)} className={acaoBotao}>
              <Icone nome="compartilhar" tamanho={15} /> Compartilhar
              {p.compartilhamentos > 0 && <span className="rounded-full bg-blush px-1.5 text-xs tabular-nums">{p.compartilhamentos}</span>}
            </button>
            {!empresa && p.podeEditar && (
              <Botao as={Link} to={`/candidata/projetos/${p.id}/editar`} tamanho="sm" className="h-9">
                <Icone nome="editar" tamanho={15} /> Editar
              </Botao>
            )}
            {!empresa && (p.relacao === null || p.relacao === 'recusada') && (
              <Botao tamanho="sm" className="h-9" onClick={() => setPedido('')}>
                <Icone nome="grupo" tamanho={15} /> Quero colaborar
              </Botao>
            )}
            {!empresa && p.relacao === 'solicitada' && (
              <Botao tamanho="sm" variante="secundario" className="h-9" disabled={ocupado} onClick={() => agir(() => sairDoProjeto(p.id), 'Pedido cancelado')}>
                <Icone nome="relogio" tamanho={15} /> Pedido enviado · cancelar
              </Botao>
            )}
          </div>
        </div>

        {pedido !== null && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              agir(() => querColaborar(p.id, pedido), 'Pedido enviado para a criadora').then(() => setPedido(null))
            }}
            className="flex animate-[entrar_.3s_var(--ease-bloom)_both] flex-col gap-2 rounded-3xl border border-rosa/20 bg-white p-4"
          >
            <label htmlFor="mensagem-colaborar" className="text-sm font-bold text-tinta">
              Conte para {p.autora.nome.split(' ')[0]} como você quer contribuir (opcional)
            </label>
            <AreaTexto id="mensagem-colaborar" value={pedido} onChange={(e) => setPedido(e.target.value)} maxLength={300} rows={2} placeholder="Ex.: posso ajudar com a interface e com os testes." className="min-h-0" />
            <div className="flex gap-2">
              <Botao type="submit" tamanho="sm" disabled={ocupado}>
                Enviar pedido
              </Botao>
              <Botao tamanho="sm" variante="fantasma" onClick={() => setPedido(null)}>
                Cancelar
              </Botao>
            </div>
          </form>
        )}
        {aviso && (
          <p role="status" className="w-fit animate-[surgir_.3s_var(--ease-bloom)_both] rounded-full bg-sucesso-claro px-3 py-1 text-xs font-bold text-sucesso">
            <Icone nome="check" tamanho={13} className="mr-1 inline" />
            {aviso}
          </p>
        )}
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
      </header>

      <div className="overflow-hidden rounded-[1.75rem] border border-rosa/10 shadow-[0_24px_50px_-36px_rgba(94,26,50,0.6)]">
        <div className="aspect-[21/8] max-h-[360px] w-full">
          <CapaProjeto projeto={p} grande />
        </div>
      </div>

      <nav aria-label="Seções do projeto" className="-mx-1 flex gap-1 overflow-x-auto border-b border-rosa/15 px-1 [scrollbar-width:none]">
        {abas.map((a) => (
          <button
            key={a.id}
            type="button"
            aria-current={aba === a.id ? 'page' : undefined}
            onClick={() => setParametros(a.id === 'visao' ? {} : { aba: a.id }, { replace: true })}
            className={cn('relative inline-flex h-12 shrink-0 items-center px-2 text-sm', aba === a.id ? 'font-semibold text-tinta' : 'text-tinta-2 hover:text-tinta')}
          >
            <span className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-blush/60">
              <Icone nome={a.icone} tamanho={16} className={aba === a.id ? 'text-rosa' : 'text-suave'} /> {a.rotulo}
              {a.total !== undefined && <span className="rounded-full bg-blush px-2 text-xs font-semibold text-vinho">{a.total}</span>}
              {a.id === 'participantes' && pedidos.length > 0 && <span className="rounded-full bg-rosa px-1.5 text-[11px] font-bold text-white">{pedidos.length} novo{pedidos.length > 1 ? 's' : ''}</span>}
            </span>
            <span aria-hidden="true" className={cn('absolute inset-x-2 -bottom-px h-[3px] rounded-full bg-[linear-gradient(90deg,var(--color-rosa),var(--color-vinho))] transition-opacity', aba === a.id ? 'opacity-100' : 'opacity-0')} />
          </button>
        ))}
      </nav>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          {aba === 'visao' && (
            <section aria-label="Documentação" className="overflow-hidden rounded-3xl border border-rosa/10 bg-white">
              <header className="flex items-center gap-2 border-b border-rosa/10 bg-blush/20 px-5 py-3 text-sm font-semibold text-tinta">
                <Icone nome="livro" tamanho={16} className="text-rosa" /> README
              </header>
              <div className="flex flex-col gap-6 p-5 sm:p-7">
                {p.documentacao ? (
                  <Markdown texto={p.documentacao} />
                ) : (
                  <div>
                    <h2 className="font-display text-[1.7rem] text-vinho-escuro">{p.nome}</h2>
                    <p className="mt-2 leading-relaxed whitespace-pre-line text-tinta-2">{p.descricao || 'Este projeto ainda não tem descrição.'}</p>
                    {p.podeEditar && !empresa && (
                      <p className="mt-4 rounded-2xl border border-dashed border-rosa/25 px-4 py-3 text-sm text-suave">
                        Adicione uma documentação (como um README) em{' '}
                        <Link to={`/candidata/projetos/${p.id}/editar`} className="font-semibold text-rosa hover:underline">
                          Editar
                        </Link>{' '}
                        para explicar como o projeto funciona.
                      </p>
                    )}
                  </div>
                )}
                {p.objetivo && (
                  <div className="rounded-2xl border border-rosa/15 bg-blush/20 p-4">
                    <p className="sobretitulo">Objetivo</p>
                    <p className="mt-1 leading-relaxed text-tinta-2">{p.objetivo}</p>
                  </div>
                )}
              </div>
            </section>
          )}

          {aba === 'participantes' && (
            <section aria-label="Participantes" className="flex flex-col gap-5">
              <ul className="divide-y divide-rosa/10 overflow-hidden rounded-3xl border border-rosa/10 bg-white">
                <li className="flex gap-4 p-5">
                  <Avatar nome={p.autora.nome} foto={p.autora.foto} tamanho="md" />
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2">
                      <Link to={rotas.pessoa(p.autora.id)} className="font-bold text-tinta hover:text-vinho">
                        {p.autora.nome}
                      </Link>
                      <span className="rounded-full bg-vinho-escuro px-2 py-0.5 text-[10px] font-bold text-white uppercase">Criadora</span>
                    </p>
                    <p className="text-sm text-suave">{p.autora.area || 'Integrante da Bloom'} · criou em {dataCurta(p.criadoEm)}</p>
                  </div>
                </li>
                {p.colaboradoras.map((c) => (
                  <li key={c.id} className="flex gap-4 p-5">
                    <Avatar nome={c.nome} foto={c.foto} tamanho="md" />
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2">
                        <Link to={rotas.pessoa(c.id)} className="font-bold text-tinta hover:text-vinho">
                          {c.nome}
                        </Link>
                        <span className="rounded-full bg-blush px-2 py-0.5 text-[10px] font-bold text-vinho uppercase">Colaboradora</span>
                      </p>
                      <p className="text-xs text-suave">Desde {dataCurta(c.desde)}</p>
                      <ContribuicaoEditavel projeto={p} pessoa={c} podeEditar={!empresa && (c.id === meuId || p.podeGerenciar)} aoSalvar={carregar} />
                    </div>
                    {!empresa && (p.podeGerenciar || c.id === meuId) && (
                      <Botao tamanho="sm" variante="fantasma" className="shrink-0 text-erro" disabled={ocupado} onClick={() => agir(() => (c.id === meuId ? sairDoProjeto(p.id) : acaoParticipante(p.id, c.id, { acao: 'remover' })), c.id === meuId ? 'Você saiu do projeto' : 'Integrante removida')}>
                        {c.id === meuId ? 'Sair' : 'Remover'}
                      </Botao>
                    )}
                  </li>
                ))}
              </ul>

              {p.podeGerenciar && (
                <>
                  {pedidos.length > 0 && (
                    <div className="rounded-3xl border border-rosa/20 bg-white p-5">
                      <p className="flex items-center gap-2 font-display text-lg text-vinho-escuro">
                        <Icone nome="grupo" tamanho={17} className="text-rosa" /> Pedidos para colaborar
                      </p>
                      <ul className="mt-3 flex flex-col gap-3">
                        {pedidos.map((x) => (
                          <li key={x.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-blush/25 p-3">
                            <Avatar nome={x.nome} foto={x.foto} tamanho="sm" />
                            <div className="min-w-0 flex-1">
                              <Link to={rotas.pessoa(x.id)} className="font-semibold text-tinta hover:text-vinho">
                                {x.nome}
                              </Link>
                              <p className="text-xs text-suave">{tempoRelativo(x.em)}</p>
                              {x.mensagem && <p className="mt-1 text-sm text-tinta-2">“{x.mensagem}”</p>}
                            </div>
                            <Botao tamanho="sm" disabled={ocupado} onClick={() => agir(() => acaoParticipante(p.id, x.id, { acao: 'aceitar' }), `${x.nome.split(' ')[0]} agora colabora`)}>
                              Aceitar
                            </Botao>
                            <Botao tamanho="sm" variante="secundario" disabled={ocupado} onClick={() => agir(() => acaoParticipante(p.id, x.id, { acao: 'recusar' }), 'Pedido recusado')}>
                              Recusar
                            </Botao>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {convitesEnviados.length > 0 && (
                    <div className="rounded-3xl border border-rosa/10 bg-white p-5">
                      <p className="text-sm font-bold text-tinta">Convites aguardando resposta</p>
                      <ul className="mt-2 flex flex-col gap-2">
                        {convitesEnviados.map((x) => (
                          <li key={x.id} className="flex items-center gap-3">
                            <Avatar nome={x.nome} foto={x.foto} tamanho="sm" />
                            <span className="min-w-0 flex-1 truncate text-sm text-tinta-2">{x.nome}</span>
                            <button type="button" className="text-xs font-semibold text-erro hover:underline" onClick={() => agir(() => acaoParticipante(p.id, x.id, { acao: 'remover' }), 'Convite cancelado')}>
                              Cancelar convite
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <Convidar projeto={p} aoConvidar={carregar} />
                </>
              )}
            </section>
          )}

          {aba === 'atividade' && (
            <section aria-label="Atividade" className="rounded-3xl border border-rosa/10 bg-white p-5">
              {p.atividade.length === 0 ? (
                <p className="text-sm text-suave">Ainda não há atividade registrada neste projeto.</p>
              ) : (
                <ol className="relative flex flex-col gap-4 border-l-2 border-rosa/15 pl-5">
                  {p.atividade.map((a) => (
                    <li key={a.id} className="relative">
                      <span className="absolute top-1 -left-[27px] grid size-3 place-items-center rounded-full bg-rosa ring-4 ring-white" aria-hidden="true" />
                      <p className="flex flex-wrap items-center gap-1.5 text-sm text-tinta-2">
                        {a.pessoa && <Avatar nome={a.pessoa.nome} foto={a.pessoa.foto} tamanho="sm" className="size-6 text-[9px]" />}
                        <strong className="text-tinta">{a.pessoa?.nome ?? 'Alguém'}</strong> {ROTULO_ATIVIDADE[a.tipo] ?? a.tipo}
                        {a.tipo === 'criou' || a.tipo === 'editou' ? '' : <span className="font-semibold text-vinho"> {p.nome}</span>}
                      </p>
                      {a.tipo === 'contribuiu' && a.detalhe && <p className="mt-0.5 text-xs text-suave">“{a.detalhe}”</p>}
                      <time className="text-xs text-suave" dateTime={a.em} title={dataCompleta(a.em)}>
                        {tempoRelativo(a.em)}
                      </time>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          )}

          {aba === 'comentarios' && (
            <section aria-label="Comentários" className="rounded-3xl border border-rosa/10 bg-white p-2 sm:p-3">
              <Comentarios publicacao={{ ref: p.ref }} visao={visao} aoErro={setErro} aoMudarTotal={(n) => setProjeto((x) => ({ ...x, comentarios: n }))} />
            </section>
          )}
        </div>

        <aside aria-label="Sobre o projeto" className="flex flex-col gap-5 lg:sticky lg:top-24">
          <section className="rounded-3xl border border-rosa/10 bg-white p-5">
            <h2 className="font-display text-lg text-vinho-escuro">Sobre</h2>
            <p className="mt-2 text-sm leading-relaxed text-tinta-2">{p.descricao || 'Sem descrição.'}</p>
            <ul className="mt-3 flex flex-col">
              <LinkExterno url={links.repositorio} icone="codigo" rotulo="Repositório" />
              <LinkExterno url={links.demo} icone="externo" rotulo="Demonstração" />
              <LinkExterno url={links.site} icone="globo" rotulo="Site" />
              <LinkExterno url={links.documentacao} icone="livro" rotulo="Documentação" />
              {links.outros.map((o) => (
                <LinkExterno key={o.url} url={o.url} icone="link" rotulo={o.rotulo} />
              ))}
            </ul>
            {p.tecnologias.length > 0 && (
              <div className="mt-4 border-t border-rosa/10 pt-4">
                <p className="text-sm font-bold text-tinta">Tecnologias</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {p.tecnologias.map((t) => (
                    <BadgeTecnologia key={t} nome={t} />
                  ))}
                </div>
              </div>
            )}
            <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-rosa/10 pt-4 text-sm">
              {[
                ['coracao', 'curtidas', p.curtidas],
                ['mensagem', 'comentários', p.comentarios],
                ['salvar', 'salvamentos', p.salvos],
                ['compartilhar', 'envios', p.compartilhamentos],
              ].map(([icone, rotulo, valor]) => (
                <div key={rotulo} className="flex items-center gap-2 text-tinta-2">
                  <Icone nome={icone} tamanho={15} className="text-rosa" />
                  <dd className="font-bold text-tinta tabular-nums">{valor}</dd>
                  <dt>{rotulo}</dt>
                </div>
              ))}
            </dl>
            <dl className="mt-4 flex flex-col gap-1.5 border-t border-rosa/10 pt-4 text-sm text-tinta-2">
              {p.categoria && (
                <div className="flex items-center gap-2">
                  <Icone nome={ICONE_CATEGORIA[p.categoria] ?? 'pasta'} tamanho={15} className="text-rosa" /> <dt className="sr-only">Categoria</dt>
                  <dd>{p.categoria}</dd>
                </div>
              )}
              {(p.inicio || p.fim) && (
                <div className="flex items-center gap-2">
                  <Icone nome="calendario" tamanho={15} className="text-rosa" /> <dt className="sr-only">Período</dt>
                  <dd>{periodo(p.inicio, p.fim, 'em andamento')}</dd>
                </div>
              )}
              <div className="flex items-center gap-2">
                <Icone nome="relogio" tamanho={15} className="text-rosa" /> <dt>Criado em</dt>
                <dd>{dataCurta(p.criadoEm)}</dd>
              </div>
            </dl>
          </section>

          <section className="rounded-3xl border border-rosa/10 bg-white p-5">
            <h2 className="flex items-center justify-between font-display text-lg text-vinho-escuro">
              Participantes <span className="rounded-full bg-blush px-2 text-xs font-semibold text-vinho">{total}</span>
            </h2>
            <div className="mt-3">
              <PilhaPessoas autora={p.autora} colaboradoras={p.colaboradoras} limite={8} tamanho="size-9" />
            </div>
            <Link to={rotas.portfolio(p.autora.id)} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-rosa hover:text-vinho">
              Ver portfólio de {p.autora.nome.split(' ')[0]} <Icone nome="seta" tamanho={13} />
            </Link>
          </section>

          {p.podeGerenciar && !empresa && (
            <section className="rounded-3xl border border-erro/20 bg-white p-5">
              {excluindo ? (
                <>
                  <p className="font-semibold text-erro">Excluir este projeto?</p>
                  <p className="mt-1 text-xs text-tinta-2">Some do portfólio de todas as participantes, com curtidas e comentários. Não dá para desfazer.</p>
                  <div className="mt-3 flex gap-2">
                    <Botao tamanho="sm" className="bg-erro hover:bg-erro/90" disabled={ocupado} onClick={() => agir(async () => { await excluirProjeto(p.id); navigate(`${rotas.inicio}?aba=portfolio`, { replace: true }) })}>
                      Excluir
                    </Botao>
                    <Botao tamanho="sm" variante="secundario" onClick={() => setExcluindo(false)}>
                      Cancelar
                    </Botao>
                  </div>
                </>
              ) : (
                <button type="button" onClick={() => setExcluindo(true)} className="inline-flex items-center gap-2 text-sm font-semibold text-erro hover:underline">
                  <Icone nome="lixeira" tamanho={15} /> Excluir projeto
                </button>
              )}
            </section>
          )}
        </aside>
      </div>

      {enviando && (
        <EnviarPublicacao
          daEmpresa={empresa}
          referencia={p.ref}
          previa={{ autor: p.autora.nome, texto: `${p.nome} — ${p.descricao}` }}
          aoFechar={() => setEnviando(false)}
          aoEnviar={() => setProjeto((x) => ({ ...x, compartilhamentos: x.compartilhamentos + 1 }))}
        />
      )}
    </div>
  )
}

export default ProjetoDetalhe
