import { useEffect, useId, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import Icone from '../../components/Icone'
import Avatar from '../../components/comunidade/Avatar'
import { BadgeTecnologia, CapaProjeto, Categoria, ICONE_CATEGORIA, StatusProjeto } from '../../components/projetos/Elementos'
import Markdown from '../../components/projetos/Markdown'
import Botao from '../../components/ui/Botao'
import BotaoVoltar from '../../components/ui/BotaoVoltar'
import { AreaTexto, Aviso, Campo, Entrada } from '../../components/ui/Campo'
import Esqueleto from '../../components/ui/Esqueleto'
import { useSessao } from '../../hooks/useSessao'
import { sincronizarAreaCandidata } from '../../services/candidataApi'
import { lerPerfis } from '../../services/comunidade'
import { criarProjeto, editarProjeto, lerProjetoParaEditar } from '../../services/projetosApi'
import { cn } from '../../lib/cn'

const CATEGORIAS = ['Web', 'Mobile', 'Dados', 'Inteligência artificial', 'UX/UI', 'DevOps e nuvem', 'Segurança', 'Jogos', 'Acadêmico', 'Open source', 'Outro']
const SUGESTOES = ['React', 'JavaScript', 'TypeScript', 'Python', 'Node.js', 'Java', 'SQL', 'HTML', 'CSS', 'Figma', 'Flutter', 'Power BI']
const LIMITE_CAPA = 400 * 1024
const MODELO_README = `# Nome do projeto

Uma frase sobre o que o projeto faz.

## Como funciona
- Principal funcionalidade
- Outra funcionalidade

## Como rodar
\`\`\`
npm install
npm run dev
\`\`\`

## O que aprendi
Conte os desafios e as decisões que você tomou.`

const VAZIO = {
  nome: '',
  descricao: '',
  objetivo: '',
  categoria: '',
  tecnologias: [],
  repositorio: '',
  demo: '',
  links: { site: '', documentacao: '', outros: [] },
  documentacao: '',
  inicio: '',
  fim: '',
  imagem: '',
}

// A capa vai para o banco junto do projeto: reduzimos para no máximo 400 KB.
async function prepararCapa(arquivo) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(arquivo.type)) throw new Error('Use uma imagem JPG, PNG ou WebP.')
  if (arquivo.size > 10 * 1024 * 1024) throw new Error('A imagem deve ter até 10 MB.')
  const url = URL.createObjectURL(arquivo)
  try {
    const img = await new Promise((ok, falha) => {
      const i = new Image()
      i.onload = () => ok(i)
      i.onerror = () => falha(new Error('O arquivo não é uma imagem válida.'))
      i.src = url
    })
    for (const lado of [1600, 1280, 1024]) {
      const escala = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.naturalWidth * escala)
      canvas.height = Math.round(img.naturalHeight * escala)
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
      for (const qualidade of [0.85, 0.72, 0.6]) {
        const dataUrl = canvas.toDataURL('image/webp', qualidade)
        if (dataUrl.startsWith('data:image/webp') && (dataUrl.length * 3) / 4 <= LIMITE_CAPA) return dataUrl
        const jpeg = canvas.toDataURL('image/jpeg', qualidade)
        if ((jpeg.length * 3) / 4 <= LIMITE_CAPA) return jpeg
      }
    }
    throw new Error('Não foi possível reduzir a imagem para 400 KB. Tente outra.')
  } finally {
    URL.revokeObjectURL(url)
  }
}

function Secao({ numero, titulo, descricao, children }) {
  return (
    <section className="rounded-3xl border border-rosa/10 bg-white p-5 shadow-[0_18px_40px_-34px_rgba(94,26,50,0.5)] sm:p-6">
      <header className="mb-4 flex items-start gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,var(--color-rosa),var(--color-vinho))] text-sm font-bold text-white">{numero}</span>
        <div>
          <h2 className="font-display text-xl text-vinho-escuro">{titulo}</h2>
          {descricao && <p className="text-sm text-suave">{descricao}</p>}
        </div>
      </header>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  )
}

function Tecnologias({ itens, aoMudar }) {
  const [texto, setTexto] = useState('')
  const id = useId()
  function incluir(valor) {
    const novos = valor
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .filter((t) => !itens.some((i) => i.toLowerCase() === t.toLowerCase()))
    if (novos.length) aoMudar([...itens, ...novos].slice(0, 15))
    setTexto('')
  }
  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold text-tinta-2">
        Tecnologias <span className="font-normal text-suave">(até 15)</span>
      </label>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {itens.map((t) => (
          <span key={t} className="inline-flex items-center gap-1">
            <BadgeTecnologia nome={t} />
            <button type="button" onClick={() => aoMudar(itens.filter((i) => i !== t))} aria-label={`Remover ${t}`} className="grid size-5 place-items-center rounded-full text-suave hover:bg-blush hover:text-erro">
              <Icone nome="fechar" tamanho={11} />
            </button>
          </span>
        ))}
      </div>
      <Entrada
        id={id}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault()
            incluir(texto)
          }
        }}
        onBlur={() => texto.trim() && incluir(texto)}
        placeholder="Digite e aperte Enter (ex.: React, Python)"
        className="mt-2"
      />
      <div className="mt-2 flex flex-wrap gap-1.5">
        {SUGESTOES.filter((s) => !itens.includes(s)).map((s) => (
          <button key={s} type="button" onClick={() => incluir(s)} className="rounded-full border border-dashed border-rosa/25 px-2.5 py-0.5 text-xs font-semibold text-tinta-2 transition-colors hover:border-rosa hover:text-vinho">
            + {s}
          </button>
        ))}
      </div>
    </div>
  )
}

function ConvidarNoCadastro({ convidadas, aoMudar }) {
  const [busca, setBusca] = useState('')
  const [pessoas, setPessoas] = useState([])
  useEffect(() => {
    if (busca.trim().length < 2) return undefined
    let ativo = true
    const t = setTimeout(() => lerPerfis({ busca: busca.trim() }).then((r) => ativo && setPessoas(r.perfis.slice(0, 6))).catch(() => {}), 250)
    return () => {
      ativo = false
      clearTimeout(t)
    }
  }, [busca])
  return (
    <div>
      {convidadas.length > 0 && (
        <ul className="mb-3 flex flex-wrap gap-2">
          {convidadas.map((p) => (
            <li key={p.id} className="inline-flex items-center gap-2 rounded-full border border-rosa/20 bg-blush/30 py-1 pr-2 pl-1">
              <Avatar nome={p.nome} foto={p.foto} tamanho="sm" className="size-6 text-[9px]" />
              <span className="text-sm font-semibold text-tinta">{p.nome}</span>
              <button type="button" onClick={() => aoMudar(convidadas.filter((x) => x.id !== p.id))} aria-label={`Tirar ${p.nome}`} className="text-suave hover:text-erro">
                <Icone nome="fechar" tamanho={12} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <Entrada value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Busque integrantes para convidar" aria-label="Buscar integrantes para convidar" />
      {busca.trim().length >= 2 && (
        <ul className="mt-2 flex flex-col">
          {pessoas.filter((p) => !convidadas.some((c) => c.id === p.id)).map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => {
                  aoMudar([...convidadas, p].slice(0, 10))
                  setBusca('')
                }}
                className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-blush/40"
              >
                <Avatar nome={p.nome} foto={p.foto} tamanho="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-tinta">{p.nome}</span>
                  <span className="block truncate text-xs text-suave">{p.area || 'Integrante da Bloom'}</span>
                </span>
                <span className="text-xs font-semibold text-rosa">Convidar</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-xs text-suave">Elas recebem um convite e só passam a participar quando aceitarem.</p>
    </div>
  )
}

function Previa({ dados, autora, convidadas }) {
  const projeto = { ...dados, capa: null, autora, colaboradoras: [] }
  return (
    <div className="flex flex-col gap-5">
      <p className="flex flex-wrap items-center gap-2 text-lg">
        <Icone nome="pasta" tamanho={20} className="text-suave" />
        <span className="text-tinta-2">{autora.nome}</span>
        <span className="text-suave">/</span>
        <span className="font-display text-2xl text-vinho-escuro">{dados.nome || 'Nome do projeto'}</span>
      </p>
      <div className="flex flex-wrap gap-2">
        <StatusProjeto fim={dados.fim} />
        <Categoria nome={dados.categoria} />
      </div>
      <div className="aspect-[21/8] overflow-hidden rounded-[1.75rem] border border-rosa/10">
        {dados.imagem ? <img src={dados.imagem} alt="" className="h-full w-full object-cover" /> : <CapaProjeto projeto={{ ...projeto, nome: dados.nome || 'Projeto' }} grande />}
      </div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px]">
        <section className="overflow-hidden rounded-3xl border border-rosa/10 bg-white">
          <header className="flex items-center gap-2 border-b border-rosa/10 bg-blush/20 px-5 py-3 text-sm font-semibold text-tinta">
            <Icone nome="livro" tamanho={16} className="text-rosa" /> README
          </header>
          <div className="p-5">{dados.documentacao ? <Markdown texto={dados.documentacao} /> : <p className="text-sm text-suave">{dados.descricao || 'Sem documentação.'}</p>}</div>
        </section>
        <aside className="rounded-3xl border border-rosa/10 bg-white p-5 text-sm">
          <p className="font-display text-lg text-vinho-escuro">Sobre</p>
          <p className="mt-2 text-tinta-2">{dados.descricao || 'Sem descrição.'}</p>
          {dados.objetivo && <p className="mt-2 text-tinta-2"><strong>Objetivo:</strong> {dados.objetivo}</p>}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {dados.tecnologias.map((t) => (
              <BadgeTecnologia key={t} nome={t} />
            ))}
          </div>
          {convidadas.length > 0 && <p className="mt-3 text-xs text-suave">{convidadas.length} {convidadas.length === 1 ? 'convite será enviado' : 'convites serão enviados'} ao publicar.</p>}
        </aside>
      </div>
    </div>
  )
}

function FormularioProjeto() {
  const { id } = useParams()
  const editando = Boolean(id)
  const navigate = useNavigate()
  const sessao = useSessao()
  const usuario = sessao?.usuario
  const [dados, setDados] = useState(editando ? null : VAZIO)
  const [original, setOriginal] = useState(null)
  const [aba, setAba] = useState('editar')
  const [abaDoc, setAbaDoc] = useState('escrever')
  const [convidadas, setConvidadas] = useState([])
  const [erro, setErro] = useState(null)
  const [salvando, setSalvando] = useState(false)
  const [preparando, setPreparando] = useState(false)
  const arquivo = useRef(null)

  useEffect(() => {
    document.title = `${editando ? 'Editar projeto' : 'Novo projeto'} · BLOOM`
    if (!editando) return undefined
    let ativo = true
    lerProjetoParaEditar(id)
      .then((r) => {
        if (!ativo) return
        const p = r.projeto
        const carregado = {
          nome: p.nome,
          descricao: p.descricao,
          objetivo: p.objetivo,
          categoria: p.categoria,
          tecnologias: p.tecnologias,
          repositorio: p.links.repositorio,
          demo: p.links.demo,
          links: { site: p.links.site, documentacao: p.links.documentacao, outros: p.links.outros },
          documentacao: p.documentacao,
          inicio: p.inicio,
          fim: p.fim,
          imagem: p.imagem,
        }
        setDados(carregado)
        setOriginal({ imagem: p.imagem, relacao: p.relacao })
      })
      .catch((e) => ativo && setErro({ mensagem: e.message }))
    return () => {
      ativo = false
    }
  }, [editando, id])

  const mudar = (campo, valor) => setDados((d) => ({ ...d, [campo]: valor }))
  const mudarLink = (campo, valor) => setDados((d) => ({ ...d, links: { ...d.links, [campo]: valor } }))

  async function escolherCapa(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    setPreparando(true)
    setErro(null)
    try {
      mudar('imagem', await prepararCapa(f))
    } catch (falha) {
      setErro({ mensagem: falha.message, campo: 'imagem' })
    } finally {
      setPreparando(false)
    }
  }

  async function salvar(e) {
    e?.preventDefault()
    if (!dados.nome.trim()) {
      setAba('editar')
      return setErro({ mensagem: 'Informe o nome do projeto.', campo: 'nome' })
    }
    setSalvando(true)
    setErro(null)
    try {
      const corpo = {
        ...dados,
        links: { ...dados.links, outros: dados.links.outros.filter((o) => o.url.trim()) },
        // Capa: só envia quando mudou (assim a edição não reenvia a imagem toda vez).
        imagem: editando && dados.imagem === original?.imagem ? undefined : dados.imagem || null,
        ...(editando ? {} : { convidar: convidadas.map((c) => c.id) }),
      }
      const r = editando ? await editarProjeto(id, corpo) : await criarProjeto(corpo)
      sincronizarAreaCandidata(usuario).catch(() => {})
      navigate(`/candidata/projetos/${r.projeto.id}`, { replace: true })
    } catch (falha) {
      setErro({ mensagem: falha.message, campo: falha.campo })
      setAba('editar')
    } finally {
      setSalvando(false)
    }
  }

  if (erro && !dados) return <Aviso tipo="erro">{erro.mensagem}</Aviso>
  if (!dados) return <Esqueleto className="h-[600px] rounded-3xl" />
  const erroDe = (campo) => (erro?.campo === campo ? erro.mensagem : undefined)

  return (
    <form onSubmit={salvar} className="mx-auto flex max-w-[1040px] flex-col gap-5" noValidate>
      <BotaoVoltar para={editando ? `/candidata/projetos/${id}` : '/candidata/projetos?aba=portfolio'} rotulo={editando ? 'Projeto' : 'Meu portfólio'} />

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="sobretitulo">{editando ? 'Atualizar projeto' : 'Novo projeto'}</p>
          <h1 className="mt-1 font-display text-4xl text-vinho-escuro">{editando ? dados.nome || 'Editar projeto' : 'Crie um novo projeto'}</h1>
          <p className="mt-1 text-tinta-2">Um projeto no portfólio funciona como um repositório: capa, documentação, tecnologias e quem participou.</p>
        </div>
        <div role="tablist" aria-label="Modo" className="flex rounded-full border border-rosa/15 bg-white/70 p-1">
          {[
            { id: 'editar', rotulo: 'Editar', icone: 'editar' },
            { id: 'previa', rotulo: 'Pré-visualizar', icone: 'olho' },
          ].map((a) => (
            <button key={a.id} type="button" role="tab" aria-selected={aba === a.id} onClick={() => setAba(a.id)} className={cn('inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors', aba === a.id ? 'bg-vinho text-white' : 'text-tinta-2 hover:text-vinho-escuro')}>
              <Icone nome={a.icone} tamanho={14} /> {a.rotulo}
            </button>
          ))}
        </div>
      </header>

      {erro && <Aviso tipo="erro">{erro.mensagem}</Aviso>}

      {aba === 'previa' ? (
        <Previa dados={dados} autora={{ id: usuario?.id, nome: usuario?.nome ?? 'Você' }} convidadas={convidadas} />
      ) : (
        <div className="flex flex-col gap-5">
          <Secao numero={1} titulo="Informações do projeto" descricao="O essencial para quem encontrar o projeto.">
            <Campo rotulo="Nome do projeto" obrigatorio erro={erroDe('nome')}>
              {(p) => <Entrada {...p} value={dados.nome} onChange={(e) => mudar('nome', e.target.value)} maxLength={100} placeholder="ex.: painel-de-vendas" />}
            </Campo>
            <Campo rotulo="Descrição" opcional erro={erroDe('descricao')} ajuda={`${dados.descricao.length}/1000`}>
              {(p) => <AreaTexto {...p} value={dados.descricao} onChange={(e) => mudar('descricao', e.target.value)} maxLength={1000} rows={3} placeholder="O que o projeto faz, em poucas frases." />}
            </Campo>
            <Campo rotulo="Objetivo" opcional erro={erroDe('objetivo')}>
              {(p) => <AreaTexto {...p} value={dados.objetivo} onChange={(e) => mudar('objetivo', e.target.value)} maxLength={500} rows={2} placeholder="Qual problema ele resolve ou o que você quis aprender?" />}
            </Campo>
            <div>
              <p className="text-sm font-semibold text-tinta-2">Categoria</p>
              <div className="mt-2 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Categoria">
                {CATEGORIAS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    role="radio"
                    aria-checked={dados.categoria === c}
                    onClick={() => mudar('categoria', dados.categoria === c ? '' : c)}
                    className={cn('inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-[13px] font-semibold transition-colors', dados.categoria === c ? 'border-rosa/40 bg-blush text-vinho-escuro' : 'border-rosa/10 bg-white text-tinta-2 hover:border-rosa/30')}
                  >
                    <Icone nome={ICONE_CATEGORIA[c]} tamanho={14} /> {c}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo rotulo="Início" opcional erro={erroDe('inicio')}>
                {(p) => <Entrada {...p} type="month" value={dados.inicio} onChange={(e) => mudar('inicio', e.target.value)} />}
              </Campo>
              <Campo rotulo="Fim" opcional erro={erroDe('fim')} ajuda="Deixe em branco se ainda está em andamento.">
                {(p) => <Entrada {...p} type="month" value={dados.fim} onChange={(e) => mudar('fim', e.target.value)} />}
              </Campo>
            </div>
          </Secao>

          <Secao numero={2} titulo="Imagem de capa" descricao="Aparece no topo do projeto e nos cartões. JPG, PNG ou WebP.">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="aspect-[2/1] w-full overflow-hidden rounded-2xl border border-rosa/10 sm:w-72">
                {dados.imagem ? <img src={dados.imagem} alt="Capa escolhida" className="h-full w-full object-cover" /> : <CapaProjeto projeto={{ nome: dados.nome || 'Projeto', tecnologias: dados.tecnologias, capa: null }} />}
              </div>
              <div className="flex flex-wrap gap-2">
                <input ref={arquivo} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} onChange={escolherCapa} />
                <Botao variante="secundario" onClick={() => arquivo.current?.click()} disabled={preparando}>
                  <Icone nome="imagem" tamanho={16} /> {preparando ? 'Preparando…' : dados.imagem ? 'Trocar capa' : 'Escolher capa'}
                </Botao>
                {dados.imagem && (
                  <Botao variante="fantasma" className="text-erro" onClick={() => mudar('imagem', '')}>
                    Remover
                  </Botao>
                )}
              </div>
            </div>
            {erroDe('imagem') && <p className="text-sm text-erro">{erroDe('imagem')}</p>}
          </Secao>

          <Secao numero={3} titulo="Tecnologias" descricao="Viram etiquetas coloridas e ajudam as pessoas a encontrar o projeto.">
            <Tecnologias itens={dados.tecnologias} aoMudar={(v) => mudar('tecnologias', v)} />
          </Secao>

          <Secao numero={4} titulo="Links" descricao="Repositório, demonstração, site, documentação e outros.">
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo rotulo="Repositório (GitHub)" opcional erro={erroDe('repositorio')}>
                {(p) => <Entrada {...p} value={dados.repositorio} onChange={(e) => mudar('repositorio', e.target.value)} placeholder="https://github.com/voce/projeto" />}
              </Campo>
              <Campo rotulo="Demonstração" opcional erro={erroDe('demo')}>
                {(p) => <Entrada {...p} value={dados.demo} onChange={(e) => mudar('demo', e.target.value)} placeholder="https://…" />}
              </Campo>
              <Campo rotulo="Site" opcional erro={erroDe('site')}>
                {(p) => <Entrada {...p} value={dados.links.site} onChange={(e) => mudarLink('site', e.target.value)} placeholder="https://…" />}
              </Campo>
              <Campo rotulo="Documentação externa" opcional erro={erroDe('linkDocumentacao')}>
                {(p) => <Entrada {...p} value={dados.links.documentacao} onChange={(e) => mudarLink('documentacao', e.target.value)} placeholder="https://…" />}
              </Campo>
            </div>
            <div>
              <p className="text-sm font-semibold text-tinta-2">Outros links</p>
              <ul className="mt-2 flex flex-col gap-2">
                {dados.links.outros.map((o, i) => (
                  <li key={i} className="flex flex-col gap-2 sm:flex-row">
                    <Entrada aria-label="Nome do link" value={o.rotulo} onChange={(e) => mudarLink('outros', dados.links.outros.map((x, j) => (j === i ? { ...x, rotulo: e.target.value } : x)))} placeholder="Nome (ex.: Figma)" className="sm:w-48" maxLength={40} />
                    <Entrada aria-label="Endereço do link" aria-invalid={erro?.campo === `outros-${i}` || undefined} value={o.url} onChange={(e) => mudarLink('outros', dados.links.outros.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))} placeholder="https://…" className="flex-1" />
                    <Botao variante="fantasma" tamanho="icone" aria-label="Remover link" onClick={() => mudarLink('outros', dados.links.outros.filter((_, j) => j !== i))}>
                      <Icone nome="lixeira" tamanho={16} />
                    </Botao>
                  </li>
                ))}
              </ul>
              {dados.links.outros.length < 5 && (
                <Botao variante="secundario" tamanho="sm" className="mt-2" onClick={() => mudarLink('outros', [...dados.links.outros, { rotulo: '', url: '' }])}>
                  <Icone nome="mais" tamanho={14} /> Adicionar link
                </Botao>
              )}
            </div>
          </Secao>

          <Secao numero={5} titulo="Documentação (README)" descricao="Explique o projeto como num README: títulos com #, listas com -, **negrito** e blocos de código com ```.">
            <div className="overflow-hidden rounded-2xl border border-rosa/15">
              <div className="flex items-center justify-between border-b border-rosa/10 bg-blush/20 px-2">
                <div role="tablist" aria-label="Documentação" className="flex">
                  {[
                    { id: 'escrever', rotulo: 'Escrever' },
                    { id: 'ver', rotulo: 'Visualizar' },
                  ].map((a) => (
                    <button key={a.id} type="button" role="tab" aria-selected={abaDoc === a.id} onClick={() => setAbaDoc(a.id)} className={cn('px-4 py-2.5 text-sm font-semibold', abaDoc === a.id ? 'border-b-2 border-rosa text-tinta' : 'text-suave hover:text-tinta-2')}>
                      {a.rotulo}
                    </button>
                  ))}
                </div>
                {!dados.documentacao && (
                  <button type="button" onClick={() => mudar('documentacao', MODELO_README.replace('Nome do projeto', dados.nome || 'Nome do projeto'))} className="px-3 text-xs font-semibold text-rosa hover:text-vinho">
                    Usar modelo
                  </button>
                )}
              </div>
              {abaDoc === 'escrever' ? (
                <textarea
                  value={dados.documentacao}
                  onChange={(e) => mudar('documentacao', e.target.value)}
                  maxLength={20000}
                  rows={14}
                  aria-label="Documentação do projeto"
                  placeholder="# Meu projeto&#10;&#10;Conte como ele funciona…"
                  className="block w-full resize-y border-0 bg-white p-4 font-mono text-sm leading-relaxed text-tinta focus:ring-0 focus:outline-none"
                />
              ) : (
                <div className="min-h-48 bg-white p-5">{dados.documentacao ? <Markdown texto={dados.documentacao} /> : <p className="text-sm text-suave">Nada para mostrar ainda.</p>}</div>
              )}
            </div>
            <p className="text-right text-xs text-suave">{dados.documentacao.length}/20000</p>
          </Secao>

          <Secao numero={6} titulo="Participantes" descricao={editando ? 'Convites, pedidos e contribuições ficam na aba Participantes do projeto.' : 'Convide outras integrantes para colaborar.'}>
            {editando ? (
              <Link to={`/candidata/projetos/${id}?aba=participantes`} className="inline-flex items-center gap-1 text-sm font-semibold text-rosa hover:text-vinho">
                Gerenciar participantes <Icone nome="seta" tamanho={13} />
              </Link>
            ) : (
              <ConvidarNoCadastro convidadas={convidadas} aoMudar={setConvidadas} />
            )}
          </Secao>
        </div>
      )}

      <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-end gap-2 rounded-full border border-rosa/15 bg-white/90 p-2 shadow-[0_18px_40px_-20px_rgba(94,26,50,0.5)] backdrop-blur">
        {aba === 'editar' && (
          <Botao variante="fantasma" onClick={() => setAba('previa')} className="mr-auto">
            <Icone nome="olho" tamanho={15} /> Pré-visualizar
          </Botao>
        )}
        <Botao as={Link} to={editando ? `/candidata/projetos/${id}` : '/candidata/projetos'} variante="secundario">
          Cancelar
        </Botao>
        <Botao type="submit" disabled={salvando || preparando}>
          {salvando ? 'Salvando…' : editando ? 'Salvar alterações' : 'Publicar projeto'}
        </Botao>
      </div>
    </form>
  )
}

export default FormularioProjeto
