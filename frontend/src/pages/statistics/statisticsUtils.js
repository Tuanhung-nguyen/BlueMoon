export const FEE_GROUP_COLORS = {
  DICH_VU: '#1677ff',
  QUAN_LY: '#13c2c2',
  DONG_GOP: '#52c41a',
  GUI_XE: '#fa8c16',
  DIEN: '#fadb14',
  NUOC: '#2f54eb',
  INTERNET: '#722ed1',
};

export const APARTMENT_TYPE_LABELS = {
  KIOT: 'Kiot (T1)',
  TANG_DE: 'Tầng đế (T2-5)',
  NHA_O: 'Nhà ở (T6-29)',
  PENTHOUSE: 'Penthouse (T30)',
};

export const MONTH_OPTIONS = Array.from({ length: 12 }, (_, idx) => {
  const month = String(idx + 1).padStart(2, '0');
  return { value: month, label: `Tháng ${month}` };
});

export function buildYearOptions(extraYears = []) {
  const currentYear = new Date().getFullYear();
  const yearSet = new Set(extraYears);
  for (let y = currentYear - 2; y <= currentYear + 1; y += 1) {
    yearSet.add(y);
  }
  return Array.from(yearSet)
    .sort((a, b) => b - a)
    .map((y) => ({ value: y, label: `Năm ${y}` }));
}

export function formatCurrency(value) {
  const amount = Number(value ?? 0);
  if (Number.isNaN(amount)) return '0 ₫';
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCompactCurrency(value) {
  const amount = Number(value ?? 0);
  if (amount === 0) return '0';
  if (amount >= 1_000_000_000) {
    return `${(amount / 1_000_000_000).toFixed(1).replace(/\.0$/, '')} Tỷ`;
  }
  if (amount >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(1).replace(/\.0$/, '')} Tr`;
  }
  if (amount >= 1_000) {
    return `${Math.round(amount / 1_000)} N`;
  }
  return String(Math.round(amount));
}

export function exportCsv(filename, headers, rows) {
  const escapeCell = (cell) => {
    const str = cell === null || cell === undefined ? '' : String(cell);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ].join('\r\n');

  const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
