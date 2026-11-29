import Avatar from '../comunidade/Avatar'
import Capa from '../candidata/Capa'
import { Aviso } from '../ui/Campo'
import Esqueleto from '../ui/Esqueleto'
import { cn } from '../../lib/cn'

export function Carregando({ quantidade = 3, altura = 'h-24', className }) {
  return (
    <div className={cn('flex flex-col gap-3', className)} aria-busy="true" aria-label="Carregando">
      {Array.from({ length: quantidade }).map((_, i) => (
        <Esqueleto key={i} className={cn('rounded-2xl', altura)} />
      ))}
    </div>
  )
}

export function ErroAoCarregar({ erro, aoTentar }) {
  return (
    <Aviso tipo="erro">
      {erro}{' '}
      {aoTentar && (
        <button type="button" className="font-semibold underline underline-offset-4" onClick={aoTentar}>
          Tentar de novo
        </button>
      )}
    </Aviso>
  )
}

export function CartaoTalento({ talento, acao }) {
  return (
    <article className="cartao group flex h-full flex-col overflow-hidden rounded-3xl px-5 pb-5 transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-rosa/30 hover:shadow-[0_24px_44px_-28px_rgba(94,26,50,0.6)]">
      <Capa imagem={talento.capa} className="-mx-5 h-20 w-[calc(100%+2.5rem)] rounded-none sm:h-20" />
      <div className="-mt-8 flex flex-col gap-2">
        <span className="relative z-10 w-fit rounded-full bg-[conic-gradient(from_200deg,#e3a1b5,var(--color-rosa),var(--color-vinho),#e3a1b5)] p-[2.5px] transition-transform duration-300 group-hover:scale-105">
          <span className="block rounded-full bg-white p-[2px]">
            <Avatar nome={talento.nome} foto={talento.foto} tamanho="lg" />
          </span>
        </span>
        <div className="min-w-0">
          <h3 className="flex items-center gap-1.5 font-bold text-tinta transition-colors group-hover:text-vinho">
            <span className="truncate">{talento.nome}</span>
          </h3>
          <p className="truncate text-sm text-suave">{talento.area || 'Área não informada'}</p>
        </div>
      </div>
      <div className="mt-3 flex-1">
        <p className="line-clamp-3 text-sm leading-relaxed text-tinta-2">{talento.bio || 'Sem apresentação publicada.'}</p>
      </div>
      {talento.interesses?.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Interesses">
          {talento.interesses.slice(0, 5).map((i) => (
            <li key={i} className="rounded-full bg-blush/70 px-2.5 py-0.5 text-xs font-semibold text-vinho">
              {i}
            </li>
          ))}
        </ul>
      )}
      {talento.publicacoes > 0 && (
        <p className="mt-3 inline-flex w-fit items-center gap-1 rounded-full border border-rosa/15 px-2.5 py-0.5 text-[11px] font-semibold text-tinta-2">
          {talento.publicacoes} {talento.publicacoes === 1 ? "publicação" : "publicações"}
        </p>
      )}
      {acao && <div className="mt-4">{acao}</div>}
    </article>
  )
}
