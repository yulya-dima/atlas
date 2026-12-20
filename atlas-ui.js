/* Shared browser helpers for the index and standalone place pages. No dependencies. */
(function (root) {
  'use strict';
  const counterZone = 'Asia/Novosibirsk';
  const hasPoint = p => Number.isFinite(p.lat) && Number.isFinite(p.lng) &&
    Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180;
  const exactPoint = p => hasPoint(p) && !p.примерно && p.точность === 'точно';
  const historicalPoint = p => p.геопроверка?.historical === true;
  const routePoint = p => exactPoint(p) && !historicalPoint(p) && p.геопроверка?.access !== 'map';
  const validCount = n => Number.isSafeInteger(n) && n >= 0;

  function reportDate(value) {
    const m = /^(\d{2})\.(\d{2})\.(\d{4})(?: [0-2]\d:[0-5]\d)?$/.exec(String(value ?? '').trim());
    if (!m || (m[0].length > 10 && Number(m[0].slice(11, 13)) >= 24)) return null;
    const [, day, month, year] = m;
    const iso = year + '-' + month + '-' + day;
    const parsed = new Date(iso + 'T00:00:00Z');
    return Number.isFinite(+parsed) && parsed.toISOString().slice(0, 10) === iso ? { iso, label: day + '.' + month + '.' + year } : null;
  }

  function counterValues(raw, now = new Date()) {
    if (!raw || !validCount(raw.всего)) return null;
    const date = reportDate(raw.обновлено);
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: counterZone, year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(now);
    const get = type => parts.find(part => part.type === type).value;
    const today = get('year') + '-' + get('month') + '-' + get('day');
    return {
      total: raw.всего,
      day: date && date.iso === today && validCount(raw.сегодня) ? raw.сегодня : null,
      asOf: date?.label || ''
    };
  }

  function priceSource(price) {
    const iso = price.по_ролику;
    if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
    const date = new Date(iso + 'T00:00:00Z');
    if (!Number.isFinite(+date) || date.toISOString().slice(0, 10) !== iso) return '';
    return 'По ролику: ' + new Intl.DateTimeFormat('ru-RU', {
      month: 'long', year: 'numeric', timeZone: 'UTC'
    }).format(date);
  }

  function placeQuery(p) {
    return [p.en || p.название, p.город, p.страна]
      .filter((value, i, all) => value && !all.slice(0, i).some(part => part && part.toLowerCase().includes(value.toLowerCase())))
      .join(', ');
  }

  async function copyCoordinates(clipboard, value) {
    try {
      if (!clipboard || typeof clipboard.writeText !== 'function') return false;
      await clipboard.writeText(value);
      return true;
    } catch (_) {
      return false;
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { counterZone, hasPoint, exactPoint, historicalPoint, routePoint, reportDate, counterValues, priceSource, placeQuery, copyCoordinates };
    return;
  }
  root.AtlasUI = { counterZone, hasPoint, exactPoint, historicalPoint, routePoint, reportDate, counterValues, priceSource, placeQuery, copyCoordinates };
  root.document.querySelectorAll('button[data-atlas-copy][hidden]').forEach(button => { button.hidden = false; });
  root.document.addEventListener('click', async event => {
    const button = event.target.closest('button[data-atlas-copy]');
    if (!button) return;
    const value = button.dataset.atlasCopy;
    const status = button.parentElement.querySelector('[data-copy-status]');
    if (!status || button.disabled) return;
    button.disabled = true;
    status.textContent = '';
    try {
      const copied = await copyCoordinates(root.navigator.clipboard, value);
      status.textContent = copied
        ? (button.dataset.copyTaxi === 'true' ? 'Координаты скопированы. Вставьте в Grab или Bolt.' : 'Координаты скопированы.')
        : 'Не удалось скопировать. Скопируйте координаты вручную: ' + value;
    } finally {
      button.disabled = false;
    }
  });
})(globalThis);
