import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import CartaoPost from '../../components/social/CartaoPost'
import Botao from '../../components/ui/Botao'
import BotaoVoltar from '../../components/ui/BotaoVoltar'
import Esqueleto from '../../components/ui/Esqueleto'
import { Vazio, VazioAcoes, VazioDescricao, VazioTitulo } from '../../components/ui/Vazio'
import { verPublicacaoSocial } from '../../services/social'

// Aceita o id numérico antigo (/candidata/publicacoes/12) e a referência (u12 ou e7).
const paraRef = (valor) => (/^\d+$/.test(String(valor)) ? `u${valor}` : String(valor ?? ''))

/** Uma publicação aberta sozinha, com os comentários visíveis. Serve às áreas da candidata e da empresa. */
function Publicacao({ visao = 'candidata' }) {
  const { id, ref: refParam } = useParams()
  const ref = paraRef(refParam ?? id)
  const navigate = useNavigate()
  const feed = visao === 'empresa' ? '/empresa/feed' : '/candidata/feed'
  const [estado, setEstado] = useState({ tipo: 'carregando', ref })

  useEffect(() => {
    document.title = 'Publicação · BLOOM'
    let ativo = true
    verPublicacaoSocial(ref)
      .then((r) => ativo && setEstado({ tipo: 'pronto', ref, publicacao: r.publicacao }))
      .catch((e) => ativo && setEstado({ tipo: 'erro', ref, erro: e.message }))
    return () => {
      ativo = false
    }
  }, [ref])

  const atual = estado.ref === ref ? estado : { tipo: 'carregando' }

  return (
    <div className="mx-auto flex max-w-[640px] flex-col gap-4">
      <BotaoVoltar para={feed} rotulo="Feed" />
      <h1 className="sr-only">Publicação</h1>
      {atual.tipo === 'carregando' && <Esqueleto className="h-80 rounded-3xl" />}
      {atual.tipo === 'erro' && (
        <Vazio>
          <VazioTitulo>Publicação indisponível</VazioTitulo>
          <VazioDescricao>{atual.erro}</VazioDescricao>
          <VazioAcoes>
            <Botao as={Link} to={feed} variante="secundario">
              Voltar ao feed
            </Botao>
          </VazioAcoes>
        </Vazio>
      )}
      {atual.tipo === 'pronto' && <CartaoPost publicacao={atual.publicacao} comentariosAbertos aoExcluir={() => navigate(feed, { replace: true })} />}
    </div>
  )
}

export default Publicacao
