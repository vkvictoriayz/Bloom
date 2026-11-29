import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import Icone from '../Icone'
import Avatar from '../comunidade/Avatar'
import { ICONE_TIPO } from '../comunidade/tipos'
import { Aviso } from '../ui/Campo'
import Esqueleto from '../ui/Esqueleto'
import { urlImagem } from '../../services/api'
import { TIPOS } from '../../services/comunidade'
import { lerFeedSocial, linkDaPublicacao } from '../../services/social'
import { cn } from '../../lib/cn'

const rotuloTipo = (id) => TIPOS.find((t) => t.id === id)?.rotulo ?? id

function Bloco({ p, visao }) {
  const imagem = p.imagens?.[0]
  const empresa = p.autor?.tipo === 'empresa'
  return (
    <Link
      to={linkDaPublicacao(p, visao)}
      className="group relative block aspect-square overflow-hidden rounded-2xl border border-rosa/10 bg-white shadow-[0_10px_24px_-20px_rgba(94,26,50,0.5)]"
      aria-label={`Publicação de ${p.autor?.nome}: ${(p.texto || 'imagem').slice(0, 80)}`}
    >
      {imagem ? (
        <img src={urlImagem(imagem.url)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 ease-(--ease-bloom) group-hover:scale-105" />
      ) : (
        <div className="flex h-full flex-col bg-[radial-gradient(ellipse_90%_70%_at_100%_0%,#f2c9d5,transparent_70%),linear-gradient(150deg,#fdf5f7,#f4e4e9)] p-4">
          <span className="flex flex-wrap gap-1">
            <span className="inline-flex w-fit items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-bold text-vinho">
              <Icone nome={ICONE_TIPO[p.tipo] ?? 'info'} tamanho={11} /> {rotuloTipo(p.tipo)}
            </span>
            {empresa && (
              <span className="inline-flex items-center gap-1 rounded-full bg-vinho-escuro px-2 py-0.5 text-[10px] font-bold text-white uppercase">
                <Icone nome="predio" tamanho={10} /> Empresa
              </span>
            )}
          </span>
          <p className="mt-2 line-clamp-5 font-display text-[15px] leading-snug text-vinho-escuro sm:text-base">“{p.texto.replace(/\*\*/g, '')}”</p>
          <span className="mt-auto flex min-w-0 items-center gap-1.5 text-xs font-semibold text-tinta-2">
            <Avatar nome={p.autor?.nome} foto={p.autor?.foto} tamanho="sm" className={cn('size-6 text-[9px]', empresa && 'rounded-md')} />
            <span className="truncate">{p.autor?.nome}</span>
          </span>
        </div>
      )}
      {p.imagens?.length > 1 && (
        <span className="absolute top-2 right-2 grid size-7 place-items-center rounded-full bg-vinho-escuro/60 text-white backdrop-blur" title={`${p.imagens.length} imagens`}>
          <Icone nome="imagem" tamanho={14} />
        </span>
      )}
      {empresa && imagem && (
        <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-vinho-escuro/80 px-2 py-0.5 text-[10px] font-bold text-white uppercase backdrop-blur">
          <Icone nome="predio" tamanho={10} /> Empresa
        </span>
      )}
      <span className="absolute inset-0 flex items-center justify-center gap-5 bg-vinho-escuro/55 text-sm font-bold text-white opacity-0 backdrop-blur-[1px] transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
        <span className="inline-flex items-center gap-1.5">
          <Icone nome="coracao" preenchido tamanho={19} /> {p.curtidas}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Icone nome="mensagem" preenchido tamanho={19} /> {p.comentarios}
        </span>
      </span>
    </Link>
  )
}

/** Grade de publicações (como o Explorar do Instagram), com busca e filtros reais do feed. */
function GradePublicacoes({ busca = '', tipo = '', origem = '', limite, visao, aoContar }) {
  const [resultado, setResultado] = useState(null)
  const chave = `${busca.trim()}|${tipo}|${origem}`

  useEffect(() => {
    let ativo = true
    const espera = setTimeout(
      () =>
        lerFeedSocial({ busca: busca.trim(), tipo, origem })
          .then((r) => {
            if (!ativo) return
            const lista = r.itens.filter((i) => i.origem !== 'vaga')
            setResultado({ chave, lista })
            aoContar?.(lista.length)
          })
          .catch((e) => ativo && setResultado({ chave, erro: e.message })),
      busca ? 300 : 0
    )
    return () => {
      ativo = false
      clearTimeout(espera)
    }
  }, [busca, tipo, origem, chave, aoContar])

  if (!resultado || resultado.chave !== chave) {
    return (
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
        {Array.from({ length: limite ?? 6 }, (_, i) => (
          <Esqueleto key={i} className="aspect-square rounded-2xl" />
        ))}
      </div>
    )
  }
  if (resultado.erro) return <Aviso tipo="erro">{resultado.erro}</Aviso>
  if (!resultado.lista.length) {
    return (
      <p className="rounded-2xl border border-dashed border-rosa/25 bg-white/60 px-5 py-6 text-sm text-suave">
        {busca.trim() ? `Nenhuma publicação menciona “${busca.trim()}”.` : 'Ainda não há publicações com esse filtro.'}
      </p>
    )
  }

  const lista = limite ? resultado.lista.slice(0, limite) : resultado.lista
  return (
    <ul className="animar-lista grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
      {lista.map((p) => (
        <li key={p.ref}>
          <Bloco p={p} visao={visao} />
        </li>
      ))}
    </ul>
  )
}

export default GradePublicacoes
