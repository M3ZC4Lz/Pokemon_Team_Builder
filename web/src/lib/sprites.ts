export const FALLBACK_IMAGE = '/pokemon/fallback.png';
export const ITEM_FALLBACK_IMAGE = '/items/fallback.png';

export function pokemonImageUrl(dex: number | null | undefined): string {
  const n = dex && dex > 0 ? dex : 0;
  if (!n) return FALLBACK_IMAGE;
  return `/pokemon/${n}.png`;
}

export function itemImageUrl(id: string | null | undefined): string {
  if (!id) return ITEM_FALLBACK_IMAGE;
  return `/items/${id}.png`;
}
