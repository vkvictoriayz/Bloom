import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { Aviso, Entrada } from '../ui/Campo'
import Avatar from './Avatar'
import Capa from '../candidata/Capa'
import BotaoSeguir from './BotaoSeguir'
import { definirSeguindo, lerPerfis } from '../../services/comunidade'

function ListaPessoas({ aoMudarConexao, limite, comBusca = true, rodape, busca: buscaExterna, titulo = 'Pessoas para conhecer', grade = false }) {
  const [buscaInterna, setBusca] = useState('')
  const busca = buscaExterna ?? buscaInterna
  const [pessoas, setPessoas] = useState(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true
    const espera = setTimeout(async () => {
      try {
        const r = await lerPerfis({ busca })
        if (ativo) {
          setPessoas(r.perfis)
          setErro('')
        }
      } catch (e) {
        if (ativo) setErro(e.message)
      }
    }, busca ? 250 : 0)
    return () => {
      ativo = false
      clearTimeout(espera)
    }
  }, [busca])

  async function alternar(pessoa) {
    try {
      const r = await definirSeguindo(pessoa.id, !pessoa.seguindo)
      setPessoas((lista) => lista.map((p) => (p.id === pessoa.id ? { ...p, seguindo: r.seguindo } : p)))
      aoMudarConexao?.(r.seguindo)
    } catch (e) {
      setErro(e.message)
    }
  }

  return (
    <section aria-labelledby="titulo-pessoas" className="vidro rounded-3xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="titulo-pessoas" className="flex items-center gap-3 font-display text-2xl text-vinho-escuro">
          <span aria-hidden="true" className="grid size-10 place-items-center rounded-2xl bg-[linear-gradient(135deg,#fbf1f4,#f2c9d5)] text-vinho shadow-[0_8px_18px_-12px_rgba(94,26,50,0.6)]">
            <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><circle cx="12" cy="8" r="3.5" /><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" /></svg>
          </span>
          {titulo}
        </h2>
        {pessoas?.length > 0 && <span className="text-xs text-suave">{pessoas.length} {pessoas.length === 1 ? 'pessoa' : 'pessoas'}</span>}
      </div>
      {comBusca && (
        <>
          <label htmlFor="busca-pessoas" className="sr-only">
            Buscar integrantes por nome, área ou interesse
          </label>
          <Entrada id="busca-pessoas" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nome, área ou interesse" className="mt-4 h-10" />
        </>
      )}

      {erro && (
        <Aviso tipo="erro" className="mt-4">
          {erro}
        </Aviso>
      )}

      {pessoas === null && !erro ? (
        <p className="mt-4 text-sm text-suave">Carregando…</p>
      ) : pessoas?.length === 0 ? (
        <p className="mt-4 text-sm text-suave">
          {busca ? 'Nenhuma integrante encontrada.' : 'Você é uma das primeiras por aqui. Quando outras mulheres se cadastrarem, elas aparecem nesta lista.'}
        </p>
      ) : grade ? (
        <ul className="animar-lista mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {(limite ? pessoas?.slice(0, limite) : pessoas)?.map((p) => (
            <li key={p.id} className="group flex flex-col items-center overflow-hidden rounded-3xl border border-rosa/10 bg-white px-4 pb-4 text-center shadow-[0_12px_28px_-24px_rgba(94,26,50,0.5)] transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-rosa/30 hover:shadow-[0_22px_40px_-28px_rgba(94,26,50,0.6)]">
              <Capa imagem={p.capa} className="-mx-4 h-16 w-[calc(100%+2rem)] rounded-none sm:h-16" />
              <Link to={`/candidata/pessoas/${p.id}`} className="-mt-8 flex w-full flex-col items-center rounded-lg hover:text-vinho">
                <span className="relative z-10 rounded-full bg-[conic-gradient(from_200deg,#e3a1b5,var(--color-rosa),var(--color-vinho),#e3a1b5)] p-[2.5px] transition-transform duration-300 group-hover:scale-105">
                  <span className="block rounded-full bg-white p-[2px]">
                  <Avatar nome={p.nome} foto={p.foto} tamanho="lg" />
                  </span>
                </span>
                <span className="mt-3 w-full truncate text-sm font-semibold text-tinta">{p.nome}</span>
                <span className="w-full truncate text-xs text-suave">{p.area || 'Área não informada'}</span>
              </Link>
              <BotaoSeguir tamanho="sm" nome={p.nome} seguindo={p.seguindo} aoAlternar={() => alternar(p)} className="mt-3 w-full" />
            </li>
          ))}
        </ul>
      ) : (
        <ul className="mt-2 divide-y divide-linha">
          {(limite ? pessoas?.slice(0, limite) : pessoas)?.map((p) => (
            <li key={p.id} className="flex items-center gap-3 py-3.5">
              <Link to={`/candidata/pessoas/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg hover:text-vinho">
                <Avatar nome={p.nome} foto={p.foto} tamanho="sm" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-tinta">{p.nome}</span>
                  <span className="block truncate text-xs text-suave">{p.area || 'Área não informada'}</span>
                </span>
              </Link>
              <BotaoSeguir tamanho="sm" nome={p.nome} seguindo={p.seguindo} aoAlternar={() => alternar(p)} className="min-w-28" />
            </li>
          ))}
        </ul>
      )}
      {rodape}
    </section>
  )
}

export default ListaPessoas
