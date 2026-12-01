import { useState } from 'react'

import CampoSenha from '../CampoSenha'
import Botao from '../ui/Botao'
import { Aviso } from '../ui/Campo'
import { useSessao } from '../../hooks/useSessao'
import { atualizarUsuarioSessao } from '../../services/auth'
import { alterarSenha } from '../../services/recursos'
import { problemaSenha } from '../../utils/senha'
import RequisitosSenha from './RequisitosSenha'

function FormularioSenha() {
  // Contas criadas pelo Google/GitHub não têm senha: aqui elas criam a primeira, sem "senha atual".
  const criando = useSessao()?.usuario?.temSenha === false
  const [senhaAtual, setSenhaAtual] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [confirmarSenha, setConfirmarSenha] = useState('')
  const [estado, setEstado] = useState({ tipo: 'ocioso' })

  async function enviar(e) {
    e.preventDefault()
    if ((!criando && !senhaAtual) || !novaSenha) return setEstado({ tipo: 'erro', texto: criando ? 'Crie a nova senha.' : 'Preencha a senha atual e a nova.' })
    const problema = problemaSenha(novaSenha)
    if (problema) return setEstado({ tipo: 'erro', texto: problema })
    if (novaSenha !== confirmarSenha) return setEstado({ tipo: 'erro', texto: 'As senhas novas não são iguais.' })
    setEstado({ tipo: 'enviando' })
    try {
      const r = await alterarSenha({ senhaAtual: criando ? undefined : senhaAtual, novaSenha, confirmarSenha })
      if (r.temSenha) atualizarUsuarioSessao({ temSenha: true })
      setEstado({ tipo: 'sucesso', texto: r.mensagem })
      setSenhaAtual('')
      setNovaSenha('')
      setConfirmarSenha('')
    } catch (erro) {
      setEstado({ tipo: 'erro', texto: erro.message })
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="flex max-w-md flex-col gap-4">
      {criando ? (
        <Aviso tipo="info">Sua conta entra pelo Google/GitHub e ainda não tem senha. Crie uma para também poder entrar com e-mail e senha.</Aviso>
      ) : (
        <CampoSenha rotulo="Senha atual" valor={senhaAtual} aoMudar={setSenhaAtual} autoComplete="current-password" />
      )}
      <CampoSenha rotulo="Nova senha" valor={novaSenha} aoMudar={setNovaSenha} autoComplete="new-password" />
      {novaSenha && <RequisitosSenha senha={novaSenha} />}
      <CampoSenha rotulo="Confirme a nova senha" valor={confirmarSenha} aoMudar={setConfirmarSenha} autoComplete="new-password" />
      {(estado.tipo === 'erro' || estado.tipo === 'sucesso') && <Aviso tipo={estado.tipo}>{estado.texto}</Aviso>}
      <Botao type="submit" variante="secundario" className="self-start" disabled={estado.tipo === 'enviando'}>
        {estado.tipo === 'enviando' ? 'Salvando…' : criando ? 'Criar senha' : 'Alterar senha'}
      </Botao>
    </form>
  )
}

export default FormularioSenha
