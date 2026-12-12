/** Id de um Princípio (ex.: POS-02). */
export function PrincipleTag({ id }: { id: string }) {
  return (
    <span className="px-2 py-0.5 text-[11px] font-semibold uppercase leading-[15px] tracking-wider text-muted ring-1 ring-inset ring-muted">
      {id}
    </span>
  );
}
