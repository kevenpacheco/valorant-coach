import type { PrincipleCategory } from './types.ts';

/** As categorias, na ordem em que aparecem na tabela, com o prefixo dos ids de Princípio de cada uma. */
export const CATEGORIES: { category: PrincipleCategory; prefix: string }[] = [
  { category: 'aim', prefix: 'MIRA' },
  { category: 'movement', prefix: 'MOV' },
  { category: 'positioning', prefix: 'POS' },
  { category: 'decision', prefix: 'DEC' },
  { category: 'utility', prefix: 'UTIL' },
  { category: 'economy', prefix: 'ECO' },
  { category: 'communication', prefix: 'COM' },
];
