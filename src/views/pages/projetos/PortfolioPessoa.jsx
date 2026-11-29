import { useEffect } from 'react'
import { useParams } from 'react-router-dom'

import Portfolio from '../../components/projetos/Portfolio'
import BotaoVoltar from '../../components/ui/BotaoVoltar'

/** Portfólio de outra candidata (visto por candidatas ou empresas). */
function PortfolioPessoa({ visao = 'candidata' }) {
  const { id } = useParams()
  useEffect(() => {
    document.title = 'Portfólio · BLOOM'
  }, [])
  return (
    <div className="flex flex-col gap-5">
      <BotaoVoltar para={visao === 'empresa' ? '/empresa/projetos' : '/candidata/projetos'} rotulo="Projetos" />
      <Portfolio key={id} usuariaId={id} visao={visao} />
    </div>
  )
}

export default PortfolioPessoa
