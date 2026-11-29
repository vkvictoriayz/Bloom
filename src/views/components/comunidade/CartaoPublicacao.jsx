import CartaoPost from '../social/CartaoPost'

// Mantido para as telas que já usavam este nome (perfil, comunidades, Explorar, publicação).
// O cartão é o mesmo do feed: curtidas, comentários, compartilhamentos e salvos reais.
function CartaoPublicacao({ publicacao, aoExcluir, aoAtualizar, acoesExtras }) {
  return <CartaoPost publicacao={publicacao} aoExcluir={aoExcluir} aoAtualizar={aoAtualizar} acoesExtras={acoesExtras} />
}

export default CartaoPublicacao
