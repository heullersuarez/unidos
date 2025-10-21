import { unmaskDigits } from '@/utils/mask';

export * from '@/utils/mask';

// dd/mm/aa mask (short BR date)
export const maskDateBRShort = (s: string) => {
  const d = unmaskDigits(s).slice(0, 6);
  const dd = d.slice(0, 2);
  const mm = d.slice(2, 4);
  const yy = d.slice(4, 6);
  let out = dd;
  if (mm) out += `/${mm}`;
  if (yy) out += `/${yy}`;
  return out;
};

export const validateDateBRShort = (br: string) => {
  const m = br.match(/^(\d{2})\/(\d{2})\/(\d{2})$/);
  if (!m) return false;
  const dd = parseInt(m[1], 10);
  const mm = parseInt(m[2], 10);
  const yy = parseInt(m[3], 10);
  // Assume 2000-2099 for 2-digit year validation
  const yyyy = 2000 + yy;
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return false;
  const daysInMonth = [31, (yyyy % 4 === 0 && (yyyy % 100 !== 0 || yyyy % 400 === 0)) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (dd > daysInMonth[mm - 1]) return false;
  return true;
};

export const brShortToIsoDate = (br: string) => {
  const m = br.match(/^(\d{2})\/(\d{2})\/(\d{2})$/);
  if (!m) return '';
  const [_, dd, mm, yy] = m;
  const yyyy = (2000 + parseInt(yy, 10)).toString();
  return `${yyyy}-${mm}-${dd}`;
};

export const isoToBrShortDate = (iso: string) => {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return iso;
  const [_, yyyy, mm, dd] = m;
  const yy = (parseInt(yyyy, 10) % 100).toString().padStart(2, '0');
  return `${dd}/${mm}/${yy}`;
};
