import { useEffect } from 'react'
import { useOutletContext } from 'react-router-dom'

import FeedSocial from '../../components/social/FeedSocial'
import LateralSocial from '../../components/social/LateralSocial'
import { fotoEmpresa } from '../../services/empresa'

function Feed() {
  const { perfil: dados } = useOutletContext()

  useEffect(() => {
    document.title = 'Feed · BLOOM'
  }, [])

  return (
    <div className="mx-auto grid max-w-[1040px] grid-cols-1 items-start gap-7 lg:grid-cols-[minmax(0,620px)_minmax(0,340px)] lg:justify-center">
      <div className="min-w-0">
        <FeedSocial visao="empresa" autor={{ tipo: 'empresa', nome: dados?.empresa.nome ?? 'Sua empresa', foto: fotoEmpresa(dados) }} />
      </div>
      <aside aria-label="Em alta e perfis para conhecer" className="sticky top-24 hidden max-h-[calc(100vh-7rem)] overflow-y-auto [scrollbar-width:none] lg:block">
        <LateralSocial visao="empresa" />
      </aside>
    </div>
  )
}

export default Feed
