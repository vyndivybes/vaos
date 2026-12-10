// Same-tab, short-lived draft transfer. No network calls or automatic execution.
const KEY = 'vaos:v3:jarvis-draft:v1';
const TTL_MS = 120000;
function validText(value) {
  return typeof value === 'string' && value.trim().length >= 5 &&
    value.length <= 300 && !/[\x00-\x1f\x7f]/.test(value);
}
export function saveV3JarvisDraft(storage, text, now = Date.now()) {
  if (!validText(text) || !Number.isFinite(now)) return false;
  try {
    storage.setItem(KEY, JSON.stringify({ text: text.trim(), createdAt: now }));
    return true;
  } catch { return false; }
}
export function consumeV3JarvisDraft(storage, {isFounder = false, now = Date.now()} = {}) {
  try {
    const raw = storage.getItem(KEY);
    storage.removeItem(KEY);
    if (!isFounder || !raw || !Number.isFinite(now)) return null;
    const draft = JSON.parse(raw);
    if (!validText(draft?.text) || !Number.isFinite(draft?.createdAt) ||
      now < draft.createdAt || now - draft.createdAt > TTL_MS) return null;
    return draft.text;
  } catch { return null; }
}
