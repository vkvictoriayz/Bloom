import { Link } from 'react-router-dom'

import Icone from '../Icone'
import { Borboleta } from '../Logo'
import Capa from '../candidata/Capa'
import Avatar from '../comunidade/Avatar'
import SeloPremium from '../conta/SeloPremium'
import ContadorAnimado from '../movimento/ContadorAnimado'
import { cn } from '../../lib/cn'

// Peças de perfil no formato do LinkedIn, com a identidade da Bloom.

export const cartaoPerfil =
  'relative overflow-hidden rounded-3xl border border-rosa/10 bg-white shadow-[0_1px_2px_rgba(94,26,50,0.04),0_18px_40px_-32px_rgba(94,26,50,0.45)]'

/** Botão redondo de ícone (lápis, +) do canto das seções. */
export function BotaoIcone({ to, icone, rotulo, onClick }) {
  const classe = 'grid size-9 place-items-center rounded-full text-tinta-2 transition-[background-color,color,transform] duration-300 hover:scale-105 hover:bg-blush hover:text-vinho'
  if (to) {
    return (
      <Link to={to} aria-label={rotulo} title={rotulo} className={classe}>
        <Icone nome={icone} tamanho={18} />
      </Link>
    )
  }
  return (
    <button type="button" onClick={onClick} aria-label={rotulo} title={rotulo} className={classe}>
      <Icone nome={icone} tamanho={18} />
    </button>
  )
}

/** Seção do perfil: título, ícones de ação no canto e rodapé "Mostrar tudo". */
export function SecaoPerfil({ id, titulo, subtitulo, acoes, rodape, children, className }) {
  return (
    <section id={id} aria-labelledby={id ? `titulo-${id}` : undefined} className={cn(cartaoPerfil, 'animar-entrada scroll-mt-24', className)}>
      <header className="flex items-start justify-between gap-3 px-5 pt-5 sm:px-6">
        <div className="min-w-0">
          <h2 id={id ? `titulo-${id}` : undefined} className="font-display text-[1.4rem] leading-tight text-vinho-escuro">
            {titulo}
          </h2>
          {subtitulo && <p className="mt-0.5 text-sm text-suave">{subtitulo}</p>}
        </div>
        {acoes && <div className="-mt-1 -mr-2 flex shrink-0 items-center">{acoes}</div>}
      </header>
      <div className="px-5 pt-3 pb-5 sm:px-6">{children}</div>
      {rodape && <div className="border-t border-rosa/10">{rodape}</div>}
    </section>
  )
}

/** Link de rodapé de seção, como o "Mostrar todos" do LinkedIn. */
export function RodapeSecao({ to, onClick, children }) {
  const classe = 'flex w-full items-center justify-center gap-1.5 py-3 text-sm font-semibold text-tinta-2 transition-colors hover:bg-blush/40 hover:text-vinho'
  return to ? (
    <Link to={to} className={classe}>
      {children} <Icone nome="seta" tamanho={14} />
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={classe}>
      {children}
    </button>
  )
}

/** Item de experiência, formação ou certificado: ícone quadrado à esquerda e textos ao lado. */
export function ItemTrajetoria({ icone, titulo, subtitulo, detalhe, extra, children }) {
  return (
    <li className="flex gap-4 py-4 first:pt-1 last:pb-1">
      <span className="grid size-12 shrink-0 place-items-center rounded-xl border border-rosa/10 bg-[linear-gradient(135deg,#fbf1f4,#f2c9d5)] text-vinho shadow-[0_8px_18px_-14px_rgba(94,26,50,0.6)]" aria-hidden="true">
        <Icone nome={icone} tamanho={20} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-bold leading-snug text-tinta">{titulo}</p>
        {subtitulo && <p className="text-sm text-tinta-2">{subtitulo}</p>}
        {detalhe && <p className="text-[13px] text-suave">{detalhe}</p>}
        {children && <div className="mt-2 text-sm leading-relaxed whitespace-pre-line text-tinta-2">{children}</div>}
        {extra}
      </div>
    </li>
  )
}

/**
 * Cabeçalho do perfil: capa, foto sobreposta, nome, título profissional, local, contatos e ações.
 * `estatisticas` é uma lista de { rotulo, valor, to }.
 */
export function CabecalhoPerfil({ capa, foto, nome, titulo, tituloVazio, premium, selo, linhas = [], estatisticas = [], acoes, editar, editarImagens, children }) {
  return (
    <section className={cn(cartaoPerfil, 'animar-entrada')} aria-label={`Perfil de ${nome}`}>
      <div className="relative">
        <Capa imagem={capa} className="h-36 rounded-none sm:h-52" />
        {editarImagens && (
          <Link
            to={editarImagens}
            aria-label="Editar capa e foto"
            className="absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-white/90 text-vinho shadow backdrop-blur transition-transform hover:scale-105"
          >
            <Icone nome="camera" tamanho={17} />
          </Link>
        )}
      </div>
      <div className="relative px-5 pb-5 sm:px-6">
        <div className="flex items-end justify-between gap-3">
          <span className="relative z-10 -mt-16 rounded-full bg-[conic-gradient(from_200deg,#e3a1b5,var(--color-rosa),var(--color-vinho),#e3a1b5)] p-[3px] shadow-[0_18px_40px_-20px_rgba(94,26,50,0.7)] sm:-mt-20">
            <span className="block rounded-full bg-white p-1">
              <Avatar nome={nome} foto={foto} tamanho="xl" className="ring-0" />
            </span>
            {premium && <SeloPremium compacto className="absolute right-2 bottom-2 size-7 ring-4 ring-white" />}
          </span>
          {editar && (
            <Link to={editar} aria-label="Editar perfil" title="Editar perfil" className="grid size-10 place-items-center rounded-full text-tinta-2 transition-colors hover:bg-blush hover:text-vinho">
              <Icone nome="editar" tamanho={19} />
            </Link>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <h1 className="text-[1.75rem] leading-tight font-extrabold tracking-tight text-tinta sm:text-[2rem]">{nome}</h1>
          {selo}
        </div>
        <p className={cn('mt-0.5 text-[17px] leading-snug', titulo ? 'text-tinta' : 'text-suave italic')}>{titulo || tituloVazio}</p>

        {linhas.filter(Boolean).length > 0 && (
          <p className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-suave">
            {linhas.filter(Boolean).map((l, i) => (
              <span key={i} className="inline-flex items-center gap-1.5">
                {i > 0 && <span aria-hidden="true">·</span>}
                {l}
              </span>
            ))}
          </p>
        )}

        {estatisticas.length > 0 && (
          <ul className="mt-4 grid max-w-md grid-cols-3 overflow-hidden rounded-2xl border border-rosa/10 bg-[linear-gradient(180deg,#fffafb,#fbf1f4)]">
            {estatisticas.map((e, i) => {
              const conteudo = (
                <>
                  <span className="block text-xl leading-none font-extrabold tracking-tight text-tinta tabular-nums sm:text-[1.4rem]">
                    <ContadorAnimado valor={e.valor} duracao={0.9} />
                  </span>
                  <span className="mt-1 block text-xs font-semibold text-suave">{e.rotulo}</span>
                </>
              )
              const classe = cn('block px-3 py-3 text-center transition-colors', i > 0 && 'border-l border-rosa/10')
              return (
                <li key={e.rotulo}>
                  {e.to ? (
                    <Link to={e.to} className={cn(classe, 'hover:bg-blush/50')}>
                      {conteudo}
                    </Link>
                  ) : (
                    <span className={classe}>{conteudo}</span>
                  )}
                </li>
              )
            })}
          </ul>
        )}

        {acoes && <div className="mt-4 flex flex-wrap items-center gap-2">{acoes}</div>}
        {children}
      </div>
    </section>
  )
}

/** Quadro de destaque dentro do cabeçalho, como o "Aberta a oportunidades" do LinkedIn. */
export function QuadroDestaque({ titulo, children, acao }) {
  return (
    <div className="relative mt-4 overflow-hidden rounded-2xl border border-rosa/15 bg-[radial-gradient(ellipse_80%_120%_at_100%_0%,#f2c9d5,transparent_70%),linear-gradient(120deg,#fdf6f8,#f6e6eb)] p-4 sm:max-w-md">
      <Borboleta tamanho={80} className="pointer-events-none absolute -right-3 -bottom-4 rotate-[-14deg] text-rosa/[0.12]" />
      <p className="relative text-sm font-bold text-vinho-escuro">{titulo}</p>
      <div className="relative mt-0.5 text-sm leading-relaxed text-tinta-2">{children}</div>
      {acao && <div className="relative mt-2">{acao}</div>}
    </div>
  )
}
