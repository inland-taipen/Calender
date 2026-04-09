import { Holiday, MonthTheme } from './types';

export const DAYS_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];

export const MONTH_THEMES: MonthTheme[] = [
  { primary:'#1565c0', primaryDark:'#0d47a1', accent:'#82b1ff', bgLight:'#e3f2fd',
    gradient:'linear-gradient(135deg,#0d47a1 0%,#1976d2 60%,#42a5f5 100%)',
    imageUrl:'https://images.unsplash.com/photo-1517299321609-52687d1bc55a?w=1200&auto=format&fit=crop&q=85&crop=edges',
    imageAlt:'Snowy mountain peaks' },
  { primary:'#ad1457', primaryDark:'#880e4f', accent:'#f48fb1', bgLight:'#fce4ec',
    gradient:'linear-gradient(135deg,#880e4f 0%,#c2185b 60%,#f06292 100%)',
    imageUrl:'https://images.unsplash.com/photo-1518895312237-a9e23508077d?w=1200&auto=format&fit=crop&q=85&crop=edges',
    imageAlt:'Red roses in bloom' },
  { primary:'#2e7d32', primaryDark:'#1b5e20', accent:'#81c784', bgLight:'#e8f5e9',
    gradient:'linear-gradient(135deg,#1b5e20 0%,#388e3c 60%,#66bb6a 100%)',
    imageUrl:'https://images.unsplash.com/photo-1462275646964-a0e3386b89fa?w=1200&auto=format&fit=crop&q=85&crop=edges',
    imageAlt:'Spring tulip fields' },
  { primary:'#c2185b', primaryDark:'#880e4f', accent:'#f8bbd0', bgLight:'#fce4ec',
    gradient:'linear-gradient(135deg,#880e4f 0%,#e91e63 60%,#f48fb1 100%)',
    imageUrl:'https://images.unsplash.com/photo-1522383225653-ed111181a951?w=1200&auto=format&fit=crop&q=85&crop=edges',
    imageAlt:'Cherry blossom trees' },
  { primary:'#00695c', primaryDark:'#004d40', accent:'#4db6ac', bgLight:'#e0f2f1',
    gradient:'linear-gradient(135deg,#004d40 0%,#00796b 60%,#26a69a 100%)',
    imageUrl:'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=1200&auto=format&fit=crop&q=85&crop=edges',
    imageAlt:'Lush green forest' },
  { primary:'#0277bd', primaryDark:'#01579b', accent:'#81d4fa', bgLight:'#e1f5fe',
    gradient:'linear-gradient(135deg,#01579b 0%,#0288d1 60%,#29b6f6 100%)',
    imageUrl:'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&auto=format&fit=crop&q=85&crop=edges',
    imageAlt:'Tropical beach at sunset' },
  { primary:'#e64a19', primaryDark:'#bf360c', accent:'#ffab91', bgLight:'#fbe9e7',
    gradient:'linear-gradient(135deg,#bf360c 0%,#e64a19 60%,#ff7043 100%)',
    imageUrl:'https://images.unsplash.com/photo-1467810563316-b5476525c0f9?w=1200&auto=format&fit=crop&q=85&crop=edges',
    imageAlt:'Vivid fireworks summer celebration' },
  { primary:'#f57f17', primaryDark:'#e65100', accent:'#fff176', bgLight:'#fffde7',
    gradient:'linear-gradient(135deg,#e65100 0%,#f57c00 60%,#ffa726 100%)',
    imageUrl:'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=1200&auto=format&fit=crop&q=85&crop=edges',
    imageAlt:'Golden sunflower field summer' },
  { primary:'#6d4c41', primaryDark:'#4e342e', accent:'#ffcc80', bgLight:'#fff8e1',
    gradient:'linear-gradient(135deg,#4e342e 0%,#795548 60%,#a1887f 100%)',
    imageUrl:'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=1200&auto=format&fit=crop&q=85&crop=edges',
    imageAlt:'Autumn forest path' },
  { primary:'#bf360c', primaryDark:'#8d1a00', accent:'#ff8a65', bgLight:'#fbe9e7',
    gradient:'linear-gradient(135deg,#8d1a00 0%,#bf360c 60%,#e64a19 100%)',
    imageUrl:'https://images.unsplash.com/photo-1475113548986-65b66cef5c04?w=1200&auto=format&fit=crop&q=85&crop=edges',
    imageAlt:'Vibrant autumn leaves' },
  { primary:'#37474f', primaryDark:'#263238', accent:'#90a4ae', bgLight:'#eceff1',
    gradient:'linear-gradient(135deg,#263238 0%,#37474f 60%,#546e7a 100%)',
    imageUrl:'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=1200&auto=format&fit=crop&q=85&crop=edges',
    imageAlt:'Misty mountain lake autumn fog' },
  { primary:'#c62828', primaryDark:'#b71c1c', accent:'#ef9a9a', bgLight:'#ffebee',
    gradient:'linear-gradient(135deg,#b71c1c 0%,#c62828 60%,#e53935 100%)',
    imageUrl:'https://images.unsplash.com/photo-1418985991508-e47386d96a71?w=1200&auto=format&fit=crop&q=85&crop=edges',
    imageAlt:'Snowy winter wonderland' },
];

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

export function getFirstDayOfWeek(year: number, month: number): number {
  const d = new Date(year, month, 1).getDay();
  return d === 0 ? 6 : d - 1; // 0=Mon … 6=Sun
}

export function isSameDay(a: Date | null, b: Date | null): boolean {
  if (!a || !b) return false;
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
}

export function isDateInRange(date: Date, start: Date | null, end: Date | null): boolean {
  if (!start || !end) return false;
  return date.getTime() > start.getTime() && date.getTime() < end.getTime();
}

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatMonthKey(year: number, month: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}`;
}

export function formatRangeKey(start: Date, end: Date): string {
  return `range_${formatDateKey(start)}_${formatDateKey(end)}`;
}

export function formatRangeDisplay(start: Date | null, end: Date | null): string {
  if (!start) return '';
  if (!end) return `${formatDateKey(start)} → …`;
  return `${formatDateKey(start)}  →  ${formatDateKey(end)}`;
}

function addH(map: Map<number, Holiday>, day: number, name: string, type: Holiday['type']) {
  map.set(day, { name, type });
}

export function getHolidaysForMonth(year: number, month: number): Map<number, Holiday> {
  const h = new Map<number, Holiday>();
  switch (month) {
    case 0:
      addH(h, 1, "New Year's Day", 'international');
      addH(h, 14, 'Makar Sankranti', 'national');
      addH(h, 26, 'Republic Day', 'national');
      break;
    case 1:
      addH(h, 14, "Valentine's Day", 'international');
      break;
    case 2:
      addH(h, 8, "International Women's Day", 'international');
      break;
    case 3:
      addH(h, 14, 'Dr. Ambedkar Jayanti', 'national');
      addH(h, 22, 'Earth Day', 'international');
      break;
    case 4:
      addH(h, 1, 'Labour Day', 'international');
      break;
    case 5:
      addH(h, 5, 'World Environment Day', 'international');
      addH(h, 21, 'World Music Day', 'international');
      break;
    case 6:
      addH(h, 4, 'Independence Day (US)', 'international');
      break;
    case 7:
      addH(h, 15, 'Independence Day', 'national');
      break;
    case 8:
      addH(h, 5, "Teachers' Day", 'national');
      break;
    case 9:
      addH(h, 2, 'Gandhi Jayanti', 'national');
      addH(h, 31, 'Halloween', 'international');
      break;
    case 10:
      addH(h, 14, "Children's Day", 'national');
      break;
    case 11:
      addH(h, 25, 'Christmas Day', 'international');
      addH(h, 31, "New Year's Eve", 'international');
      break;
  }
  return h;
}
