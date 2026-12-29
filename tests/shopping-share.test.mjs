import test from 'node:test';
import assert from 'node:assert/strict';
import { formatOpenShoppingList, shareShoppingText } from '../js/shopping-share.mjs';

const fixture = () => ({
  byCategory: {
    Gemüse: [
      { id: 'a', name: 'Paprika', amount: '3 Stück', internal: 'nicht teilen' },
      { id: 'b', name: 'Zitrone', amount: '1 Stück' }
    ],
    Kühlregal: [{ id: 'c', name: 'Tofu', amount: '200 g' }],
    Leer: [{ id: 'd', name: 'Reis', amount: '1 kg' }]
  },
  checked: { b: true, d: true },
  byRecipe: [{ recipe: 'Abendessen', items: [{ name: 'Zitrone', amount: '1 Stück' }] }],
  estimatedCost: '100 €',
  apikey: 'test-secret'
});

test('exportiert nur offene Artikel der Kategorienliste samt Menge, ohne Mutation', () => {
  const shopping = fixture();
  const before = structuredClone(shopping);
  const text = formatOpenShoppingList(shopping);
  assert.equal(text, 'NutriCoach – offene Einkaufsliste\n\nGemüse\n- Paprika – 3 Stück\n\nKühlregal\n- Tofu – 200 g');
  assert.deepEqual(shopping, before);
});

test('leere oder vollständig abgehakte Liste und reine Rezeptkopie werden nicht geteilt', () => {
  const shopping = fixture();
  shopping.checked = { a: true, b: true, c: true, d: true };
  assert.equal(formatOpenShoppingList(shopping), '');
  assert.equal(formatOpenShoppingList({byCategory: {Gemüse: []}, byRecipe: shopping.byRecipe}), '');
  assert.equal(formatOpenShoppingList({}), '');
  assert.equal(formatOpenShoppingList(null), '');
});

test('robust gegen fehlende Mengen und Zeilenumbrüche', () => {
  assert.equal(formatOpenShoppingList({byCategory: { ' Gemüse\n ': [null, { name: '  Reis\n ', amount: null }, {name:''}]}}), 'NutriCoach – offene Einkaufsliste\n\nGemüse\n- Reis');
});

test('native Freigabe mit ausschließlich dem formatieren Text', async () => {
  const text = formatOpenShoppingList(fixture());
  let sent;
  const result = await shareShoppingText(text, { canShare: () => true, share: async payload => { sent = payload; }, clipboard: {writeText: () => assert.fail('clipboard fallback')} });
  assert.equal(result, 'shared');
  assert.deepEqual(sent, {title:'NutriCoach – Einkaufsliste', text});
});

test('Abbruch im Teilen-Menü kopiert nicht ungefragt', async () => {
  const result = await shareShoppingText('Liste', {share: async () => {throw new DOMException('Abbruch', 'AbortError');}, clipboard:{writeText: () => assert.fail('clipboard fallback')}});
  assert.equal(result, 'cancelled');
});

test('Teilen nicht verfügbar oder fehlerhaft: Zwischenablage verwenden', async () => {
  for (const browser of [{}, {canShare: () => false, share: () => assert.fail('canShare false')}, {share: async () => {throw new Error('share failed');}}]) {
    let copied;
    browser.clipboard = {writeText: async text => {copied = text;}};
    assert.equal(await shareShoppingText('Liste', browser), 'copied');
    assert.equal(copied, 'Liste');
  }
});

test('Zwischenablage nicht erlaubt: manuelle Kopieroption', async () => {
  assert.equal(await shareShoppingText('Liste', {}), 'manual');
  assert.equal(await shareShoppingText('Liste', {clipboard:{writeText: async () => {throw new Error('denied');}}}), 'manual');
});

test('keine Freigabe bei leerer Liste', async () => {
  assert.equal(await shareShoppingText('', {share: () => assert.fail('no empty share')}), 'empty');
});
