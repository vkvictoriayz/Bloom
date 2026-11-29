import { api } from './api.js'
import { obterSessao } from './auth.js'
import { criarPublicacaoEmpresa, editarPublicacaoEmpresa, excluirPublicacaoEmpresa } from './empresa.js'
import { editarPublicacao, excluirPublicacao, publicar } from './comunidade.js'

// Rede social compartilhada por candidatas e empresas.
// Toda publicação tem uma referência: "u<id>" (candidata) ou "e<id>" (empresa).

export const MAX_IMAGENS = 4
export const EVENTO_SALVAS = 'bloom:publicacoes-salvas'

const chamar = (caminho, opcoes = {}) => {
  const token = obterSessao()?.token
  if (!token) return Promise.reject(new Error('Sessão inválida. Faça login novamente.'))
  return api(`/social${caminho}`, { ...opcoes, token })
}

const consulta = (params) => {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString()
  return q ? `?${q}` : ''
}

export const refDa = (p) => p.ref ?? `${p.origem === 'empresa' ? 'e' : 'u'}${String(p.id).replace(/^[ue]/, '')}`
const r = (ref) => encodeURIComponent(ref)

export const lerFeedSocial = ({ pagina = 1, filtro, tipo, origem, busca, autor } = {}) =>
  chamar(`/feed${consulta({ pagina: pagina > 1 ? pagina : '', filtro, tipo, origem, busca, autor })}`)
export const verPublicacaoSocial = (ref) => chamar(`/publicacoes/${r(ref)}`)
export const curtirPublicacao = (ref) => chamar(`/publicacoes/${r(ref)}/curtir`, { method: 'POST' })
export const lerComentariosPublicacao = (ref) => chamar(`/publicacoes/${r(ref)}/comentarios`)
export const comentarPublicacao = (ref, texto) => chamar(`/publicacoes/${r(ref)}/comentarios`, { method: 'POST', corpo: { texto } })
export const excluirComentarioPublicacao = (id) => chamar(`/comentarios/${r(id)}`, { method: 'DELETE' })
export const lerSalvas = () => chamar('/salvas')
export const lerEmAltaSocial = () => chamar('/em-alta')
export const linkDoAssunto = (tag, visao) =>
  visao === 'empresa' ? `/empresa/explorar?visao=publicacoes&q=${encodeURIComponent(`#${tag}`)}` : `/candidata/explorar?categoria=publicacoes&q=${encodeURIComponent(`#${tag}`)}`

export async function definirSalva(ref, salvar) {
  const resposta = await chamar(`/publicacoes/${r(ref)}/salvar`, { method: salvar ? 'PUT' : 'DELETE' })
  window.dispatchEvent(new Event(EVENTO_SALVAS))
  return resposta
}

// Imagens no formato da API: novas vão como dataUrl; as já publicadas, pela chave.
export const imagensParaEnvio = (imagens) =>
  imagens.map((i) => (i.dataUrl ? { dataUrl: i.dataUrl, largura: i.largura, altura: i.altura } : { chave: i.chave }))

/** Cria ou edita uma publicação, de candidata ou de empresa. Retorna a publicação no formato do feed. */
export async function gravarPublicacao({ comoEmpresa, existente, texto, tipo, imagens }) {
  const corpo = { texto, tipo, imagens: imagensParaEnvio(imagens) }
  if (comoEmpresa) {
    const resposta = existente ? await editarPublicacaoEmpresa(existente.id, corpo) : await criarPublicacaoEmpresa(corpo)
    return resposta.publicacao
  }
  const resposta = existente ? await editarPublicacao(existente.id, corpo) : await publicar(corpo)
  return resposta.publicacao
}

export async function apagarPublicacao(publicacao) {
  if (publicacao.origem === 'empresa') return excluirPublicacaoEmpresa(publicacao.id)
  return excluirPublicacao(publicacao.id)
}

export function dataCompleta(data) {
  const d = new Date(data)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

/** Links de perfil conforme quem está vendo (candidata ou empresa). */
export function linkDoAutor(autor, visao) {
  if (!autor?.id) return null
  if (autor.tipo === 'empresa') {
    if (visao === 'empresa') return autor.minha ? '/empresa/perfil' : `/empresas/${autor.id}`
    return `/candidata/empresas/${autor.id}`
  }
  if (visao === 'empresa') return `/empresa/talentos/${autor.id}`
  return autor.minha ? '/candidata/perfil' : `/candidata/pessoas/${autor.id}`
}

export const linkDaPublicacao = (publicacao, visao) =>
  visao === 'empresa' ? `/empresa/publicacoes/${refDa(publicacao)}` : `/candidata/publicacoes/${refDa(publicacao)}`
