/** Título da página com a frase que diz o que ela mostra. */
export function PageTitle({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h1 className="text-3xl font-medium">{title}</h1>
      <p className="text-sm leading-[17px] text-muted">{subtitle}</p>
    </div>
  );
}
