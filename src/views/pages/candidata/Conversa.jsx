import { RedirecionarConversaAntiga } from './Mensagens'

// Rota de uma conversa: aceita o formato novo (d12 / c12) e redireciona os endereços antigos.
export function Conversa({ base = '/candidata/mensagens', tipo = 'empresas' }) {
  return <RedirecionarConversaAntiga base={base} tipo={tipo} />
}

export default Conversa
