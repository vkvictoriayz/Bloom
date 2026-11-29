import { useRef, useState } from 'react'

import Icone from '../Icone'
import { urlImagem } from '../../services/api'
import { cn } from '../../lib/cn'

// Proporção como no Instagram: entre 4:5 (retrato) e 1,91:1 (paisagem).
function proporcaoDe(imagem) {
  if (!imagem?.largura || !imagem?.altura) return 4 / 3
  return Math.min(1.91, Math.max(0.8, imagem.largura / imagem.altura))
}

/**
 * Carrossel das imagens de uma publicação: desliza no toque, tem setas no computador,
 * indicadores e contador. `aoDuploClique` permite curtir com dois toques, como no Instagram.
 */
function GaleriaImagens({ imagens = [], descricao, aoDuploClique, className, children }) {
  const trilho = useRef(null)
  const [atual, setAtual] = useState(0)
  if (!imagens.length) return null
  const varias = imagens.length > 1

  function irPara(indice) {
    const el = trilho.current
    if (!el) return
    const alvo = Math.max(0, Math.min(imagens.length - 1, indice))
    el.scrollTo({ left: alvo * el.clientWidth, behavior: 'smooth' })
  }

  function aoRolar() {
    const el = trilho.current
    if (el) setAtual(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)))
  }

  const seta =
    'absolute top-1/2 z-10 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-vinho-escuro shadow-[0_6px_16px_-8px_rgba(31,26,28,0.6)] backdrop-blur transition-[opacity,transform] duration-300 hover:scale-105 disabled:pointer-events-none disabled:opacity-0 sm:opacity-0 sm:group-hover/galeria:opacity-100 sm:group-focus-within/galeria:opacity-100'

  return (
    <div
      className={cn('group/galeria relative overflow-hidden bg-[linear-gradient(135deg,#f9eef1,#f4e4e9)]', className)}
      style={{ aspectRatio: proporcaoDe(imagens[0]) }}
      aria-roledescription={varias ? 'carrossel' : undefined}
      aria-label={varias ? `${imagens.length} imagens` : undefined}
    >
      <div
        ref={trilho}
        onScroll={varias ? aoRolar : undefined}
        onDoubleClick={aoDuploClique}
        className="flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {imagens.map((imagem, i) => (
          <div key={imagem.chave ?? imagem.url ?? i} className="h-full w-full shrink-0 snap-center" aria-hidden={varias && i !== atual ? true : undefined}>
            <img
              src={urlImagem(imagem.url ?? imagem.dataUrl)}
              alt={varias ? `${descricao} (${i + 1} de ${imagens.length})` : descricao}
              loading="lazy"
              decoding="async"
              draggable={false}
              className="h-full w-full object-cover select-none"
            />
          </div>
        ))}
      </div>

      {children}

      {varias && (
        <>
          <button type="button" className={cn(seta, 'left-3')} onClick={() => irPara(atual - 1)} disabled={atual === 0} aria-label="Imagem anterior">
            <Icone nome="seta" tamanho={16} className="rotate-180" />
          </button>
          <button type="button" className={cn(seta, 'right-3')} onClick={() => irPara(atual + 1)} disabled={atual === imagens.length - 1} aria-label="Próxima imagem">
            <Icone nome="seta" tamanho={16} />
          </button>
          <span className="pointer-events-none absolute top-3 right-3 rounded-full bg-vinho-escuro/70 px-2.5 py-1 text-[11px] font-bold text-white tabular-nums backdrop-blur" aria-live="polite">
            {atual + 1}/{imagens.length}
          </span>
          <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
            {imagens.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => irPara(i)}
                aria-label={`Ver imagem ${i + 1}`}
                aria-current={i === atual ? 'true' : undefined}
                className={cn('h-1.5 rounded-full bg-white/70 shadow transition-[width,background-color] duration-300', i === atual ? 'w-5 bg-white' : 'w-1.5 hover:bg-white')}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export default GaleriaImagens
