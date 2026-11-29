import { forwardRef } from 'react'
import { cva } from 'class-variance-authority'
import { cn } from '../../lib/cn'

const botaoVariantes = cva(
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition-[color,background-color,border-color,box-shadow,transform] duration-300 ease-(--ease-bloom) active:scale-[0.97] [&_.icone-seta]:transition-transform [&_.icone-seta]:duration-200 [&_.icone-seta]:ease-(--ease-bloom) hover:[&_.icone-seta]:translate-x-1 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-55 disabled:shadow-none [&_svg]:shrink-0',
  {
    variants: {
      variante: {
        // Mesmo botão rosa da página inicial e das telas de acesso.
        primario:
          'bg-rosa text-white shadow-[0_8px_20px_-10px_rgba(156,74,99,0.8)] hover:-translate-y-px hover:bg-vinho hover:shadow-[0_12px_24px_-12px_rgba(94,26,50,0.8)] active:translate-y-0 active:bg-vinho-escuro',
        secundario: 'border border-rosa/25 bg-white/70 text-vinho-escuro hover:border-rosa/50 hover:bg-blush/60 active:bg-blush',
        fantasma: 'text-tinta-2 hover:bg-blush/70 hover:text-vinho-escuro active:bg-blush',
        claro: 'bg-branco text-vinho-escuro hover:bg-blush',
        contornoClaro: 'border border-white/40 text-white hover:border-white hover:bg-white/10',
        link: 'text-vinho underline-offset-4 hover:underline',
      },
      tamanho: {
        sm: 'h-8 px-3 text-xs',
        md: 'h-10 px-4 text-sm',
        lg: 'h-12 px-6 text-[15px]',
        icone: 'size-10',
      },
    },
    compoundVariants: [{ variante: 'link', className: 'h-auto px-0' }],
    defaultVariants: { variante: 'primario', tamanho: 'md' },
  }
)

const Botao = forwardRef(function Botao(
  { as: Componente = 'button', variante, tamanho, className, type, ...props },
  ref
) {
  return (
    <Componente
      ref={ref}
      type={Componente === 'button' ? type ?? 'button' : type}
      className={cn(botaoVariantes({ variante, tamanho }), className)}
      {...props}
    />
  )
})

export default Botao
