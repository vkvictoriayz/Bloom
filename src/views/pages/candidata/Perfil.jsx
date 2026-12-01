import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import Icone from '../../components/Icone'
import { duracao, enderecoSeguro, LINKS, periodo } from '../../components/candidata/utilPerfil'
import { BotaoIcone, CabecalhoPerfil, cartaoPerfil, ItemTrajetoria, QuadroDestaque, RodapeSecao, SecaoPerfil } from '../../components/perfil/Linkedin'
import { corDaTecnologia } from '../../components/perfil/tecnologias'
import { PerfisParaConhecer } from '../../components/social/LateralSocial'
import PublicacoesDoPerfil from '../../components/social/PublicacoesDoPerfil'
import Botao from '../../components/ui/Botao'
import { Aviso } from '../../components/ui/Campo'
import { useDadosLocais } from '../../hooks/useDadosLocais'
import { useSessao } from '../../hooks/useSessao'
import { lerFeed, lerMeuPerfil } from '../../services/comunidade'
import { completude, EVENTO_PERFIL, lerPerfil } from '../../services/perfil'
import { lerProjetos } from '../../services/projetos'
import { cn } from '../../lib/cn'

const editarEm = (ancora) => `/candidata/perfil/editar#${ancora}`

function SemConteudo({ texto, ancora, rotulo = 'Adicionar' }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-rosa/25 bg-blush/20 px-4 py-4">
      <p className="text-sm text-suave">{texto}</p>
      <Link to={editarEm(ancora)} className="inline-flex items-center gap-1 rounded-full border border-rosa/25 px-3 py-1.5 text-sm font-semibold text-vinho-escuro transition-colors hover:bg-blush">
        <Icone nome="mais" tamanho={14} /> {rotulo}
      </Link>
    </div>
  )
}

// Lateral, como no LinkedIn: força do perfil, links e sugestões.
function ForcaDoPerfil({ percentual, pendentes }) {
  const nivel = percentual >= 100 ? 'Perfil completo' : percentual >= 70 ? 'Quase lá' : percentual >= 40 ? 'Intermediário' : 'Iniciante'
  return (
    <section aria-labelledby="titulo-forca" className={cn(cartaoPerfil, 'p-5')}>
      <p className="sobretitulo">Força do perfil</p>
      <h2 id="titulo-forca" className="mt-1 font-display text-xl text-vinho-escuro">
        {nivel}
      </h2>
      <div className="mt-3 flex gap-1" aria-hidden="true">
        {[20, 40, 60, 80, 100].map((marca) => (
          <span key={marca} className={cn('h-2 flex-1 rounded-full transition-colors duration-500', percentual >= marca ? 'bg-[linear-gradient(90deg,var(--color-rosa),var(--color-vinho))]' : 'bg-blush')} />
        ))}
      </div>
      <p className="mt-2 text-xs text-suave">{percentual}% completo · perfis completos aparecem mais para as empresas.</p>
      {pendentes.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1">
          {pendentes.slice(0, 4).map((p) => (
            <li key={p.id}>
              <Link to={editarEm(p.ancora)} className="group flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm text-tinta-2 transition-colors hover:bg-blush/50 hover:text-vinho">
                <span className="grid size-5 place-items-center rounded-full border border-rosa/30 text-rosa group-hover:bg-rosa group-hover:text-white">
                  <Icone nome="mais" tamanho={11} />
                </span>
                {p.rotulo}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Contato({ perfil, email, links }) {
  return (
    <section aria-labelledby="titulo-contato" className={cn(cartaoPerfil, 'p-5')}>
      <div className="flex items-center justify-between">
        <h2 id="titulo-contato" className="font-display text-lg text-vinho-escuro">
          Contato e links
        </h2>
        <BotaoIcone to={editarEm('dados')} icone="editar" rotulo="Editar links" />
      </div>
      <ul className="mt-2 flex flex-col gap-3 text-sm">
        <li className="flex items-center gap-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-blush text-vinho">
            <Icone nome="email" tamanho={15} />
          </span>
          <span className="min-w-0 truncate text-tinta-2">{email}</span>
        </li>
        {perfil.local && (
          <li className="flex items-center gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-blush text-vinho">
              <Icone nome="local" tamanho={15} />
            </span>
            <span className="text-tinta-2">{perfil.local}</span>
          </li>
        )}
        {links.map((l) => (
          <li key={l.chave}>
            <a href={l.url} target="_blank" rel="noreferrer" className="group flex items-center gap-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-blush text-vinho">
                <Icone nome={l.chave === 'github' ? 'codigo' : l.chave === 'portfolio' ? 'globo' : 'rede'} tamanho={15} />
              </span>
              <span className="min-w-0">
                <span className="block font-semibold text-tinta group-hover:text-vinho">{l.rotulo}</span>
                <span className="block truncate text-xs text-suave">{l.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Perfil() {
  const sessao = useSessao()
  const usuario = sessao?.usuario
  const perfil = useDadosLocais(() => lerPerfil(usuario), [EVENTO_PERFIL])
  const projetos = useDadosLocais(() => lerProjetos(usuario), [EVENTO_PERFIL])
  const { percentual, pendentes } = completude(perfil)

  const [comunidade, setComunidade] = useState(null)
  const [erroComunidade, setErroComunidade] = useState('')
  const [publicacoes, setPublicacoes] = useState(null)
  const [todasExperiencias, setTodasExperiencias] = useState(false)

  useEffect(() => {
    document.title = 'Meu perfil · BLOOM'
    let ativo = true
    lerMeuPerfil()
      .then((r) => ativo && setComunidade(r))
      .catch((e) => ativo && setErroComunidade(e.message))
    lerFeed({ autora: 'eu' })
      .then((r) => ativo && setPublicacoes(r.publicacoes.filter((p) => p.minha)))
      .catch(() => ativo && setPublicacoes([]))
    return () => {
      ativo = false
    }
  }, [])

  const nome = perfil.nome || usuario?.nome
  const email = perfil.email || usuario?.email
  const area = comunidade?.perfil?.area
  const interesses = comunidade?.perfil?.interesses ?? []
  const links = LINKS.map((l) => ({ ...l, url: enderecoSeguro(perfil.links[l.chave]) })).filter((l) => l.url)
  const numeros = comunidade?.numeros
  const conexoes = (aba) => (comunidade ? `/candidata/pessoas/${comunidade.perfil.id}/conexoes?aba=${aba}` : null)
  const experiencias = todasExperiencias ? perfil.experiencias : perfil.experiencias.slice(0, 3)

  return (
    <div className="mx-auto grid max-w-[1080px] grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="flex min-w-0 flex-col gap-5">
        <CabecalhoPerfil
          capa={perfil.capa}
          foto={perfil.foto}
          nome={nome}
          titulo={perfil.cargo}
          tituloVazio="Adicione um título profissional"
          editar="/candidata/perfil/editar"
          editarImagens={editarEm('imagens')}
          linhas={[
            area && (
              <span key="area" className="inline-flex items-center gap-1">
                <Icone nome="maleta" tamanho={14} className="text-rosa" /> {area}
              </span>
            ),
            perfil.local && (
              <span key="local" className="inline-flex items-center gap-1">
                <Icone nome="local" tamanho={14} className="text-rosa" /> {perfil.local}
              </span>
            ),
            <a key="contato" href="#contato" className="font-semibold text-rosa hover:text-vinho hover:underline">
              Informações de contato
            </a>,
          ]}
          estatisticas={
            numeros
              ? [
                  { rotulo: numeros.seguidoras === 1 ? 'seguidora' : 'seguidoras', valor: numeros.seguidoras, to: conexoes('seguidoras') },
                  { rotulo: 'seguindo', valor: numeros.seguindo, to: conexoes('seguindo') },
                  { rotulo: numeros.publicacoes === 1 ? 'publicação' : 'publicações', valor: numeros.publicacoes },
                ]
              : []
          }
          acoes={
            <>
              <Botao as={Link} to="/candidata/perfil/editar">
                <Icone nome="editar" tamanho={15} /> Editar perfil
              </Botao>
              <Botao as={Link} to="/candidata/projetos/criar" variante="secundario">
                <Icone nome="mais" tamanho={15} /> Adicionar projeto
              </Botao>
              <Botao as={Link} to="/candidata/vagas" variante="secundario">
                <Icone nome="maleta" tamanho={15} /> Ver vagas
              </Botao>
            </>
          }
        >
          {perfil.objetivo && (
            <QuadroDestaque
              titulo="Aberta a oportunidades"
              acao={
                <Link to={editarEm('resumo')} className="text-sm font-semibold text-rosa hover:text-vinho hover:underline">
                  Editar objetivo
                </Link>
              }
            >
              {perfil.objetivo}
            </QuadroDestaque>
          )}
          {erroComunidade && (
            <Aviso tipo="erro" className="mt-4">
              Não foi possível carregar os dados da comunidade: {erroComunidade}
            </Aviso>
          )}
        </CabecalhoPerfil>

        <SecaoPerfil id="sobre" titulo="Sobre" acoes={<BotaoIcone to={editarEm('resumo')} icone="editar" rotulo="Editar resumo" />}>
          {perfil.sobre ? (
            <p className="leading-relaxed whitespace-pre-line text-tinta-2">{perfil.sobre}</p>
          ) : (
            <SemConteudo texto="Conte quem você é, o que faz e o que busca." ancora="resumo" />
          )}
          {interesses.length > 0 && (
            <div className="mt-4 rounded-2xl border border-rosa/10 p-4">
              <p className="flex items-center gap-2 text-sm font-bold text-tinta">
                <Icone nome="estrela" tamanho={15} className="text-rosa" /> Interesses
              </p>
              <p className="mt-1 text-sm text-tinta-2">{interesses.join(' · ')}</p>
            </div>
          )}
        </SecaoPerfil>

        <SecaoPerfil
          id="atividade"
          titulo="Atividade"
          subtitulo={numeros ? `${numeros.seguidoras} ${numeros.seguidoras === 1 ? 'seguidora' : 'seguidoras'}` : undefined}
          acoes={
            <Botao as={Link} to="/candidata/feed" variante="secundario" tamanho="sm">
              Criar publicação
            </Botao>
          }
        >
          <PublicacoesDoPerfil embutido publicacoes={publicacoes} aoMudar={setPublicacoes} />
        </SecaoPerfil>

        <SecaoPerfil
          id="experiencia"
          titulo="Experiência"
          acoes={
            <>
              <BotaoIcone to={editarEm('experiencias')} icone="mais" rotulo="Adicionar experiência" />
              <BotaoIcone to={editarEm('experiencias')} icone="editar" rotulo="Editar experiências" />
            </>
          }
          rodape={
            perfil.experiencias.length > 3 && (
              <RodapeSecao onClick={() => setTodasExperiencias((v) => !v)}>
                {todasExperiencias ? 'Mostrar menos' : `Mostrar todas as ${perfil.experiencias.length} experiências`}
              </RodapeSecao>
            )
          }
        >
          {perfil.experiencias.length === 0 ? (
            <SemConteudo texto="Nenhuma experiência adicionada. Estágios e trabalhos voluntários também contam." ancora="experiencias" />
          ) : (
            <ol className="divide-y divide-rosa/10">
              {experiencias.map((e, i) => (
                <ItemTrajetoria key={i} icone="maleta" titulo={e.cargo} subtitulo={e.empresa} detalhe={[periodo(e.inicio, e.fim), duracao(e.inicio, e.fim)].filter(Boolean).join(' · ')}>
                  {e.descricao}
                </ItemTrajetoria>
              ))}
            </ol>
          )}
        </SecaoPerfil>

        <SecaoPerfil
          id="formacao"
          titulo="Formação acadêmica"
          acoes={
            <>
              <BotaoIcone to={editarEm('formacao')} icone="mais" rotulo="Adicionar formação" />
              <BotaoIcone to={editarEm('formacao')} icone="editar" rotulo="Editar formação" />
            </>
          }
        >
          {perfil.formacoes.length === 0 ? (
            <SemConteudo texto="Nenhuma formação adicionada." ancora="formacao" />
          ) : (
            <ol className="divide-y divide-rosa/10">
              {perfil.formacoes.map((f, i) => (
                <ItemTrajetoria
                  key={i}
                  icone="livro"
                  titulo={f.instituicao || f.curso}
                  subtitulo={[f.instituicao && f.curso, f.nivel].filter(Boolean).join(' · ')}
                  detalhe={periodo(f.inicio, f.conclusao, 'cursando')}
                />
              ))}
            </ol>
          )}
        </SecaoPerfil>

        <SecaoPerfil
          id="projetos"
          titulo="Projetos"
          subtitulo={projetos.length ? `${projetos.length} ${projetos.length === 1 ? 'projeto' : 'projetos'} no portfólio` : undefined}
          acoes={<BotaoIcone to="/candidata/projetos/criar" icone="mais" rotulo="Adicionar projeto" />}
          rodape={projetos.length > 0 && <RodapeSecao to="/candidata/projetos?aba=portfolio">Ver meu portfólio completo</RodapeSecao>}
        >
          {projetos.length === 0 ? (
            <SemConteudo texto="Mostre o que você construiu: sites, análises, apps ou trabalhos da faculdade." ancora="projetos" rotulo="Adicionar projeto" />
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {projetos.slice(0, 4).map((p) => (
                <li key={p.id} className="relative flex flex-col rounded-2xl border border-rosa/10 p-4 transition-[border-color,box-shadow] duration-300 hover:border-rosa/30 hover:shadow-[0_14px_28px_-22px_rgba(94,26,50,0.6)]">
                  <p className="flex items-center gap-2 font-bold text-vinho-escuro">
                    <Icone nome="pasta" tamanho={16} className="shrink-0 text-rosa" />
                    {/^\d+$/.test(String(p.id)) ? (
                      <Link to={`/candidata/projetos/${p.id}`} className="truncate after:absolute after:inset-0 hover:text-rosa hover:underline">
                        {p.nome}
                      </Link>
                    ) : (
                      <span className="truncate">{p.nome}</span>
                    )}
                  </p>
                  {p.descricao && <p className="mt-1.5 line-clamp-2 text-sm text-tinta-2">{p.descricao}</p>}
                  {p.tecnologias[0] && (
                    <p className="mt-auto flex items-center gap-1.5 pt-3 text-xs text-suave">
                      <span className="size-2.5 rounded-full" style={{ backgroundColor: corDaTecnologia(p.tecnologias[0]) }} /> {p.tecnologias[0]}
                      {p.tecnologias.length > 1 && <span>+{p.tecnologias.length - 1}</span>}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </SecaoPerfil>

        <SecaoPerfil
          id="competencias"
          titulo="Competências"
          acoes={
            <>
              <BotaoIcone to={editarEm('competencias')} icone="mais" rotulo="Adicionar competência" />
              <BotaoIcone to={editarEm('competencias')} icone="editar" rotulo="Editar competências" />
            </>
          }
        >
          {perfil.tecnicas.length + perfil.comportamentais.length === 0 ? (
            <SemConteudo texto="Nenhuma competência adicionada. Elas ajudam nas recomendações de vagas." ancora="competencias" />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2">
              {[
                ['Técnicas', perfil.tecnicas, 'codigo'],
                ['Comportamentais', perfil.comportamentais, 'grupo'],
              ]
                .filter(([, lista]) => lista.length)
                .map(([rotulo, lista, icone]) => (
                  <div key={rotulo}>
                    <p className="sobretitulo mb-2">{rotulo}</p>
                    <ul className="divide-y divide-rosa/10">
                      {lista.map((t) => (
                        <li key={t} className="flex items-center gap-3 py-2.5">
                          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-blush/70 text-vinho">
                            <Icone nome={icone} tamanho={15} />
                          </span>
                          <span className="font-semibold text-tinta">{t}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
            </div>
          )}
        </SecaoPerfil>

        <SecaoPerfil id="certificados" titulo="Licenças e certificados" acoes={<BotaoIcone to={editarEm('cursos')} icone="mais" rotulo="Adicionar curso ou certificado" />}>
          {perfil.cursos.length === 0 ? (
            <SemConteudo texto="Nenhum curso ou certificado adicionado." ancora="cursos" />
          ) : (
            <ol className="divide-y divide-rosa/10">
              {perfil.cursos.map((c, i) => {
                const url = enderecoSeguro(c.link)
                return (
                  <ItemTrajetoria
                    key={i}
                    icone="trofeu"
                    titulo={c.nome}
                    subtitulo={c.instituicao}
                    detalhe={c.ano && `Emitido em ${c.ano}`}
                    extra={
                      url && (
                        <a
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-flex h-8 items-center gap-1.5 rounded-full border border-rosa/25 px-3 text-xs font-bold text-vinho-escuro transition-colors hover:border-rosa hover:bg-blush/60"
                        >
                          Exibir credencial <Icone nome="externo" tamanho={12} />
                        </a>
                      )
                    }
                  />
                )
              })}
            </ol>
          )}
        </SecaoPerfil>
      </div>

      <aside aria-label="Informações complementares" className="flex flex-col gap-5 lg:sticky lg:top-24">
        <ForcaDoPerfil percentual={percentual} pendentes={pendentes} />
        <div id="contato" className="scroll-mt-24">
          <Contato perfil={perfil} email={email} links={links} />
        </div>
        <PerfisParaConhecer visao="candidata" />
      </aside>
    </div>
  )
}

export default Perfil
