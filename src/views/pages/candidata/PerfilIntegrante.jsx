import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'

import Icone from '../../components/Icone'
import BotaoSeguir from '../../components/comunidade/BotaoSeguir'
import ProjetosIntegrantes from '../../components/comunidade/ProjetosIntegrantes'
import Denunciar from '../../components/conta/Denunciar'
import { CabecalhoPerfil, RodapeSecao, SecaoPerfil } from '../../components/perfil/Linkedin'
import CartaoPost from '../../components/social/CartaoPost'
import { PerfisParaConhecer } from '../../components/social/LateralSocial'
import Botao from '../../components/ui/Botao'
import BotaoVoltar from '../../components/ui/BotaoVoltar'
import { Aviso } from '../../components/ui/Campo'
import Esqueleto from '../../components/ui/Esqueleto'
import { Vazio, VazioAcoes, VazioDescricao, VazioTitulo } from '../../components/ui/Vazio'
import { definirSeguindo, lerFeed, lerPerfilIntegrante } from '../../services/comunidade'
import { abrirConversaCandidata } from '../../services/recursos'

function PerfilIntegrante() {
  const { id } = useParams()
  return <ConteudoPerfil key={id} id={id} />
}

function ConteudoPerfil({ id }) {
  const navigate = useNavigate()
  const [dados, setDados] = useState(null)
  const [erro, setErro] = useState('')
  const [publicacoes, setPublicacoes] = useState(null)
  const [todas, setTodas] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [erroAcao, setErroAcao] = useState('')

  useEffect(() => {
    let ativo = true
    lerPerfilIntegrante(id)
      .then((r) => ativo && setDados(r))
      .catch((e) => ativo && setErro(e.message))
    lerFeed({ autora: id })
      .then((r) => ativo && setPublicacoes(r.publicacoes))
      .catch(() => ativo && setPublicacoes([]))
    return () => {
      ativo = false
    }
  }, [id])

  useEffect(() => {
    if (dados?.perfil) document.title = `${dados.perfil.nome} · BLOOM`
  }, [dados])

  if (erro) {
    return (
      <Vazio>
        <VazioTitulo>Perfil não encontrado</VazioTitulo>
        <VazioDescricao>Esta integrante não existe ou deixou o perfil privado.</VazioDescricao>
        <VazioAcoes>
          <Botao as={Link} to="/candidata/explorar?categoria=profissionais">
            Explorar profissionais
          </Botao>
        </VazioAcoes>
      </Vazio>
    )
  }
  if (!dados) return <Esqueleto className="h-96 rounded-3xl" />
  if (dados.souEu) return <Navigate to="/candidata/perfil" replace />

  const { perfil, numeros } = dados
  const primeiroNome = perfil.nome.split(' ')[0]

  async function alternarSeguir() {
    setOcupado(true)
    setErroAcao('')
    try {
      const r = await definirSeguindo(perfil.id, !dados.seguindo)
      setDados((d) => ({ ...d, seguindo: r.seguindo, numeros: { ...d.numeros, seguidoras: r.seguidoras } }))
    } catch (e) {
      setErroAcao(e.message)
    } finally {
      setOcupado(false)
    }
  }

  async function mandarMensagem() {
    setOcupado(true)
    setErroAcao('')
    try {
      const r = await abrirConversaCandidata(perfil.id)
      navigate(`/candidata/mensagens/${r.conversa.ref}`)
    } catch (e) {
      setErroAcao(e.message)
      setOcupado(false)
    }
  }

  const conexoes = (aba) => `/candidata/pessoas/${perfil.id}/conexoes?aba=${aba}`
  const lista = publicacoes ?? []

  return (
    <div className="mx-auto flex max-w-[1080px] flex-col gap-5">
      <BotaoVoltar para="/candidata/explorar?categoria=profissionais" rotulo="Profissionais" />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex min-w-0 flex-col gap-5">
          <CabecalhoPerfil
            capa={perfil.capa}
            foto={perfil.foto}
            nome={perfil.nome}
            premium={perfil.premium}
            titulo={perfil.area}
            tituloVazio="Área não informada"
            selo={dados.segueVoce && <span className="rounded-full bg-blush px-2.5 py-0.5 text-xs font-bold text-vinho">Segue você</span>}
            estatisticas={[
              { rotulo: numeros.seguidoras === 1 ? 'seguidora' : 'seguidoras', valor: numeros.seguidoras, to: conexoes('seguidoras') },
              { rotulo: 'seguindo', valor: numeros.seguindo, to: conexoes('seguindo') },
              { rotulo: numeros.publicacoes === 1 ? 'publicação' : 'publicações', valor: numeros.publicacoes },
            ]}
            acoes={
              <>
                <BotaoSeguir nome={perfil.nome} seguindo={dados.seguindo} aoAlternar={alternarSeguir} ocupado={ocupado} className="min-w-32" />
                <Botao variante="secundario" onClick={mandarMensagem} disabled={ocupado}>
                  <Icone nome="mensagem" tamanho={16} /> Mensagem
                </Botao>
                <Denunciar alvoTipo="perfil" alvoId={perfil.id} rotulo="Denunciar" className="h-10 rounded-full px-3 hover:bg-erro-claro" />
              </>
            }
          >
            {erroAcao && (
              <Aviso tipo="erro" className="mt-4">
                {erroAcao}
              </Aviso>
            )}
          </CabecalhoPerfil>

          <SecaoPerfil id="sobre" titulo="Sobre">
            {perfil.bio ? (
              <p className="leading-relaxed whitespace-pre-line text-tinta-2">{perfil.bio}</p>
            ) : (
              <p className="text-sm text-suave">{primeiroNome} ainda não escreveu uma apresentação.</p>
            )}
            {perfil.interesses.length > 0 && (
              <div className="mt-4 rounded-2xl border border-rosa/10 p-4">
                <p className="flex items-center gap-2 text-sm font-bold text-tinta">
                  <Icone nome="estrela" tamanho={15} className="text-rosa" /> Interesses
                </p>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {perfil.interesses.map((i) => (
                    <li key={i} className="rounded-full bg-blush/70 px-2.5 py-0.5 text-xs font-semibold text-vinho">
                      {i}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </SecaoPerfil>

          <SecaoPerfil
            id="atividade"
            titulo="Atividade"
            subtitulo={`${numeros.seguidoras} ${numeros.seguidoras === 1 ? 'seguidora' : 'seguidoras'}`}
            rodape={lista.length > 3 && <RodapeSecao onClick={() => setTodas((v) => !v)}>{todas ? 'Mostrar menos' : `Mostrar todas as publicações (${lista.length})`}</RodapeSecao>}
          >
            {publicacoes === null ? (
              <Esqueleto className="h-40 rounded-2xl" />
            ) : lista.length === 0 ? (
              <p className="text-sm text-suave">{primeiroNome} ainda não publicou nada.</p>
            ) : (
              <div className="-mx-5 -mb-5 divide-y divide-rosa/10 border-t border-rosa/10 sm:-mx-6">
                {(todas ? lista : lista.slice(0, 3)).map((p) => (
                  <CartaoPost key={p.ref ?? p.id} variante="linha" publicacao={p} />
                ))}
              </div>
            )}
          </SecaoPerfil>

          <SecaoPerfil id="projetos" titulo="Projetos" rodape={<RodapeSecao to={`/candidata/portfolio/${perfil.id}`}>Ver portfólio completo</RodapeSecao>}>
            <ProjetosIntegrantes autora={perfil.id} vazio={`${primeiroNome} ainda não publicou projetos.`} />
          </SecaoPerfil>
        </div>

        <aside aria-label="Sugestões" className="flex flex-col gap-5 lg:sticky lg:top-24">
          <PerfisParaConhecer visao="candidata" excluir={perfil.id} />
        </aside>
      </div>
    </div>
  )
}

export default PerfilIntegrante
