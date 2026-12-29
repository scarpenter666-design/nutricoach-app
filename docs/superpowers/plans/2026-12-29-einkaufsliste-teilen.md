# Einkaufsliste teilen Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** In NutriCoach die noch offenen Lebensmittel inklusive Mengen mit einem Klick als Text teilen oder kopieren.

**Architecture:** Die bereits vorhandene Kategorie-Einkaufsliste ist die einzige Quelle, da nur sie Abhakstatus enthält. Eine reine Formatierungsfunktion und ein kleiner Share-Adapter verwenden ausschließlich diese Daten. Der PWA-Button benutzt das native Teilen-Menü, falls verfügbar, sonst die Zwischenablage bzw. einen auswählbaren Textdialog. Kein Backend, API-Key, Konto oder automatisches Senden.

**Tech Stack:** Vanilla ES modules, HTML/CSS, Web Share API, Clipboard API, Node.js test runner, vorhandener Python/Playwright-Regressionstest.

---

### Task 1: Formatierung und Transport

**Files:** Create `js/shopping-share.mjs`, `tests/shopping-share.test.mjs`.

- [x] Test fixture: `byCategory: {'Gemüse': [{id:'a', name:'Paprika', amount:'3 Stück'}, {id:'b', name:'Zitrone', amount:'1 Stück'}]}, checked:{b:true}, byRecipe:[{recipe:'Rezept',items:[{name:'Zitrone'}]}]`. Assert exact payload `NutriCoach – offene Einkaufsliste\n\nGemüse\n- Paprika – 3 Stück`, no checked items, recipe copies, secret/unrelated values, or mutation; assert empty when all checked.
- [x] Test injected browser adapters: native share success, AbortError cancellation (no clipboard), unsupported or failing share copies, unavailable/failing clipboard returns manual fallback, empty text performs no operation.
- [x] Run `node --test tests/shopping-share.test.mjs`: should fail before module exists.
- [x] Implement `formatOpenShoppingList(shopping)`: normalize plain text using `String(value ?? '').replace(/\\s+/g,' ').trim()`; loop valid arrays in `Object.entries(shopping?.byCategory || {})`, skip checked IDs, omit empty names and empty categories, produce name and amount, no byRecipe fallback so previously removed items never reappear.
- [x] Implement `shareShoppingText(text, browser = navigator)`: if !text return 'empty'; attempt `browser.share({title:'NutriCoach – Einkaufsliste',text})` when supported and `canShare` allows; AbortError returns 'cancelled'; otherwise attempt `browser.clipboard.writeText(text)`; return 'copied' or 'manual'.
- [x] Run Node tests, expect all pass.

### Task 2: App integration and regression

**Files:** Modify `index.html`, `js/app.js`, `tests/nutricoach.py`, `README.md`.

- [x] Add actual button in the shopping toolbar: `<button type="button" class="btn btn--small" data-action="share-shopping">Einkaufsliste teilen</button>`. Add native dialog `#shareShoppingDialog` labelled by heading, readonly `textarea.input#shareShoppingText`, form method dialog with 'Schließen'. No inline scripts or styles.
- [x] Import both helpers into `js/app.js`; add async action case. Empty: toast 'Keine offenen Artikel zum Teilen.'; copy: toast 'Einkaufsliste kopiert. Du kannst sie jetzt in ChatGPT einfügen.'; manual: fill textarea via .value, showModal, focus and select; share/cancel: don't alter local shopping.
- [x] Add UI test with synthetic categorized shopping from existing regression: click one item then reload, stub navigator.share and return success, assert only open paprika and amount; simulate AbortError and clipboard denial; assert manual fallback text; close dialog; check all, click and assert no share; uncheck for subsequent test flow. No live credentials or real shopping data.
- [ ] Run `node --test tests/shopping-share.test.mjs`, `node tools/stamp.mjs --out _site`, and `CHROME_PATH=<installed Chrome> python tests/nutricoach.py`. If browser unavailable, report limitation; no deployment. Verify code and built asset included in service worker precache.
- [ ] README: describe Einkauf → Einkaufsliste teilen, clipboard fallback, no automatic transfer. Commit to separate branch and open pull request; do not merge or deploy until Sven chooses.
