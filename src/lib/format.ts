export function formatCurrency(cents: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(cents / 100);
}

export function formatEventDate(dateIso: string): string {
  const date = new Date(dateIso);
  return date.toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export function getCollectionTier(count: number): { label: string } {
  if (count >= 10) return { label: 'Coleção Gold' };
  if (count >= 5) return { label: 'Coleção Silver' };
  if (count >= 1) return { label: 'Coleção Bronze' };
  return { label: 'Iniciante' };
}

export function parseBRLToCents(value: string): number | null {
  const digits = value.replace(/\D/g, '');
  if (!digits) return null;
  return parseInt(digits, 10);
}

export function formatBRLInput(cents: number | null): string {
  if (cents == null) return '';
  return (cents / 100).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
