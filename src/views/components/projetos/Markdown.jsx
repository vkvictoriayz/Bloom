import { Fragment } from 'react'

import { cn } from '../../lib/cn'

/*
 * Leitor de documentação no estilo dos arquivos README.
 * Transforma um markdown simples em elementos React (nunca em HTML cru, então não há como injetar código).
 * Suporta: # títulos, **negrito**, *itálico*, `código`, blocos ```, listas (- e 1.), > citações, --- e [links](https://…).
 */

function linkSeguro(url) {
  try {
    const u = new URL(url)
    return ['http:', 'https:', 'mailto:'].includes(u.protocol) ? u.href : null
  } catch {
    return null
  }
}

function emLinha(texto, chave = 'l') {
  const partes = []
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*|\[[^\]]+\]\([^)\s]+\))/g
  let ultimo = 0
  let m
  let i = 0
  while ((m = regex.exec(texto))) {
    if (m.index > ultimo) partes.push(texto.slice(ultimo, m.index))
    const t = m[0]
    const k = `${chave}-${i++}`
    if (t.startsWith('**')) partes.push(<strong key={k} className="font-bold text-tinta">{t.slice(2, -2)}</strong>)
    else if (t.startsWith('`')) partes.push(<code key={k} className="rounded-md bg-blush/60 px-1.5 py-0.5 font-mono text-[0.88em] text-vinho-escuro">{t.slice(1, -1)}</code>)
    else if (t.startsWith('[')) {
      const [, rotulo, url] = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(t)
      const seguro = linkSeguro(url)
      partes.push(
        seguro ? (
          <a key={k} href={seguro} target="_blank" rel="noreferrer" className="font-semibold text-rosa underline-offset-2 hover:text-vinho hover:underline">
            {rotulo}
          </a>
        ) : (
          rotulo
        )
      )
    } else partes.push(<em key={k}>{t.slice(1, -1)}</em>)
    ultimo = m.index + t.length
  }
  if (ultimo < texto.length) partes.push(texto.slice(ultimo))
  return partes
}

function blocos(texto) {
  const linhas = texto.replace(/\r\n/g, '\n').split('\n')
  const saida = []
  let i = 0
  while (i < linhas.length) {
    const linha = linhas[i]
    if (!linha.trim()) {
      i++
      continue
    }
    if (linha.trim().startsWith('```')) {
      const codigo = []
      i++
      while (i < linhas.length && !linhas[i].trim().startsWith('```')) codigo.push(linhas[i++])
      i++
      saida.push({ tipo: 'codigo', texto: codigo.join('\n') })
      continue
    }
    const titulo = /^(#{1,3})\s+(.*)$/.exec(linha)
    if (titulo) {
      saida.push({ tipo: `h${titulo[1].length}`, texto: titulo[2] })
      i++
      continue
    }
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(linha)) {
      saida.push({ tipo: 'linha' })
      i++
      continue
    }
    if (/^\s*>/.test(linha)) {
      const cit = []
      while (i < linhas.length && /^\s*>/.test(linhas[i])) cit.push(linhas[i++].replace(/^\s*>\s?/, ''))
      saida.push({ tipo: 'citacao', texto: cit.join(' ') })
      continue
    }
    if (/^\s*[-*]\s+/.test(linha) || /^\s*\d+[.)]\s+/.test(linha)) {
      const ordenada = /^\s*\d+[.)]\s+/.test(linha)
      const itens = []
      while (i < linhas.length && (ordenada ? /^\s*\d+[.)]\s+/ : /^\s*[-*]\s+/).test(linhas[i])) itens.push(linhas[i++].replace(/^\s*([-*]|\d+[.)])\s+/, ''))
      saida.push({ tipo: ordenada ? 'ol' : 'ul', itens })
      continue
    }
    const par = []
    while (i < linhas.length && linhas[i].trim() && !/^(#{1,3}\s|```|\s*>|\s*[-*]\s+|\s*\d+[.)]\s+)/.test(linhas[i])) par.push(linhas[i++])
    saida.push({ tipo: 'p', texto: par.join('\n') })
  }
  return saida
}

function Markdown({ texto, className }) {
  if (!texto?.trim()) return null
  return (
    <div className={cn('flex flex-col gap-3 text-[15px] leading-relaxed text-tinta-2', className)}>
      {blocos(texto).map((b, i) => {
        const k = `b${i}`
        if (b.tipo === 'h1') return <h2 key={k} className="border-b border-rosa/15 pb-2 font-display text-[1.7rem] leading-tight text-vinho-escuro">{emLinha(b.texto, k)}</h2>
        if (b.tipo === 'h2') return <h3 key={k} className="mt-2 border-b border-rosa/10 pb-1.5 font-display text-xl text-vinho-escuro">{emLinha(b.texto, k)}</h3>
        if (b.tipo === 'h3') return <h4 key={k} className="mt-1 text-base font-bold text-tinta">{emLinha(b.texto, k)}</h4>
        if (b.tipo === 'codigo') return <pre key={k} className="overflow-x-auto rounded-2xl border border-rosa/15 bg-[#2c1a26] p-4 font-mono text-[13px] leading-relaxed text-[#f9e6ed]"><code>{b.texto}</code></pre>
        if (b.tipo === 'linha') return <hr key={k} className="border-rosa/15" />
        if (b.tipo === 'citacao') return <blockquote key={k} className="border-l-4 border-rosa/40 pl-4 text-suave italic">{emLinha(b.texto, k)}</blockquote>
        if (b.tipo === 'ul' || b.tipo === 'ol') {
          const Lista = b.tipo
          return (
            <Lista key={k} className={cn('flex flex-col gap-1 pl-6', b.tipo === 'ul' ? 'list-disc marker:text-rosa' : 'list-decimal marker:font-bold marker:text-rosa')}>
              {b.itens.map((item, j) => (
                <li key={j}>{emLinha(item, `${k}-${j}`)}</li>
              ))}
            </Lista>
          )
        }
        return (
          <p key={k}>
            {b.texto.split('\n').map((l, j, todas) => (
              <Fragment key={j}>
                {emLinha(l, `${k}-${j}`)}
                {j < todas.length - 1 && <br />}
              </Fragment>
            ))}
          </p>
        )
      })}
    </div>
  )
}

export default Markdown
