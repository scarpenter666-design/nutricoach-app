/* Formatiert ausschließlich offene Einträge aus der Kategorienliste.
   Die Rezeptansicht ist eine zweite Darstellung ohne Abhakstatus und
   darf nicht als Fallback verwendet werden: bereits entfernte Artikel
   würden sonst wieder in der Einkaufsliste auftauchen. */
const clean = value => String(value ?? '').replace(/\s+/g, ' ').trim();

export function formatOpenShoppingList(shopping) {
  const groups = [];
  const checked = shopping?.checked || {};
  for (const [category, entries] of Object.entries(shopping?.byCategory || {})) {
    if (!Array.isArray(entries)) continue;
    const lines = [];
    for (const entry of entries) {
      if (!entry || checked[entry.id]) continue;
      const name = clean(entry.name);
      if (!name) continue;
      const amount = clean(entry.amount);
      lines.push('- ' + name + (amount ? ' – ' + amount : ''));
    }
    if (lines.length) groups.push([clean(category) || 'Sonstiges', ...lines].join('\n'));
  }
  return groups.length ? ['NutriCoach – offene Einkaufsliste', ...groups].join('\n\n') : '';
}

/* Diese Funktion bekommt nur den bereits gefilterten Text, keinen
   App-Speicher. Teilen ist eine Nutzeraktion; nach Abbruch wird nichts
   kopiert. Kein Netzaufruf und keine Änderung der Einkaufsliste. */
export async function shareShoppingText(text, browser = navigator) {
  if (!text) return 'empty';
  const payload = { title: 'NutriCoach – Einkaufsliste', text };
  try {
    if (typeof browser.share === 'function' &&
        (typeof browser.canShare !== 'function' || browser.canShare(payload))) {
      await browser.share(payload);
      return 'shared';
    }
  } catch (error) {
    if (error?.name === 'AbortError') return 'cancelled';
  }
  try {
    if (typeof browser.clipboard?.writeText === 'function') {
      await browser.clipboard.writeText(text);
      return 'copied';
    }
  } catch { /* Bei verweigerter Zwischenablage Text manuell kopieren. */ }
  return 'manual';
}
