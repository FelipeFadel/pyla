interface ResumePromptProps {
  onResume: () => void
  onDiscard: () => void
}

// A pergunta sobre a compra guardada, no lugar do formulário enquanto não é respondida.
export default function ResumePrompt({ onResume, onDiscard }: ResumePromptProps) {
  return (
    <section
      aria-labelledby="resume-title"
      className="flex flex-col gap-sm rounded bg-superficie p-sm shadow-card"
    >
      <h2 id="resume-title" className="text-titulo-card font-bold text-texto">
        Retomar compra em andamento?
      </h2>
      <p className="text-corpo text-texto-suave">
        Há uma compra não confirmada guardada neste navegador. Retome de onde parou ou descarte para
        começar em branco.
      </p>
      <button
        type="button"
        onClick={onResume}
        className="rounded bg-primaria px-sm py-xs font-semibold text-superficie transition-colors hover:bg-primaria-forte"
      >
        Retomar
      </button>
      <button
        type="button"
        onClick={onDiscard}
        className="rounded bg-superficie-media px-sm py-xs font-semibold text-primaria"
      >
        Descartar
      </button>
    </section>
  )
}
