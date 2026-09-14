const PIE_COLORS = [
  '#0D2818',
  '#A88B4A',
  '#173D27',
  '#C5A967',
  '#80672F',
  '#5C584E',
  '#E8DCC4',
  '#121212',
];

const BAR_COLORS = [
  '#0D2818',
  '#A88B4A',
  '#173D27',
  '#C5A967',
  '#80672F',
  '#5C584E',
  '#071A10',
  '#121212',
];

export { PIE_COLORS, BAR_COLORS };

export function computeInsightsData(watches: {
  id: string;
  brand: string;
  value_cents?: number | null;
  created_at: string;
}[]) {
  const uniqueWatches = Array.from(new Map(watches.map((w) => [w.id, w])).values());
  const totalPieces = uniqueWatches.length;
  const estimatedValueCents = uniqueWatches.reduce(
    (acc, w) => acc + (w.value_cents ?? 0),
    0,
  );
  const brandsCount = new Set(uniqueWatches.map((w) => w.brand)).size;
  const currentYear = new Date().getFullYear();
  const piecesAddedThisYear = uniqueWatches.filter((w) => {
    const d = new Date(w.created_at);
    return Number.isFinite(d.getTime()) && d.getFullYear() === currentYear;
  }).length;

  const byBrand = uniqueWatches.reduce<
    Record<string, { count: number; value_cents: number }>
  >((acc, w) => {
    const brand = w.brand?.trim() || 'Outros';
    acc[brand] = acc[brand] ?? { count: 0, value_cents: 0 };
    acc[brand].count += 1;
    acc[brand].value_cents += w.value_cents ?? 0;
    return acc;
  }, {});

  const brandDistribution = Object.entries(byBrand)
    .map(([name, stats]) => ({ name, value: stats.count }))
    .sort((a, b) => b.value - a.value);

  const valueDistribution = Object.entries(byBrand)
    .map(([name, stats]) => ({
      name,
      total_value: stats.value_cents / 100,
    }))
    .sort((a, b) => b.total_value - a.total_value);

  return {
    totalPieces,
    estimatedValueCents,
    brandsCount,
    piecesAddedThisYear,
    currentYear,
    brandDistribution,
    valueDistribution,
  };
}
