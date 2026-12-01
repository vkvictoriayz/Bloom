import { useEffect, useState } from 'react'
import { obterSessao } from '../services/auth'

export function useSessao() {
  const [sessao, setSessao] = useState(obterSessao)

  useEffect(() => {
    // Só troca o estado quando a sessão mudou de verdade. Sem isso, qualquer gravação no
    // localStorage (inclusive de outra aba) criava um objeto novo e disparava efeitos em cadeia.
    const atualizar = () => {
      const nova = obterSessao()
      setSessao((atual) => (JSON.stringify(atual) === JSON.stringify(nova) ? atual : nova))
    }
    window.addEventListener('storage', atualizar)
    window.addEventListener('bloom-sessao-atualizada', atualizar)
    return () => {
      window.removeEventListener('storage', atualizar)
      window.removeEventListener('bloom-sessao-atualizada', atualizar)
    }
  }, [])

  return sessao
}

export function primeiroNome(nome = '') {
  return nome.trim().split(/\s+/)[0] ?? ''
}

export function iniciais(nome = '') {
  return nome
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte.charAt(0).toUpperCase())
    .join('')
}
