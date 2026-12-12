/** Título de uma seção do Perfil, com a frase que diz o que ela mostra. */
export function SectionHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h2 className="text-2xl font-medium leading-[29px]">{title}</h2>
      {subtitle && <p className="text-sm leading-[17px] text-muted">{subtitle}</p>}
    </div>
  );
}
