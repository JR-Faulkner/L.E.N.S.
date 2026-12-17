(() => {
  'use strict';

  const COLORS = [
    ['Blue', '#268bff'], ['Orange', '#ff9b26'], ['Green', '#37ce71'],
    ['Brown', '#a96c46'], ['Slate', '#a7b3c0'], ['White', '#f3f6ed'],
    ['Red', '#ff5364'], ['Black', '#38424c'], ['Yellow', '#ffdb2b'],
    ['Violet', '#ac7aff'], ['Rose', '#ed72a2'], ['Aqua', '#50dddf']
  ].map(([name, hex]) => ({ name, hex }));
  const MAX_STRAND = 864;
  const MAX_RIBBON = MAX_STRAND / 12;
  const $ = (id) => document.getElementById(id);
  const state = { mode: 'strand', strand: null, ribbon: null, selectedStrand: null };
  const els = Object.fromEntries([
    'workspace', 'strandTab', 'ribbonTab', 'chartButton', 'numberInput',
    'meterLabel', 'decrement', 'increment', 'previous', 'next',
    'result', 'resultLabel', 'resultSwatch', 'resultNumber', 'resultColor',
    'detailLeftLabel', 'detailLeft', 'detailRightLabel', 'detailRight',
    'validation', 'mapTitle', 'mapMeta', 'mapContent', 'chartView', 'chartBack',
    'chartHead', 'chartBody', 'chartScroll', 'chartResult', 'chartValidation',
    'chartStrandForm', 'chartRibbonForm', 'chartStrand', 'chartRibbon', 'lensBack'
  ].map(id => [id, $(id)]));

  const strandInfo = (n) => {
    const ribbon = Math.floor((n - 1) / 12) + 1;
    const position = (n - 1) % 12 + 1;
    return { n, ribbon, position, color: COLORS[position - 1], ribbonColor: COLORS[(ribbon - 1) % 12] };
  };
  const ribbonInfo = (ribbon) => ({ ribbon, color: COLORS[(ribbon - 1) % 12], first: (ribbon - 1) * 12 + 1, last: ribbon * 12 });
  const parseNumber = (value, max) => {
    const raw = value.trim();
    if (!/^[1-9][0-9]*$/.test(raw)) return null;
    const n = Number(raw);
    return Number.isSafeInteger(n) && n <= max ? n : null;
  };
  const escapeHTML = (value) => String(value).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const colorText = (color) => color.name === 'Black' ? '#aab3bd' : color.hex;

  function showError(message, target = els.validation) {
    target.textContent = message;
    target.hidden = false;
  }
  function clearError(target = els.validation) { target.textContent = ''; target.hidden = true; }

  function updateResult({ label, number, colorName, color, leftLabel, left, rightLabel, right }) {
    els.resultLabel.textContent = label;
    els.resultNumber.textContent = number;
    els.resultColor.textContent = colorName;
    els.result.style.setProperty('--answer', color || '#c5d4dc');
    els.resultSwatch.style.background = color || '#71818b';
    els.detailLeftLabel.textContent = leftLabel;
    els.detailLeft.textContent = left;
    els.detailRightLabel.textContent = rightLabel;
    els.detailRight.textContent = right;
  }

  function svgMap(ribbon, selected) {
    const base = (ribbon - 1) * 12;
    const paths = COLORS.map((color, i) => {
      const n = base + i + 1;
      const chosen = n === selected;
      const y = 57 + i * 28;
      const centerY = 147 + i * 11;
      const path = `M 103 ${y} H 147 C 194 ${y} 207 ${centerY} 271 ${centerY} H 317 C 383 ${centerY} 396 ${y} 443 ${y} H 487`;
      return `<g role="button" tabindex="0" data-strand="${n}" aria-label="Position ${i + 1}, strand ${n}, ${color.name}, ribbon ${ribbon}" class="map-fiber ${chosen ? 'selected-glow' : ''}" style="--selected-color:${color.hex}">
        ${chosen ? `<rect class="selected-row" x="9" y="${y - 13}" width="572" height="27" rx="5"/>` : ''}
        <text class="map-number ${color.name === 'Black' ? 'black-number' : ''}" x="55" y="${y + 7}" text-anchor="middle" fill="${colorText(color)}" font-size="21">${String(i + 1).padStart(2, '0')}</text>
        <path class="fiber-line fiber-line-under" d="${path}"/><path class="fiber-line fiber-line-color" stroke="${color.hex}" d="${path}"/>
        <path class="fiber-line fiber-line-glint" d="${path}"/>
        <circle class="fiber-end" cx="103" cy="${y}" r="5.5" fill="${color.hex}"/><circle class="fiber-end" cx="487" cy="${y}" r="5.5" fill="${color.hex}"/>
        <text class="map-number ${color.name === 'Black' ? 'black-number' : ''}" x="537" y="${y + 7}" text-anchor="middle" fill="${colorText(color)}" font-size="21">${n}</text>
      </g>`;
    }).join('');
    return `<svg class="fiber-svg" viewBox="0 0 590 392" role="img" aria-label="Ribbon ${ribbon}, strands ${base + 1} through ${base + 12}, color coded by position">
      <defs><pattern id="mapGrid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M 28 0 H 0 V 28" fill="none" stroke="#577383" stroke-opacity=".16"/></pattern></defs>
      <rect width="590" height="392" fill="#07151e"/><rect width="590" height="392" fill="url(#mapGrid)"/>
      <text class="map-heading" x="55" y="24" text-anchor="middle">POSITION</text><text class="map-heading" x="537" y="24" text-anchor="middle">STRAND</text>
      ${paths}
      <g class="cable-clamps" aria-hidden="true"><rect x="274" y="115" width="9" height="178" rx="3"/><rect x="306" y="115" width="9" height="178" rx="3"/><path d="M 274 118 H 283 M 306 118 H 315 M 274 289 H 283 M 306 289 H 315"/></g>
    </svg>`;
  }

  function renderStrand() {
    const n = state.strand;
    els.mapTitle.textContent = 'FIBER MAP';
    if (n === null) {
      updateResult({ label:'STRAND COLOR', number:'—', colorName:'Enter a strand', leftLabel:'POSITION', left:'—', rightLabel:'RIBBON', right:'—' });
      els.mapMeta.textContent = '12 fiber positions';
      els.mapContent.innerHTML = '<p class="empty-map">Enter a strand number to see its color and ribbon.</p>';
      return;
    }
    const info = strandInfo(n);
    updateResult({ label:'STRAND COLOR', number:n, colorName:info.color.name, color:colorText(info.color), leftLabel:'POSITION', left:`${info.position} OF 12`, rightLabel:'RIBBON', right:`${info.ribbon} (${info.ribbonColor.name})` });
    els.mapMeta.textContent = `RIBBON ${info.ribbon} · ${info.ribbonColor.name.toUpperCase()} · STRANDS ${(info.ribbon - 1) * 12 + 1}–${info.ribbon * 12}`;
    els.mapContent.innerHTML = svgMap(info.ribbon, n);
  }

  function ribbonTiles(ribbon) {
    const start = Math.floor((ribbon - 1) / 12) * 12 + 1;
    const tiles = Array.from({ length: 12 }, (_, i) => {
      const r = start + i;
      const data = ribbonInfo(r);
      return `<button type="button" class="ribbon-tile ${r === ribbon ? 'is-selected' : ''}" data-ribbon="${r}" aria-label="Ribbon ${r}, ${data.color.name}, strands ${data.first} through ${data.last}" aria-pressed="${r === ribbon}" style="--ribbon-color:${data.color.hex};--label-color:${colorText(data.color)}"><span class="stripe"></span><span class="number">${r}</span><span class="name">${escapeHTML(data.color.name.toUpperCase())}</span></button>`;
    }).join('');
    const data = ribbonInfo(ribbon);
    const strands = COLORS.map((color, i) => {
      const n = data.first + i;
      const selected = n === state.selectedStrand;
      return `<button type="button" class="strand-chip ${selected ? 'is-selected' : ''}" data-strand="${n}" aria-label="Strand ${n}, ${color.name}, position ${i + 1}" style="--chip-color:${color.hex};--chip-label:${colorText(color)}">${n}</button>`;
    }).join('');
    return `<div class="ribbon-map-grid">${tiles}</div><div class="strand-detail"><div class="detail-head"><strong>RIBBON ${ribbon} · ${escapeHTML(data.color.name.toUpperCase())}</strong><span>STRANDS ${data.first}–${data.last}</span></div><div class="strand-grid">${strands}</div></div>`;
  }

  function renderRibbon() {
    const ribbon = state.ribbon;
    els.mapTitle.textContent = 'RIBBON MAP';
    if (ribbon === null) {
      updateResult({ label:'RIBBON COLOR', number:'—', colorName:'Enter a ribbon', leftLabel:'STRANDS', left:'—', rightLabel:'FIBERS', right:'12 PER RIBBON' });
      els.mapMeta.textContent = '12 ribbons per color cycle';
      els.mapContent.innerHTML = '<p class="empty-map">Enter a ribbon number to see its color and 12 strands.</p>';
      return;
    }
    const data = ribbonInfo(ribbon);
    updateResult({ label:'RIBBON COLOR', number:ribbon, colorName:data.color.name, color:colorText(data.color), leftLabel:'STRANDS', left:`${data.first}–${data.last}`, rightLabel:'SELECTED STRAND', right:state.selectedStrand ? `${state.selectedStrand} (${strandInfo(state.selectedStrand).color.name})` : '—' });
    const start = Math.floor((ribbon - 1) / 12) * 12 + 1;
    els.mapMeta.textContent = `RIBBONS ${start}–${Math.min(start + 11, MAX_RIBBON)}`;
    els.mapContent.innerHTML = ribbonTiles(ribbon);
  }

  function render() {
    const isStrand = state.mode === 'strand';
    els.strandTab.classList.toggle('is-active', isStrand);
    els.ribbonTab.classList.toggle('is-active', !isStrand);
    els.strandTab.setAttribute('aria-pressed', String(isStrand));
    els.ribbonTab.setAttribute('aria-pressed', String(!isStrand));
    els.meterLabel.textContent = isStrand ? 'ENTER STRAND NUMBER' : 'ENTER RIBBON NUMBER';
    els.numberInput.setAttribute('aria-label', isStrand ? 'Strand number' : 'Ribbon number');
    els.decrement.setAttribute('aria-label', `Previous ${isStrand ? 'strand' : 'ribbon'}`);
    els.increment.setAttribute('aria-label', `Next ${isStrand ? 'strand' : 'ribbon'}`);
    els.previous.innerHTML = `<span aria-hidden="true">‹‹</span> PREV ${isStrand ? 'STRAND' : 'RIBBON'}`;
    els.next.innerHTML = `NEXT ${isStrand ? 'STRAND' : 'RIBBON'} <span aria-hidden="true">››</span>`;
    els.numberInput.value = isStrand ? (state.strand ?? '') : (state.ribbon ?? '');
    isStrand ? renderStrand() : renderRibbon();
  }

  function setNumber(n) {
    if (state.mode === 'strand') {
      state.strand = n;
      state.ribbon = n === null ? null : strandInfo(n).ribbon;
      state.selectedStrand = n;
    } else {
      state.ribbon = n;
      state.selectedStrand = n && state.selectedStrand >= (n - 1) * 12 + 1 && state.selectedStrand <= n * 12 ? state.selectedStrand : null;
    }
    render();
  }

  function switchMode(mode) {
    if (mode === state.mode) return;
    clearError();
    if (mode === 'ribbon' && state.strand !== null) {
      state.ribbon = strandInfo(state.strand).ribbon;
      state.selectedStrand = state.strand;
    }
    if (mode === 'strand' && state.ribbon !== null && (state.strand === null || strandInfo(state.strand).ribbon !== state.ribbon)) {
      state.strand = ribbonInfo(state.ribbon).first;
      state.selectedStrand = state.strand;
    }
    state.mode = mode;
    render();
  }

  function step(amount) {
    clearError();
    const max = state.mode === 'strand' ? MAX_STRAND : MAX_RIBBON;
    const raw = els.numberInput.value.trim();
    if (raw && parseNumber(raw, max) === null) return showError(`Enter a whole ${state.mode} number from 1 to ${max}.`);
    const current = state.mode === 'strand' ? state.strand : state.ribbon;
    const next = Math.min(max, Math.max(1, (current ?? (amount > 0 ? 0 : 2)) + amount));
    setNumber(next);
  }

  function buildChart() {
    els.chartHead.insertAdjacentHTML('beforeend', COLORS.map(c => `<th scope="col" class="color-heading" style="--fiber:${c.hex}"><span>${c.name.toUpperCase()}</span><small>POSITION ${COLORS.indexOf(c) + 1}</small></th>`).join(''));
    const rows = Array.from({ length: MAX_RIBBON }, (_, i) => {
      const r = i + 1;
      const data = ribbonInfo(r);
      const cells = COLORS.map((c, j) => `<td class="fiber-cell" data-strand="${data.first + j}" style="--fiber:${c.hex};--label-color:${colorText(c)}" title="Strand ${data.first + j}: ${c.name}, ribbon ${r} ${data.color.name}">${data.first + j}</td>`).join('');
      return `<tr data-ribbon="${r}"><th scope="row" class="frozen ribbon-heading" style="--ribbon:${data.color.hex}"><b>${r}</b><i></i>${data.color.name}</th>${cells}</tr>`;
    }).join('');
    els.chartBody.innerHTML = rows;
  }

  function chartSelect(strand, ribbon, scroll = true) {
    const data = strand ? strandInfo(strand) : ribbonInfo(ribbon);
    const targetRibbon = strand ? data.ribbon : ribbon;
    const row = els.chartBody.querySelector(`tr[data-ribbon="${targetRibbon}"]`);
    els.chartBody.querySelectorAll('.is-selected').forEach(el => el.classList.remove('is-selected'));
    row.classList.add('is-selected');
    let cell;
    if (strand) {
      cell = row.querySelector(`[data-strand="${strand}"]`);
      cell.classList.add('is-selected');
      els.chartResult.style.setProperty('--result-color', colorText(data.color));
      els.chartResult.innerHTML = `<strong>${strand} ${escapeHTML(data.color.name)}</strong> · Position ${data.position} of 12 · Ribbon ${data.ribbon} <em>(${escapeHTML(data.ribbonColor.name)})</em>`;
      els.chartStrand.value = strand;
      els.chartRibbon.value = data.ribbon;
    } else {
      els.chartResult.style.setProperty('--result-color', colorText(data.color));
      els.chartResult.innerHTML = `<strong>Ribbon ${ribbon} ${escapeHTML(data.color.name)}</strong> · Strands ${data.first}–${data.last}`;
      els.chartRibbon.value = ribbon;
    }
    if (scroll) {
      const scroller = els.chartScroll;
      scroller.scrollTop = Math.max(0, row.offsetTop - 46);
      if (cell) scroller.scrollLeft = Math.max(0, cell.offsetLeft - 200);
    }
  }

  function openChart() {
    clearError(els.chartValidation);
    els.workspace.hidden = true;
    els.chartView.hidden = false;
    els.chartButton.setAttribute('aria-expanded', 'true');
    const selected = state.mode === 'strand' ? state.strand : state.selectedStrand;
    const r = state.ribbon;
    if (selected || r) chartSelect(selected, r);
    else { els.chartScroll.scrollTop = 0; els.chartScroll.scrollLeft = 0; }
    els.chartBack.focus();
  }
  function closeChart() {
    els.chartView.hidden = true;
    els.workspace.hidden = false;
    els.chartButton.setAttribute('aria-expanded', 'false');
    els.chartButton.focus();
  }

  els.numberInput.addEventListener('input', () => {
    clearError();
    const raw = els.numberInput.value.trim();
    if (!raw) { setNumber(null); return; }
    const max = state.mode === 'strand' ? MAX_STRAND : MAX_RIBBON;
    const n = parseNumber(raw, max);
    if (n === null) {
      // Keep the typed value visible, while clearing any previous result.
      const typed = els.numberInput.value;
      setNumber(null);
      els.numberInput.value = typed;
      showError(`Enter a whole ${state.mode} number from 1 to ${max}.`);
    } else setNumber(n);
  });
  els.strandTab.addEventListener('click', () => switchMode('strand'));
  els.ribbonTab.addEventListener('click', () => switchMode('ribbon'));
  els.decrement.addEventListener('click', () => step(-1));
  els.increment.addEventListener('click', () => step(1));
  els.previous.addEventListener('click', () => step(-1));
  els.next.addEventListener('click', () => step(1));
  els.mapContent.addEventListener('click', event => {
    const strand = event.target.closest('[data-strand]');
    const ribbon = event.target.closest('[data-ribbon]');
    if (strand) {
      const n = Number(strand.dataset.strand);
      if (state.mode === 'ribbon') { state.selectedStrand = n; state.strand = n; render(); }
      else setNumber(n);
    } else if (ribbon) setNumber(Number(ribbon.dataset.ribbon));
  });
  els.mapContent.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      const target = event.target.closest('g[data-strand]');
      if (target) { event.preventDefault(); setNumber(Number(target.dataset.strand)); }
    }
  });
  els.chartButton.addEventListener('click', openChart);
  els.chartBack.addEventListener('click', closeChart);
  els.chartStrandForm.addEventListener('submit', event => {
    event.preventDefault(); clearError(els.chartValidation);
    const n = parseNumber(els.chartStrand.value, MAX_STRAND);
    if (n === null) return showError('Enter a strand from 1 to 864.', els.chartValidation);
    chartSelect(n, null);
  });
  els.chartRibbonForm.addEventListener('submit', event => {
    event.preventDefault(); clearError(els.chartValidation);
    const n = parseNumber(els.chartRibbon.value, MAX_RIBBON);
    if (n === null) return showError('Enter a ribbon from 1 to 72.', els.chartValidation);
    chartSelect(null, n);
  });
  els.chartBody.addEventListener('click', event => {
    const cell = event.target.closest('td[data-strand]');
    const row = event.target.closest('tr[data-ribbon]');
    if (cell) chartSelect(Number(cell.dataset.strand), null, false);
    else if (row) chartSelect(null, Number(row.dataset.ribbon), false);
  });

  const params = new URLSearchParams(location.search);
  els.lensBack.hidden = params.get('from') !== 'lens';
  const initial = parseNumber(params.get('strand') || '', MAX_STRAND);
  if (initial) {
    state.strand = initial; state.ribbon = strandInfo(initial).ribbon; state.selectedStrand = initial;
  }
  buildChart(); render();
  if (!params.has('from') && 'serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
})();
