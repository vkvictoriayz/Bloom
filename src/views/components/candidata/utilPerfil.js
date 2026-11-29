export function mes(valor) {
  if (!valor) return ''
  const [ano, m] = valor.split('-').map(Number)
  if (!ano || !m) return valor
  return new Date(ano, m - 1).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' })
}

export function periodo(inicio, fim, rotuloAtual = 'atual') {
  if (!inicio && !fim) return ''
  return `${mes(inicio) || '—'} – ${fim ? mes(fim) : rotuloAtual}`
}

export function enderecoSeguro(url) {
  if (!url) return null
  const completo = /^https?:\/\//i.test(url) ? url : `https://${url}`
  try {
    const endereco = new URL(completo)
    return ['http:', 'https:'].includes(endereco.protocol) && endereco.hostname.includes('.') ? endereco.href : null
  } catch {
    return null
  }
}

export const LINKS = [
  { chave: 'linkedin', rotulo: 'LinkedIn' },
  { chave: 'github', rotulo: 'GitHub' },
  { chave: 'portfolio', rotulo: 'Portfólio' },
]

/** Duração entre dois meses "AAAA-MM", como no LinkedIn: "1 ano 3 meses". Sem fim, conta até hoje. */
export function duracao(inicio, fim) {
  const ler = (v) => {
    const [a, m] = String(v ?? '').split('-').map(Number)
    return a && m ? a * 12 + (m - 1) : null
  }
  const agora = new Date()
  const de = ler(inicio)
  const ate = fim ? ler(fim) : agora.getFullYear() * 12 + agora.getMonth()
  if (de === null || ate === null || ate < de) return ''
  const total = ate - de + 1
  const anos = Math.floor(total / 12)
  const meses = total % 12
  return [anos && `${anos} ${anos === 1 ? 'ano' : 'anos'}`, meses && `${meses} ${meses === 1 ? 'mês' : 'meses'}`].filter(Boolean).join(' ')
}
