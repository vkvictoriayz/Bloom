// Cores das tecnologias, como as cores de linguagem do GitHub.
// As mais comuns usam a cor conhecida; as demais recebem um tom da paleta da Bloom.
const CONHECIDAS = {
  javascript: '#f1e05a',
  typescript: '#3178c6',
  python: '#3572a5',
  java: '#b07219',
  html: '#e34c26',
  css: '#563d7c',
  react: '#61dafb',
  'react native': '#61dafb',
  node: '#3c873a',
  'node.js': '#3c873a',
  nodejs: '#3c873a',
  sql: '#e38c00',
  mysql: '#00758f',
  postgresql: '#336791',
  'c#': '#178600',
  'c++': '#f34b7d',
  c: '#555555',
  php: '#4f5d95',
  kotlin: '#a97bff',
  swift: '#f05138',
  go: '#00add8',
  ruby: '#701516',
  dart: '#00b4ab',
  flutter: '#02569b',
  vue: '#41b883',
  angular: '#dd0031',
  figma: '#a259ff',
  tailwind: '#38bdf8',
  tailwindcss: '#38bdf8',
  docker: '#2496ed',
  git: '#f05032',
  'power bi': '#f2c811',
  excel: '#217346',
}
const PALETA = ['#85243d', '#9c4a63', '#c27a90', '#5e1a32', '#d98ba3', '#b25a74', '#7a3a52']

export function corDaTecnologia(nome = '') {
  const chave = nome.trim().toLowerCase()
  if (CONHECIDAS[chave]) return CONHECIDAS[chave]
  let soma = 0
  for (const letra of chave) soma = (soma * 31 + letra.charCodeAt(0)) >>> 0
  return PALETA[soma % PALETA.length]
}

/** Quantas vezes cada tecnologia aparece nos projetos, da mais usada para a menos usada. */
export function contarTecnologias(projetos) {
  const mapa = new Map()
  for (const p of projetos) for (const t of p.tecnologias ?? []) mapa.set(t, (mapa.get(t) ?? 0) + 1)
  return [...mapa.entries()].map(([nome, total]) => ({ nome, total, cor: corDaTecnologia(nome) })).sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome, 'pt-BR'))
}
