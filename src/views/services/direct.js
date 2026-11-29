import { api } from './api.js'
import { obterSessao } from './auth.js'

// Mensagens no estilo Direct. Conversas: "d<id>" (entre candidatas) e "c<id>" (com empresa).

const API_URL = import.meta.env?.VITE_API_URL ?? '/api'
export const EVENTO_TEMPO_REAL = 'bloom:tempo-real'
export const EVENTO_CONEXAO = 'bloom:tempo-real-conexao'

const chamar = (caminho, opcoes = {}) => {
  const token = obterSessao()?.token
  if (!token) return Promise.reject(new Error('Sessão inválida. Faça login novamente.'))
  return api(`/direct${caminho}`, { ...opcoes, token })
}
const r = (ref) => encodeURIComponent(ref)

export const listarConversasDirect = (caixa = 'principal') => chamar(`/conversas${caixa === 'solicitacoes' ? '?caixa=solicitacoes' : ''}`)
export const lerConversaDirect = (ref, { antes, depois } = {}) => chamar(`/conversas/${r(ref)}${antes ? `?antes=${antes}` : depois ? `?depois=${depois}` : ''}`)
export const enviarDirect = (ref, corpo) => chamar(`/conversas/${r(ref)}/mensagens`, { method: 'POST', corpo })
export const apagarDirect = (ref, id) => chamar(`/conversas/${r(ref)}/mensagens/${id}`, { method: 'DELETE' })
export const abrirComCandidata = (usuariaId) => chamar('/conversas', { method: 'POST', corpo: { usuariaId } })
export const responderSolicitacao = (ref, acao) => chamar(`/conversas/${r(ref)}/solicitacao`, { method: 'POST', corpo: { acao } })
export const salvarPreferenciasConversa = (ref, corpo) => chamar(`/conversas/${r(ref)}/preferencias`, { method: 'PUT', corpo })
export const ocultarConversa = (ref) => chamar(`/conversas/${r(ref)}`, { method: 'DELETE' })
export const bloquearDirect = (ref, bloquear) => chamar(`/conversas/${r(ref)}/bloqueio`, { method: bloquear ? 'PUT' : 'DELETE' })
export const avisarDigitando = (ref) => chamar(`/conversas/${r(ref)}/digitando`, { method: 'POST' }).catch(() => {})
export const lerConfiguracaoDirect = () => chamar('/configuracao')
export const salvarConfiguracaoDirect = (corpo) => chamar('/configuracao', { method: 'PUT', corpo })

/* ------------------------------------------------------------------ tempo real */

/**
 * Abre a conexão de eventos com o servidor (uma por aba) e repassa cada evento como
 * window event "bloom:tempo-real". Reconecta sozinha, com espera crescente, se cair.
 * Usa fetch (e não EventSource) para enviar o token no cabeçalho, nunca na URL.
 */
export function iniciarTempoReal() {
  let parar = false
  let controle = null
  let espera = 1000

  async function conectar() {
    const token = obterSessao()?.token
    if (!token || parar) return
    controle = new AbortController()
    try {
      const resposta = await fetch(`${API_URL}/direct/eventos`, { headers: { Authorization: `Bearer ${token}`, Accept: 'text/event-stream' }, signal: controle.signal })
      if (!resposta.ok || !resposta.body) throw new Error('sem conexão')
      window.dispatchEvent(new CustomEvent(EVENTO_CONEXAO, { detail: { conectado: true } }))
      espera = 1000
      const leitor = resposta.body.getReader()
      const decodificador = new TextDecoder()
      let buffer = ''
      for (;;) {
        const { value, done } = await leitor.read()
        if (done) break
        buffer += decodificador.decode(value, { stream: true })
        let fim
        while ((fim = buffer.indexOf('\n\n')) >= 0) {
          const bloco = buffer.slice(0, fim)
          buffer = buffer.slice(fim + 2)
          const tipo = /^event: (.+)$/m.exec(bloco)?.[1]
          const dados = /^data: (.+)$/m.exec(bloco)?.[1]
          if (!tipo) continue
          let detalhe = null
          try {
            detalhe = dados ? JSON.parse(dados) : null
          } catch {
            continue
          }
          window.dispatchEvent(new CustomEvent(EVENTO_TEMPO_REAL, { detail: { tipo, dados: detalhe } }))
        }
      }
    } catch {
      // Conexão caiu ou foi encerrada: tenta de novo abaixo.
    }
    window.dispatchEvent(new CustomEvent(EVENTO_CONEXAO, { detail: { conectado: false } }))
    if (!parar) {
      setTimeout(conectar, espera)
      espera = Math.min(espera * 2, 30000)
    }
  }

  conectar()
  return () => {
    parar = true
    controle?.abort()
  }
}

/** Assina um tipo de evento de tempo real. Retorna a função que cancela a assinatura. */
export function ouvirTempoReal(tipos, fn) {
  const lista = Array.isArray(tipos) ? tipos : [tipos]
  const ouvinte = (e) => lista.includes(e.detail.tipo) && fn(e.detail.dados, e.detail.tipo)
  window.addEventListener(EVENTO_TEMPO_REAL, ouvinte)
  return () => window.removeEventListener(EVENTO_TEMPO_REAL, ouvinte)
}

export function textoPresenca(presenca) {
  if (!presenca?.visivel) return ''
  if (presenca.online) return 'Ativa agora'
  if (!presenca.ultimoAcesso) return ''
  const min = Math.floor((Date.now() - new Date(presenca.ultimoAcesso).getTime()) / 60000)
  if (min < 1) return 'Ativa há instantes'
  if (min < 60) return `Ativa há ${min} min`
  const h = Math.floor(min / 60)
  if (h < 24) return `Ativa há ${h} h`
  const d = Math.floor(h / 24)
  return d === 1 ? 'Ativa ontem' : d < 7 ? `Ativa há ${d} dias` : ''
}
