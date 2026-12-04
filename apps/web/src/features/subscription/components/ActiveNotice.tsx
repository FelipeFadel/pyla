interface ActiveNoticeProps {
  title?: string
  message?: string
}

export function ActiveNotice({
  title = 'Já ativo',
  message = 'Sua assinatura já está ativa.',
}: ActiveNoticeProps) {
  return (
    <div role="status" className="rounded bg-sucesso-fundo p-sm text-sucesso">
      <p className="font-semibold">{title}</p>
      <p>{message}</p>
    </div>
  )
}
