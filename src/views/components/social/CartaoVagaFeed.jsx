import { useState } from 'react'
import { Link } from 'react-router-dom'

import Icone from '../Icone'
import { Borboleta } from '../Logo'
import MarcaEmpresa from '../MarcaEmpresa'
import SeloPremium from '../conta/SeloPremium'
import Botao from '../ui/Botao'
import { formatarPublicacao } from '../../data/vagas'
import { alternarSalva } from '../../services/salvas'
import { converterVaga } from '../../services/vagasApi'
import { cn } from '../../lib/cn'

function Info({ icone, children }) {
  if (!children) return null
  return (
    <li className="inline-flex items-center gap-1.5 rounded-full border border-rosa/15 bg-white/80 px-3 py-1 text-xs font-semibold text-tinta-2">
      <Icone nome={icone} tamanho={13} className="text-rosa" /> {children}
    </li>
  )
}

const informado = (v) => (v && !/^Não informad/.test(v) && v !== 'Local não informado' ? v : null)

/** Vaga publicada no feed: cartão próprio, profissional, com os dados principais e o botão para ver a vaga. */
function CartaoVagaFeed({ item, visao = 'candidata' }) {
  const vaga = converterVaga(item.vaga)
  const empresa = vaga.dadosEmpresa
  const [salva, setSalva] = useState(Boolean(item.salva))
  const [erro, setErro] = useState('')

  const paraVaga = visao === 'empresa' ? (item.minha ? `/empresa/vagas/${item.id}` : `/empresas/${empresa.id}`) : `/vagas/${vaga.id}`
  const paraEmpresa = visao === 'empresa' ? (item.minha ? '/empresa/perfil' : `/empresas/${empresa.id}`) : `/candidata/empresas/${empresa.id}`

  async function alternar() {
    setErro('')
    setSalva((v) => !v)
    try {
      await alternarSalva(vaga.id)
    } catch (e) {
      setSalva((v) => !v)
      setErro(e.message)
    }
  }

  return (
    <article aria-label={`Vaga: ${vaga.titulo} na ${empresa.nome}`} className="group/vaga animar-entrada relative overflow-hidden rounded-3xl border border-rosa/15 bg-white shadow-[0_1px_2px_rgba(94,26,50,0.04),0_18px_40px_-30px_rgba(94,26,50,0.45)] transition-[box-shadow,transform] duration-500 hover:-translate-y-0.5 hover:shadow-[0_26px_50px_-30px_rgba(94,26,50,0.55)]">
      <div className="relative overflow-hidden bg-[radial-gradient(ellipse_80%_120%_at_100%_0%,#f2c9d5,transparent_60%),linear-gradient(120deg,#5e1a32,#85243d_55%,#9c4a63)] px-5 pt-4 pb-12 text-white">
        <Borboleta tamanho={150} className="pointer-events-none absolute -right-6 -bottom-12 rotate-[-14deg] text-white/[0.09] transition-transform duration-700 group-hover/vaga:rotate-[-6deg]" />
        <div className="relative flex items-center gap-2 text-[11px] font-bold tracking-[0.2em] uppercase">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 backdrop-blur">
            <Icone nome="maleta" tamanho={12} /> Vaga aberta
          </span>
          {vaga.publicadaHaDias !== null && <span className="text-white/70 normal-case tracking-normal">{formatarPublicacao(vaga.publicadaHaDias)}</span>}
          {vaga.vagasRestantes !== null && vaga.vagasRestantes <= 5 && (
            <span className="ml-auto rounded-full bg-white px-2 py-0.5 tracking-normal text-vinho normal-case">
              {vaga.vagasRestantes === 0 ? 'Limite atingido' : `${vaga.vagasRestantes} ${vaga.vagasRestantes === 1 ? 'vaga restante' : 'vagas restantes'}`}
            </span>
          )}
        </div>
        <h3 className="relative mt-3 font-display text-2xl leading-tight sm:text-[1.7rem]">{vaga.titulo}</h3>
      </div>

      <div className="relative -mt-7 px-5">
        <Link to={paraEmpresa} className="flex w-fit items-end gap-3 rounded-2xl">
          <span className="rounded-2xl bg-white p-1 shadow-[0_10px_24px_-14px_rgba(94,26,50,0.6)]">
            <MarcaEmpresa empresa={empresa} tamanho="md" className="rounded-xl" />
          </span>
          <span className="mb-1 flex min-w-0 items-center gap-1.5">
            <span className="truncate font-bold text-tinta transition-colors hover:text-vinho">{empresa.nome}</span>
            {empresa.premium && <SeloPremium compacto className="size-4" />}
          </span>
        </Link>
      </div>

      <div className="px-5 pt-4 pb-5">
        <ul className="flex flex-wrap gap-1.5" aria-label="Detalhes da vaga">
          <Info icone="pasta">{informado(vaga.area)}</Info>
          <Info icone="local">{informado(vaga.local)}</Info>
          <Info icone="globo">{informado(vaga.modalidade)}</Info>
          <Info icone="documento">{informado(vaga.contrato)}</Info>
          <Info icone="grafico">{vaga.nivel}</Info>
        </ul>
        {vaga.resumo && <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-tinta-2">{vaga.resumo}</p>}
        {vaga.salario && (
          <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-sucesso">
            <Icone nome="salario" tamanho={16} /> {vaga.salario}
          </p>
        )}

        <div className="mt-4 flex items-center gap-2 border-t border-rosa/10 pt-4">
          <Botao as={Link} to={paraVaga} className="flex-1 sm:flex-none">
            {visao === 'empresa' && !item.minha ? 'Ver vagas da empresa' : 'Ver vaga'} <Icone nome="seta" tamanho={16} className="icone-seta" />
          </Botao>
          {visao === 'candidata' && (
            <button
              type="button"
              onClick={alternar}
              aria-pressed={salva}
              aria-label={salva ? 'Remover das vagas salvas' : 'Salvar vaga'}
              title={salva ? 'Remover das vagas salvas' : 'Salvar vaga'}
              className={cn(
                'grid size-10 place-items-center rounded-full border transition-[background-color,color,border-color] duration-300',
                salva ? 'border-rosa/40 bg-blush text-vinho' : 'border-rosa/15 text-tinta-2 hover:border-rosa/40 hover:bg-blush/60 hover:text-vinho'
              )}
            >
              <Icone nome="coracao" tamanho={19} preenchido={salva} />
            </button>
          )}
          {item.minha && <span className="ml-auto rounded-full bg-blush px-3 py-1 text-xs font-bold text-vinho">Sua vaga</span>}
        </div>
        {erro && <p role="alert" className="mt-2 text-sm text-erro">{erro}</p>}
      </div>
    </article>
  )
}

export default CartaoVagaFeed
