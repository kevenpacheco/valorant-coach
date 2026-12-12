import { useSearchParams } from 'next/navigation';

/** Abra a página com ?mock=empty para ver o estado vazio. Sai junto com os dados fictícios. */
export function useMockEmpty() {
  return useSearchParams().get('mock') === 'empty';
}
