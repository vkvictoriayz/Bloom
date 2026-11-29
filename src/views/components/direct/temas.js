// Temas das conversas (os mesmos nomes aceitos pela API). Cada pessoa escolhe o seu, por conversa.
export const TEMAS = [
  { id: 'bloom', nome: 'Bloom', balao: 'linear-gradient(135deg,#c27a90 0%,#9c4a63 45%,#85243d 100%)', destaque: '#9c4a63', fundo: 'radial-gradient(ellipse 80% 60% at 100% 0%,rgba(244,228,233,0.9),transparent 70%),linear-gradient(180deg,#fffafb,#fdf3f6)' },
  { id: 'vinho', nome: 'Vinho', balao: 'linear-gradient(135deg,#85243d,#5e1a32)', destaque: '#5e1a32', fundo: 'radial-gradient(ellipse 80% 60% at 0% 0%,rgba(133,36,61,0.10),transparent 70%),linear-gradient(180deg,#fffafb,#f9eef1)' },
  { id: 'lavanda', nome: 'Lavanda', balao: 'linear-gradient(135deg,#b39ddb,#8e6bbf 55%,#6d4ba3)', destaque: '#7b59b0', fundo: 'radial-gradient(ellipse 80% 60% at 100% 0%,rgba(209,196,233,0.6),transparent 70%),linear-gradient(180deg,#fdfbff,#f6f1fc)' },
  { id: 'por-do-sol', nome: 'Pôr do sol', balao: 'linear-gradient(135deg,#f6a36b,#e46f7c 50%,#b8456f)', destaque: '#d25a74', fundo: 'radial-gradient(ellipse 80% 60% at 100% 0%,rgba(255,214,190,0.6),transparent 70%),linear-gradient(180deg,#fffaf7,#fff1ec)' },
  { id: 'menta', nome: 'Menta', balao: 'linear-gradient(135deg,#6fc3a8,#3f9d86 55%,#2b6a5c)', destaque: '#2f7f6b', fundo: 'radial-gradient(ellipse 80% 60% at 100% 0%,rgba(190,233,219,0.6),transparent 70%),linear-gradient(180deg,#fbfffd,#eff9f5)' },
  { id: 'noite', nome: 'Noite', balao: 'linear-gradient(135deg,#7d4e8f,#4a2a5e 55%,#2c1a3b)', destaque: '#5a3570', fundo: 'radial-gradient(ellipse 80% 60% at 100% 0%,rgba(122,78,143,0.18),transparent 70%),linear-gradient(180deg,#fbf9fc,#f1ecf4)' },
]

export const temaPorId = (id) => TEMAS.find((t) => t.id === id) ?? TEMAS[0]
