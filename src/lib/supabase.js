export const SUPABASE_URL = 'https://nkdgittctxmvbpwpskzv.supabase.co';
export const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5rZGdpdHRjdHhtdmJwd3Bza3p2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODUwNTIwMTEsImV4cCI6MjEwMDYyODAxMX0.Lpg6Kaf11_b0-4c0CmapEtTc_B1jARB014A_YjOAo_U';
export const ADMIN_CODE = 'L_Cosmetolog2012';
const TELEGRAM_BOT_TOKEN = '8733289642:AAH3yI5RVU435qPUng14_FxgMDtE54rEHxk';
const TELEGRAM_CHAT_ID = '478064270';

async function request(path, { headers, ...init } = {}) {
  const res = await fetch(`${SUPABASE_URL}${path}`, {
    ...init,
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
      ...headers,
    },
  });
  if (!res.ok) throw new Error(`Supabase ${res.status}`);
  const body = await res.text();
  return body ? JSON.parse(body) : null;
}

/* ---------- Вміст сайту ---------- */
async function selectSite(columns) {
  const rows = await request(`/rest/v1/site_data?id=eq.1&select=${encodeURIComponent(columns)}`);
  return rows && rows[0] ? rows[0] : null;
}

// Тексти й ціни без фотографій: кілька КБ замість кількох МБ
export function getSiteCore() {
  return selectSite([
    'settings:payload->settings',
    'serviceGroups:payload->serviceGroups',
    'reviews:payload->reviews',
    'spaEyebrow:payload->spa->>heroEyebrow',
    'spaTitle:payload->spa->>heroTitle',
    'spaSubtitle:payload->spa->>heroSubtitle',
    'spaHours:payload->spa->>hours',
  ].join(','));
}
export const getSiteSpa = async () => (await selectSite('spa:payload->spa'))?.spa;
export const getSiteCases = async () => (await selectSite('cases:payload->cases'))?.cases;
export const getSiteFull = async () => (await selectSite('payload'))?.payload;

export async function saveSite(payload) {
  const rows = await request('/rest/v1/site_data?id=eq.1&select=id', {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ payload }),
  });
  // Без прав база повертає порожній список, а не помилку
  if (!rows || rows.length !== 1) throw new Error('not saved');
}

// Змінює найсвіжішу версію даних, щоб не затерти чужі правки
export async function updateSite(change) {
  const fresh = await getSiteFull();
  if (!fresh) throw new Error('empty site');
  const updated = change(fresh);
  await saveSite(updated);
  return updated;
}

/* ---------- Заявки та відгуки ---------- */
const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function sendTelegram(text) {
  const res = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text, parse_mode: 'HTML' }),
  });
  if (!res.ok) throw new Error(`Telegram ${res.status}`);
}

export async function sendBooking(b) {
  if (b.website) return; // приховане поле заповнюють лише боти
  await sendTelegram(`<b>✨ НОВА ЗАЯВКА НА ЗАПИС!</b>\n\n<b>Клієнт:</b> ${esc(b.firstName)} ${esc(b.lastName)}\n<b>Телефон:</b> ${esc(b.phone)}\n<b>Послуга:</b> ${esc(b.service)}\n<b>Дата:</b> ${esc(b.date)}\n<b>Час:</b> ${esc(b.time)}`);
}

export async function sendReview(r) {
  if (r.website) return;
  const review = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    name: r.name, service: r.service, rating: r.rating, text: r.text,
    createdAt: new Date().toISOString(),
  };
  await updateSite(site => ({ ...site, pendingReviews: [...(site.pendingReviews || []), review] }));
  // Відгук уже збережено, сповіщення другорядне
  await sendTelegram(`<b>💬 НОВИЙ ВІДГУК НА МОДЕРАЦІЮ!</b>\n\n<b>Ім'я:</b> ${esc(r.name)}\n<b>Послуга:</b> ${esc(r.service)}\n<b>Оцінка:</b> ${'⭐'.repeat(r.rating)} (${r.rating}/5)\n<b>Текст відгуку:</b>\n${esc(r.text)}`).catch(() => {});
}
