export const SOURCES = {
  site: 'https://mlco2.github.io/impact/', repository: 'https://github.com/mlco2/impact',
  data: 'https://github.com/mlco2/impact/tree/master/data', paper: 'https://arxiv.org/abs/1910.09700',
  codecarbon: 'https://codecarbon.io/',
  greenpeace: 'https://www.greenpeace.fr/compensation-carbone-outil-de-greenwashing-ou-reelle-solution-pour-le-climat/',
  issues: 'https://github.com/mlco2/impact/issues/new', ipcc: 'https://www.ipcc.ch/',
};
export function sourceUrl(value: string): string | null {
  const cleaned = value.trim();
  if (/^https?:\/\//i.test(cleaned)) return cleaned;
  if (/^[\w.-]+\.[a-z]{2,}(\/.*)?$/i.test(cleaned)) return `https://${cleaned}`;
  return null;
}
