export const formatCurrency = (v: number | string) => {
  const num = typeof v === 'number' ? v : parseFloat(v) || 0;
  return new Intl.NumberFormat('fr-TN', {
    style: 'currency',
    currency: 'TND',
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  }).format(num);
};

export const formatDate = (date: string | Date | undefined) => {
  if (!date) return '-';
  const d = new Date(date);
  return d.toLocaleDateString('fr-FR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
};

export const formatDateTime = (date: string | Date | undefined) => {
  if (!date) return '-';
  const d = new Date(date);
  return d.toLocaleString('fr-FR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatNumber = (v: number | string) => {
  const num = typeof v === 'number' ? v : parseFloat(v) || 0;
  return new Intl.NumberFormat('fr-FR').format(num);
};
