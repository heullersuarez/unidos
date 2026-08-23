export const unmaskDigits = (s: string) => s.replace(/[^\d]/g, '');

// CPF is already handled by AuthService.formatCPF, but keep a helper if needed
export const maskCPF = (s: string) => {
  const d = unmaskDigits(s).slice(0, 11);
  const p1 = d.slice(0, 3);
  const p2 = d.slice(3, 6);
  const p3 = d.slice(6, 9);
  const p4 = d.slice(9, 11);
  let out = p1;
  if (p2) out += `.${p2}`;
  if (p3) out += `.${p3}`;
  if (p4) out += `-${p4}`;
  return out;
};

export const maskDateBR = (s: string) => {
  const d = unmaskDigits(s).slice(0, 8);
  const dd = d.slice(0, 2);
  const mm = d.slice(2, 4);
  const yyyy = d.slice(4, 8);
  let out = dd;
  if (mm) out += `/${mm}`;
  if (yyyy) out += `/${yyyy}`;
  return out;
};

export const validateDateBR = (br: string) => {
  const m = br.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return false;
  const dd = parseInt(m[1], 10);
  const mm = parseInt(m[2], 10);
  const yyyy = parseInt(m[3], 10);
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return false;
  // Basic month-day validation
  const daysInMonth = [31, (yyyy % 4 === 0 && (yyyy % 100 !== 0 || yyyy % 400 === 0)) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (dd > daysInMonth[mm - 1]) return false;
  return true;
};

export const brToIsoDate = (br: string) => {
  const m = br.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return '';
  const [_, dd, mm, yyyy] = m;
  return `${yyyy}-${mm}-${dd}`;
};

export const isoToBrDate = (iso: unknown) => {
  if (typeof iso !== 'string') return '';
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return iso;
  const [_, yyyy, mm, dd] = m;
  return `${dd}/${mm}/${yyyy}`;
};

export const parseIsoDateOnlyAsLocalDate = (iso: unknown): Date | null => {
  if (typeof iso !== 'string') return null;
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;

  const year = Number(m[1]);
  const month = Number(m[2]) - 1;
  const day = Number(m[3]);

  return new Date(year, month, day);
};

export const maskMoney = (s: string) => {
  const digits = unmaskDigits(s);
  if (!digits) return '';
  const num = parseInt(digits, 10);
  const real = Math.floor(num / 100);
  const cents = num % 100;
  return `R$ ${real.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${cents.toString().padStart(2, '0')}`;
};

export const applyMoneyMask = (s: string) => {
  return maskMoney(s);
};

export const removeMask = (s: string) => {
  const digits = unmaskDigits(s);
  if (!digits) return '0';
  const num = parseInt(digits, 10);
  return (num / 100).toString();
};
