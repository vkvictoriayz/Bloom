import CartaoPost from '../social/CartaoPost'

// Publicação de empresa (ou de integrante vista pela empresa): usa o mesmo cartão do feed.
function PublicacaoEmpresa({ publicacao, aoMudar, aoExcluir }) {
  return <CartaoPost publicacao={publicacao} aoExcluir={aoExcluir} aoAtualizar={aoMudar} />
}

export default PublicacaoEmpresa
