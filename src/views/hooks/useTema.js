import { useSyncExternalStore } from 'react'

// Aparência do site: "claro" (padrão), "escuro" ou "sistema" (segue o aparelho).
// A escolha fica no navegador; o index.html aplica o tema antes do React carregar, sem piscar.
export const CHAVE_TEMA = 'bloom-tema'
const EVENTO = 'bloom:tema'
const consultaEscuro = () => window.matchMedia?.('(prefers-color-scheme: dark)')

function lerPreferencia() {
  try {
    const valor = localStorage.getItem(CHAVE_TEMA)
    return valor === 'escuro' || valor === 'sistema' ? valor : 'claro'
  } catch {
    return 'claro'
  }
}

const resolver = (preferencia) => (preferencia === 'sistema' ? (consultaEscuro()?.matches ? 'escuro' : 'claro') : preferencia)

export function aplicarTema(preferencia = lerPreferencia()) {
  const tema = resolver(preferencia)
  const raiz = document.documentElement
  raiz.dataset.tema = tema
  raiz.style.colorScheme = tema === 'escuro' ? 'dark' : 'light'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', tema === 'escuro' ? '#0f0c0e' : '#85243d')
  return tema
}

export function definirTema(preferencia) {
  try {
    if (preferencia === 'claro') localStorage.removeItem(CHAVE_TEMA)
    else localStorage.setItem(CHAVE_TEMA, preferencia)
  } catch {
    // Sem armazenamento (aba privada): vale só até fechar a página.
  }
  // Transição suave das cores só durante a troca, para não animar o carregamento.
  const raiz = document.documentElement
  raiz.classList.add('trocando-tema')
  aplicarTema(preferencia)
  window.setTimeout(() => raiz.classList.remove('trocando-tema'), 350)
  window.dispatchEvent(new Event(EVENTO))
}

export const alternarTema = () => definirTema(resolver(lerPreferencia()) === 'escuro' ? 'claro' : 'escuro')

function assinar(avisar) {
  const mudouSistema = () => {
    if (lerPreferencia() === 'sistema') aplicarTema('sistema')
    avisar()
  }
  const midia = consultaEscuro()
  midia?.addEventListener?.('change', mudouSistema)
  window.addEventListener(EVENTO, avisar)
  window.addEventListener('storage', mudouSistema)
  return () => {
    midia?.removeEventListener?.('change', mudouSistema)
    window.removeEventListener(EVENTO, avisar)
    window.removeEventListener('storage', mudouSistema)
  }
}

const instantaneo = () => `${lerPreferencia()}|${resolver(lerPreferencia())}`

/** { preferencia: 'claro'|'escuro'|'sistema', tema: 'claro'|'escuro', escuro: boolean } */
export function useTema() {
  const [preferencia, tema] = useSyncExternalStore(assinar, instantaneo, () => 'claro|claro').split('|')
  return { preferencia, tema, escuro: tema === 'escuro' }
}
