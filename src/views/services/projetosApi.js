import { api } from './api.js'
import { obterSessao } from './auth.js'

// Portfólio de projetos (candidatas criam e colaboram; empresas visualizam).

const API_URL = import.meta.env?.VITE_API_URL ?? '/api'

const chamar = (caminho, opcoes = {}) => {
  const token = obterSessao()?.token
  if (!token) return Promise.reject(new Error('Sessão inválida. Faça login novamente.'))
  return api(`/projetos${caminho}`, { ...opcoes, token })
}
const consulta = (params) => {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null && v !== false)).toString()
  return q ? `?${q}` : ''
}

export const explorarProjetos = (filtros = {}) => chamar(`/${consulta(filtros)}`)
export const lerProjeto = (id) => chamar(`/${encodeURIComponent(id)}`)
export const lerProjetoParaEditar = (id) => chamar(`/${encodeURIComponent(id)}/edicao`)
export const lerPortfolio = (usuariaId = 'eu') => chamar(`/portfolio/${encodeURIComponent(usuariaId)}`)
export const lerPainelColaboracao = () => chamar('/painel')
export const criarProjeto = (corpo) => chamar('/', { method: 'POST', corpo })
export const editarProjeto = (id, corpo) => chamar(`/${encodeURIComponent(id)}`, { method: 'PUT', corpo })
export const excluirProjeto = (id) => chamar(`/${encodeURIComponent(id)}`, { method: 'DELETE' })
export const querColaborar = (id, mensagem) => chamar(`/${encodeURIComponent(id)}/colaborar`, { method: 'POST', corpo: { mensagem } })
export const sairDoProjeto = (id) => chamar(`/${encodeURIComponent(id)}/colaborar`, { method: 'DELETE' })
export const convidarParaProjeto = (id, usuariaId, mensagem) => chamar(`/${encodeURIComponent(id)}/convites`, { method: 'POST', corpo: { usuariaId, mensagem } })
export const acaoParticipante = (id, usuariaId, corpo) => chamar(`/${encodeURIComponent(id)}/participantes/${encodeURIComponent(usuariaId)}`, { method: 'PUT', corpo })

export const urlCapa = (capa) => (capa ? `${API_URL}${capa}` : null)

/** Rotas conforme quem está vendo. */
export function rotasProjetos(visao) {
  const base = visao === 'empresa' ? '/empresa' : '/candidata'
  return {
    inicio: `${base}/projetos`,
    projeto: (id) => `${base}/projetos/${id}`,
    portfolio: (usuariaId) => (visao === 'empresa' ? `/empresa/portfolio/${usuariaId}` : `/candidata/portfolio/${usuariaId}`),
    pessoa: (usuariaId) => (visao === 'empresa' ? `/empresa/talentos/${usuariaId}` : `/candidata/pessoas/${usuariaId}`),
  }
}

export const ROTULO_ATIVIDADE = {
  criou: 'criou o projeto',
  editou: 'atualizou o projeto',
  entrou: 'passou a colaborar em',
  contribuiu: 'registrou uma contribuição em',
}
