import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import Icone from '../../components/Icone'
import { IconeAvatar } from '../../components/IconePerfil'
import { Borboleta } from '../../components/Logo'
import MarcaEmpresa from '../../components/MarcaEmpresa'
import ListaPessoas from '../../components/comunidade/ListaPessoas'
import ProjetosIntegrantes from '../../components/comunidade/ProjetosIntegrantes'
import { ICONE_TIPO } from '../../components/comunidade/tipos'
import GradePublicacoes from '../../components/social/GradePublicacoes'
import CampoBusca from '../../components/ui/CampoBusca'
import { Aviso } from '../../components/ui/Campo'
import Esqueleto from '../../components/ui/Esqueleto'
import { correspondeBusca, formatarPublicacao } from '../../data/vagas'
import { useVagas } from '../../hooks/useVagasReais'
import { TIPOS } from '../../services/comunidade'
import { listarComunidades } from '../../services/recursos'
import { cn } from '../../lib/cn'

const CATEGORIAS = [
  { id: 'tudo', rotulo: 'Tudo', icone: 'borboleta' },
  { id: 'profissionais', rotulo: 'Pessoas', icone: 'perfil' },
  { id: 'publicacoes', rotulo: 'Publicações', icone: 'mensagem' },
  { id: 'vagas', rotulo: 'Vagas', icone: 'maleta' },
  { id: 'projetos', rotulo: 'Projetos', icone: 'codigo' },
  { id: 'comunidades', rotulo: 'Comunidades', icone: 'grupo' },
]

const MODALIDADES = ['Remoto', 'Híbrido', 'Presencial']
const SUGESTOES = ['React', 'Python', 'Dados', 'UX', 'Estágio', 'Remoto', 'QA', 'Cloud']

function Bloco({ id, icone, titulo, contagem, verTudo, filtros, children }) {
  return (
    <section aria-labelledby={`titulo-${id}`} className="flex animate-[entrar_.5s_var(--ease-bloom)_both] flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-2xl bg-[linear-gradient(135deg,#fbf1f4,#f2c9d5)] text-vinho shadow-[0_8px_18px_-12px_rgba(94,26,50,0.6)]" aria-hidden="true">
            <Icone nome={icone} tamanho={19} />
          </span>
          <div>
            <h2 id={`titulo-${id}`} className="font-display text-2xl leading-none text-vinho-escuro">
              {titulo}
            </h2>
            {contagem !== undefined && (
              <p className="mt-1 text-xs text-suave" aria-live="polite">
                {contagem} {contagem === 1 ? 'resultado' : 'resultados'}
              </p>
            )}
          </div>
        </div>
        {verTudo}
      </div>
      {filtros}
      {children}
    </section>
  )
}

function Chips({ opcoes, valor, aoMudar, rotulo }) {
  return (
    <div role="group" aria-label={rotulo} className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
      {opcoes.map((o) => (
        <button
          key={o.id || 'todos'}
          type="button"
          aria-pressed={valor === o.id}
          onClick={() => aoMudar(valor === o.id ? '' : o.id)}
          className={cn(
            'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-[background-color,color,border-color] duration-300',
            valor === o.id ? 'border-rosa/40 bg-blush text-vinho-escuro' : 'border-rosa/10 bg-white/70 text-tinta-2 hover:border-rosa/30 hover:text-vinho-escuro'
          )}
        >
          {o.icone && <Icone nome={o.icone} tamanho={13} />} {o.rotulo}
        </button>
      ))}
    </div>
  )
}

function CartaoVaga({ vaga }) {
  return (
    <Link
      to={`/vagas/${vaga.id}`}
      className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-rosa/10 bg-white p-5 shadow-[0_14px_32px_-26px_rgba(94,26,50,0.5)] transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-rosa/30 hover:shadow-[0_24px_44px_-28px_rgba(94,26,50,0.6)]"
    >
      <Borboleta tamanho={90} className="pointer-events-none absolute -right-5 -bottom-6 rotate-[-14deg] text-rosa/[0.06] transition-transform duration-700 group-hover:rotate-0" />
      <div className="flex items-center gap-3">
        <MarcaEmpresa empresa={vaga.dadosEmpresa} tamanho="sm" className="rounded-xl" />
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-tinta-2">{vaga.dadosEmpresa.nome}</span>
          <span className="block text-xs text-suave">{formatarPublicacao(vaga.publicadaHaDias)}</span>
        </span>
      </div>
      <h3 className="mt-3 line-clamp-2 font-display text-lg leading-snug text-vinho-escuro group-hover:text-vinho">{vaga.titulo}</h3>
      <p className="mt-1 line-clamp-2 text-sm text-tinta-2">{vaga.resumo}</p>
      <ul className="mt-auto flex flex-wrap gap-1.5 pt-4 text-[11px] font-semibold text-tinta-2">
        {[vaga.modalidade, vaga.local, vaga.contrato]
          .filter((v) => v && !/não informad/i.test(v))
          .map((v) => (
            <li key={v} className="rounded-full bg-blush/70 px-2.5 py-1">
              {v}
            </li>
          ))}
      </ul>
    </Link>
  )
}

function Comunidades({ busca, limite, aoContar }) {
  const [lista, setLista] = useState(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true
    listarComunidades()
      .then((r) => ativo && setLista(r.comunidades ?? []))
      .catch((e) => {
        if (!ativo) return
        setErro(e.message)
        setLista([])
      })
    return () => {
      ativo = false
    }
  }, [])

  const alvo = busca.trim().toLowerCase()
  const achadas = (lista ?? []).filter((c) => !alvo || `${c.nome} ${c.tema} ${c.descricao}`.toLowerCase().includes(alvo))
  useEffect(() => {
    if (lista) aoContar?.(achadas.length)
  }, [lista, achadas.length, aoContar])

  if (lista === null) return <Esqueleto className="h-28 rounded-3xl" />
  if (erro) return <Aviso tipo="erro">{erro}</Aviso>
  if (!achadas.length) {
    return (
      <p className="rounded-2xl border border-dashed border-rosa/25 bg-white/60 px-5 py-6 text-sm text-suave">
        {alvo ? `Nenhuma comunidade sobre “${busca}”.` : 'Ainda não há comunidades.'}{' '}
        <Link to="/candidata/comunidades" className="font-semibold text-rosa hover:underline">
          Criar uma comunidade
        </Link>
      </p>
    )
  }
  return (
    <ul className="animar-lista grid gap-3 sm:grid-cols-2">
      {(limite ? achadas.slice(0, limite) : achadas).map((c) => (
        <li key={c.id}>
          <Link
            to={`/comunidades/${c.id}`}
            className="group flex h-full items-center gap-4 rounded-3xl border border-rosa/10 bg-white p-4 shadow-[0_14px_32px_-26px_rgba(94,26,50,0.5)] transition-[transform,border-color] duration-300 hover:-translate-y-0.5 hover:border-rosa/30"
          >
            {c.icone ? (
              <IconeAvatar valor={c.icone} forma="quadrado" className="size-14 rounded-2xl" />
            ) : (
              <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[linear-gradient(135deg,#fbf1f4,#f2c9d5)] text-vinho" aria-hidden="true">
                <Icone nome="grupo" tamanho={22} />
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold text-tinta group-hover:text-vinho">{c.nome}</span>
              <span className="mt-0.5 block truncate text-xs text-suave">{c.tema}</span>
              <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-blush/70 px-2 py-0.5 text-[11px] font-semibold text-vinho">
                <Icone nome="grupo" tamanho={11} /> {c.participantes} {c.participantes === 1 ? 'participante' : 'participantes'}
              </span>
            </span>
            <Icone nome="seta" tamanho={16} className="shrink-0 text-rosa opacity-0 transition-[opacity,transform] duration-300 group-hover:translate-x-0.5 group-hover:opacity-100" />
          </Link>
        </li>
      ))}
    </ul>
  )
}

function Explorar() {
  const [parametros, setParametros] = useSearchParams()
  const categoria = CATEGORIAS.some((c) => c.id === parametros.get('categoria')) ? parametros.get('categoria') : 'tudo'
  const busca = parametros.get('q') ?? ''
  const [termo, setTermo] = useState(busca)
  const [buscaAnterior, setBuscaAnterior] = useState(busca)
  if (buscaAnterior !== busca) {
    setBuscaAnterior(busca)
    setTermo(busca)
  }
  const [tipoPub, setTipoPub] = useState('')
  const [origemPub, setOrigemPub] = useState('')
  const [modalidade, setModalidade] = useState('')
  const [contagens, setContagens] = useState({})
  const { vagas: todasVagas, carregando: carregandoVagas } = useVagas()

  function definir(chave, valor) {
    const p = new URLSearchParams(parametros)
    if (valor && valor !== 'tudo') p.set(chave, valor)
    else p.delete(chave)
    setParametros(p, { replace: true })
  }

  // A busca acompanha a digitação, com uma pequena espera.
  useEffect(() => {
    if (termo === busca) return undefined
    const t = setTimeout(() => definir('q', termo.trim()), 350)
    return () => clearTimeout(t)
  })

  useEffect(() => {
    document.title = 'Explorar · BLOOM'
  }, [])

  // Funções estáveis: se mudassem a cada renderização, as listas buscariam de novo a cada tecla.
  const [contar] = useState(() => {
    const atualizar = (chave) => (n) => setContagens((c) => (c[chave] === n ? c : { ...c, [chave]: n }))
    return { publicacoes: atualizar('publicacoes'), comunidades: atualizar('comunidades') }
  })
  const vagas = todasVagas.filter((v) => correspondeBusca(v, busca) && (!modalidade || v.modalidade === modalidade))
  const tudo = categoria === 'tudo'
  const verTudo = (id) =>
    tudo && (
      <button type="button" onClick={() => definir('categoria', id)} className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-semibold text-rosa transition-colors hover:bg-blush/70 hover:text-vinho">
        Ver tudo <Icone nome="seta" tamanho={14} />
      </button>
    )

  return (
    <>
      <header className="vidro relative overflow-hidden rounded-[2rem] px-5 py-7 sm:px-8 sm:py-9">
        <Borboleta tamanho={260} className="pointer-events-none absolute -top-10 -right-16 rotate-[-12deg] text-rosa/[0.08] motion-safe:animate-[flutuar_10s_ease-in-out_infinite]" />
        <p className="sobretitulo relative">Descubra a comunidade</p>
        <h1 className="relative mt-2 font-display text-4xl text-vinho-escuro sm:text-5xl">Explorar</h1>
        <p className="relative mt-2 max-w-xl text-tinta-2">Pessoas, publicações, vagas, projetos e comunidades da Bloom, num só lugar.</p>
        <CampoBusca
          grande
          className="relative mt-6 max-w-2xl"
          valor={termo}
          aoMudar={setTermo}
          aoEnviar={(v) => definir('q', v)}
          placeholder="Busque por nome, tecnologia, cargo ou #assunto"
          rotulo="Buscar no Explorar"
          rotuloBotao="Buscar"
        />
        {!busca && (
          <div className="relative mt-3 flex flex-wrap items-center gap-1.5 text-xs">
            <span className="mr-1 font-semibold text-suave">Sugestões:</span>
            {SUGESTOES.map((s) => (
              <button key={s} type="button" onClick={() => definir('q', s)} className="rounded-full border border-rosa/15 bg-white/70 px-2.5 py-1 font-semibold text-tinta-2 transition-colors hover:border-rosa/40 hover:text-vinho">
                {s}
              </button>
            ))}
          </div>
        )}
      </header>

      <nav aria-label="Categorias" className="sticky top-16 z-20 -mx-4 mt-5 bg-[linear-gradient(180deg,rgba(251,243,245,0.9)_55%,rgba(251,243,245,0))] px-4 py-2 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        <div className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]">
          {CATEGORIAS.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={categoria === c.id}
              onClick={() => definir('categoria', c.id)}
              className={cn(
                'inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-[background-color,color,border-color,box-shadow] duration-300',
                categoria === c.id
                  ? 'border-transparent bg-[linear-gradient(120deg,var(--color-rosa),var(--color-vinho))] text-white shadow-[0_10px_22px_-14px_rgba(94,26,50,0.9)]'
                  : 'border-rosa/15 bg-white/80 text-tinta-2 hover:border-rosa/40 hover:text-vinho-escuro'
              )}
            >
              <Icone nome={c.icone} tamanho={16} /> {c.rotulo}
            </button>
          ))}
        </div>
      </nav>

      {busca && (
        <p className="mt-4 text-sm text-tinta-2" aria-live="polite">
          Resultados para <strong className="text-vinho-escuro">“{busca}”</strong>
        </p>
      )}

      <div className="mt-6 flex flex-col gap-12">
        {(tudo || categoria === 'profissionais') && (
          <ListaPessoas busca={busca} comBusca={false} grade limite={tudo ? 6 : undefined} titulo="Pessoas" rodape={verTudo('profissionais')} />
        )}

        {(tudo || categoria === 'publicacoes') && (
          <Bloco
            id="publicacoes"
            icone="mensagem"
            titulo="Publicações"
            contagem={contagens.publicacoes}
            verTudo={verTudo('publicacoes')}
            filtros={
              !tudo && (
                <div className="flex flex-col gap-2">
                  <Chips
                    rotulo="Quem publicou"
                    valor={origemPub}
                    aoMudar={setOrigemPub}
                    opcoes={[
                      { id: 'integrante', rotulo: 'Integrantes', icone: 'grupo' },
                      { id: 'empresa', rotulo: 'Empresas', icone: 'predio' },
                    ]}
                  />
                  <Chips rotulo="Tipo de publicação" valor={tipoPub} aoMudar={setTipoPub} opcoes={TIPOS.map((t) => ({ id: t.id, rotulo: t.rotulo, icone: ICONE_TIPO[t.id] }))} />
                </div>
              )
            }
          >
            <GradePublicacoes busca={busca} tipo={tudo ? '' : tipoPub} origem={tudo ? '' : origemPub} limite={tudo ? 6 : undefined} visao="candidata" aoContar={contar.publicacoes} />
          </Bloco>
        )}

        {(tudo || categoria === 'vagas') && (
          <Bloco
            id="vagas"
            icone="maleta"
            titulo="Vagas"
            contagem={carregandoVagas ? undefined : vagas.length}
            verTudo={verTudo('vagas')}
            filtros={!tudo && <Chips rotulo="Modalidade" valor={modalidade} aoMudar={setModalidade} opcoes={MODALIDADES.map((m) => ({ id: m, rotulo: m, icone: 'globo' }))} />}
          >
            {carregandoVagas ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[0, 1, 2].map((i) => (
                  <Esqueleto key={i} className="h-48 rounded-3xl" />
                ))}
              </div>
            ) : vagas.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-rosa/25 bg-white/60 px-5 py-6 text-sm text-suave">{busca ? `Nenhuma vaga combina com “${busca}”.` : 'Nenhuma vaga aberta no momento.'}</p>
            ) : (
              <ul className="animar-lista grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {(tudo ? vagas.slice(0, 3) : vagas).map((vaga) => (
                  <li key={vaga.id}>
                    <CartaoVaga vaga={vaga} />
                  </li>
                ))}
              </ul>
            )}
            {!tudo && vagas.length > 0 && (
              <Link to={`/candidata/vagas${busca ? `?busca=${encodeURIComponent(busca)}` : ''}`} className="self-start text-sm font-semibold text-rosa hover:text-vinho hover:underline">
                Abrir a busca completa de vagas, com mais filtros
              </Link>
            )}
          </Bloco>
        )}

        {(tudo || categoria === 'projetos') && (
          <Bloco id="projetos" icone="codigo" titulo="Projetos" verTudo={verTudo('projetos')}>
            <ProjetosIntegrantes busca={busca} limite={tudo ? 2 : undefined} />
          </Bloco>
        )}

        {(tudo || categoria === 'comunidades') && (
          <Bloco id="comunidades" icone="grupo" titulo="Comunidades" contagem={contagens.comunidades} verTudo={verTudo('comunidades')}>
            <Comunidades busca={busca} limite={tudo ? 4 : undefined} aoContar={contar.comunidades} />
          </Bloco>
        )}
      </div>
    </>
  )
}

export default Explorar
