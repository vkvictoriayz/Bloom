import { useEffect } from 'react'

import FeedSocial from '../../components/social/FeedSocial'
import LateralSocial from '../../components/social/LateralSocial'
import { useDadosLocais } from '../../hooks/useDadosLocais'
import { useSessao } from '../../hooks/useSessao'
import { EVENTO_PERFIL, lerPerfil } from '../../services/perfil'

function Feed() {
  const sessao = useSessao()
  const nome = sessao?.usuario?.nome ?? ''
  const perfil = useDadosLocais(() => lerPerfil(sessao?.usuario), [EVENTO_PERFIL])

  useEffect(() => {
    document.title = 'Feed · BLOOM'
  }, [])

  return (
    <div className="mx-auto grid max-w-[1040px] grid-cols-1 items-start gap-7 lg:grid-cols-[minmax(0,620px)_minmax(0,340px)] lg:justify-center">
      <div className="min-w-0">
        <FeedSocial visao="candidata" autor={{ tipo: 'usuaria', nome, foto: perfil.foto }} />
      </div>
      <aside aria-label="Em alta e perfis para conhecer" className="sticky top-24 hidden max-h-[calc(100vh-7rem)] overflow-y-auto [scrollbar-width:none] lg:block">
        <LateralSocial visao="candidata" />
      </aside>
    </div>
  )
}

export default Feed
