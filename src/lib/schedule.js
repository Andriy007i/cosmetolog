// Графік запису. 0 — неділя, 4 — четвер.
const hours = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => `${String(from + i).padStart(2, '0')}:00`);

export const STUDIO_SCHEDULE = { closedDays: [0, 4], slots: hours(11, 18) };
// SPA: Пн–Сб 10:00–20:30, неділя за запитом, останній початок о 18:00
export const SPA_SCHEDULE = { closedDays: [], slots: hours(10, 18) };

export function availableSlots(schedule, date, now = new Date()) {
  if (!date) return schedule.slots;
  if (schedule.closedDays.includes(date.getDay())) return [];
  const today = new Date(now); today.setHours(0, 0, 0, 0);
  if (date < today) return [];
  if (date.toDateString() !== now.toDateString()) return schedule.slots;
  return schedule.slots.filter(t => Number(t.slice(0, 2)) > now.getHours());
}

// Повертає номер у форматі +380XXXXXXXXX або null
export function normalizePhone(raw) {
  const value = String(raw).trim();
  if (/[^\d\s()+.-]/.test(value)) return null;
  const digits = value.replace(/\D/g, '');
  if (/^0\d{9}$/.test(digits)) return `+38${digits}`;
  if (/^80\d{9}$/.test(digits)) return `+3${digits}`;
  if (/^380\d{9}$/.test(digits)) return `+${digits}`;
  if (value.startsWith('+') && !digits.startsWith('380') && /^[1-9]\d{9,14}$/.test(digits)) return `+${digits}`;
  return null;
}
