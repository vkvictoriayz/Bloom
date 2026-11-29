import { cn } from '../../lib/cn'

function Esqueleto({ className, ...props }) {
  return <div className={cn('reflexo-carregando relative overflow-hidden rounded-xl bg-[linear-gradient(110deg,#f7edf0,#f4e4e9)]', className)} aria-hidden="true" {...props} />
}

export default Esqueleto
