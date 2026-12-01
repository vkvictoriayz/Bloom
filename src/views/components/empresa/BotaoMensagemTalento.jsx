import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import Icone from '../Icone'
import Botao from '../ui/Botao'
import { abrirComCandidata } from '../../services/direct'
import { cn } from '../../lib/cn'

/** Abre (ou retoma) a conversa da empresa com uma candidata e leva direto para ela. */
function BotaoMensagemTalento({ id, nome, variante = 'primario', tamanho = 'sm', className, compacto = false }) {
  const navigate = useNavigate()
  const [abrindo, setAbrindo] = useState(false)
  const [erro, setErro] = useState('')

  async function abrir() {
    setAbrindo(true)
    setErro('')
    try {
      const r = await abrirComCandidata(id)
      navigate(`/empresa/mensagens/${r.conversa.ref}`)
    } catch (e) {
      setErro(e.message)
      setAbrindo(false)
    }
  }

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <Botao type="button" variante={variante} tamanho={tamanho} onClick={abrir} disabled={abrindo} aria-label={`Enviar mensagem para ${nome}`} className="w-full">
        <Icone nome="mensagem" tamanho={15} /> {abrindo ? 'Abrindo…' : compacto ? 'Mensagem' : 'Enviar mensagem'}
      </Botao>
      {erro && (
        <p role="alert" className="text-xs text-erro">
          {erro}
        </p>
      )}
    </div>
  )
}

export default BotaoMensagemTalento
