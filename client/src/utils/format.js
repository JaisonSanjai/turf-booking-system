export function formatCurrency(amount) {
  return '₹' + Number(amount || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatTime12h(timeStr) {
  if (!timeStr) return '';
  const [hRaw = 0, mRaw = 0] = String(timeStr).split(':').map(Number);
  const period = hRaw >= 12 ? 'PM' : 'AM';
  const h12 = hRaw % 12 === 0 ? 12 : hRaw % 12;
  return `${String(h12).padStart(2, '0')}:${String(mRaw).padStart(2, '0')} ${period}`;
}

export function formatDateDisplay(dateStr) {
  if (!dateStr) return '-';
  const clean = String(dateStr).slice(0, 10);
  const dt = new Date(`${clean}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return dateStr;
  return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTimeDisplay(dtStr) {
  if (!dtStr) return '-';
  const dt = new Date(String(dtStr).replace(' ', 'T'));
  if (Number.isNaN(dt.getTime())) return dtStr;
  return dt.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function parseFacilities(facilitiesStr) {
  if (!facilitiesStr) return [];
  return String(facilitiesStr)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function turfImageUrl(imagePath) {
  if (!imagePath) return '/assets/images/turf-1.jpg';
  if (String(imagePath).startsWith('data:') || /^https?:\/\//i.test(String(imagePath))) {
    return imagePath;
  }
  const clean = String(imagePath).replace(/\\/g, '/').replace(/^\/+/, '');
  return `/${clean}`;
}

export function getTodayIST() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function addDays(dateStr, days) {
  const dt = new Date(`${dateStr}T00:00:00`);
  dt.setDate(dt.getDate() + days);
  return dt.toISOString().slice(0, 10);
}
