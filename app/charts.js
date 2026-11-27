/* Original SVG charts and the small visual vocabulary shared by the views. */
window.RTCharts = (() => {
  const paths = {
    home: '<path d="m3 10 9-7 9 7v10H3Z"/><path d="M9 20v-7h6v7"/>',
    basket: '<path d="m4 9 2 11h12l2-11Z"/><path d="m8 9 4-6 4 6M9 13v3m6-3v3M3 9h18"/>',
    bolt: '<path d="m13 2-9 12h7l-1 8 10-13h-7Z"/>',
    car: '<path d="m5 9 2-5h10l2 5M3 10h18v8H3Zm3 8v3m12-3v3M6 13h2m8 0h2"/>',
    heart: '<path d="M20 5c-3-3-7-1-8 2-1-3-5-5-8-2-5 5 4 12 8 15 4-3 13-10 8-15Z"/>',
    cup: '<path d="M4 8h13v7a6 6 0 0 1-12 0V8Zm13 1h2a3 3 0 0 1 0 6h-2M3 22h16M8 2v2m5-2v2"/>',
    bag: '<path d="M4 7h16l-1 14H5ZM8 8V6a4 4 0 0 1 8 0v2"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
    arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chevron: '<path d="m9 5 7 7-7 7"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 2v6m10-6v6M3 11h18m-13 4h2m4 0h2"/>',
    income: '<path d="M4 9V4h16v16H4v-5m-2-3h12m-4-4 4 4-4 4"/>',
    wallet: '<path d="M20 8H5a3 3 0 0 1 0-6h13v6M3 5v16h18V8M15 12h6v5h-6Z"/>',
    sprout: '<path d="M12 21V10m0 4C4 14 3 6 3 6c8 0 9 8 9 8Zm0-4c7 0 9-8 9-8-8 0-9 8-9 8Z"/>',
    shield: '<path d="m12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6Z"/><path d="m8 12 3 3 5-6"/>',
    spark: '<path d="m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"/>',
    edit: '<path d="m15 4 5 5M4 20l1-6L16 3a2 2 0 0 1 5 5L10 19Zm0 0 6-1"/>',
    trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
    check: '<path d="m5 12 5 5L20 7"/>',
    book: '<path d="M12 5C9 2 5 2 2 3v16c4-1 7-1 10 2 3-3 6-3 10-2V3c-3-1-7-1-10 2Zm0 0v16"/>',
    search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
    down: '<path d="M12 3v18m-6-6 6 6 6-6"/>'
  };
  function icon(name, size = 20) {
    return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.spark}</svg>`;
  }
  function donut(items, amount, caption = 'total spent') {
    const { money, escape } = RTData;
    const total = items.reduce((n, item) => n + item.value, 0);
    const length = 2 * Math.PI * 70;
    let offset = 0;
    const segments = items.filter(i => i.value > 0).map(item => {
      const part = item.value / total * length;
      const svg = `<circle cx="100" cy="100" r="70" fill="none" stroke="${item.color}" stroke-width="23" stroke-dasharray="${Math.max(0, part - 2.8).toFixed(4)} ${(length - Math.max(0, part - 2.8)).toFixed(4)}" stroke-dashoffset="${(-offset).toFixed(4)}" transform="rotate(-90 100 100)"><title>${escape(item.name)}: ${money(item.value)}</title></circle>`;
      offset += part;
      return svg;
    }).join('');
    return `<svg class="donut-chart" viewBox="0 0 200 200" role="img" aria-label="Spending breakdown, ${escape(items.map(i => `${i.name}: ${money(i.value)}`).join('; '))}"><circle cx="100" cy="100" r="70" fill="none" stroke="#e9ebdf" stroke-width="23"/>${segments}<text x="100" y="98" text-anchor="middle" class="donut-value">${money(amount)}</text><text x="100" y="119" text-anchor="middle" class="donut-caption">${escape(caption)}</text></svg>`;
  }
  function trend(selected) {
    const { order, totals, shortLabels, money } = RTData;
    const max = Math.max(8000, ...order.map(m => totals(m).income));
    const top = Math.ceil(max / 2000) * 2000;
    const floor = 148;
    const scale = n => n / top * 126;
    let svg = '';
    for (let i = 0; i <= 4; i++) {
      const y = floor - i * 31.5;
      svg += `<line x1="44" y1="${y}" x2="488" y2="${y}" stroke="#e7e9df" stroke-dasharray="3 4"/><text x="33" y="${y + 4}" text-anchor="end" class="axis-label">${i === 0 ? '$0' : `$${top / 4 * i / 1000}k`}</text>`;
    }
    order.forEach((key, i) => {
      const t = totals(key), x = 96 + i * 147;
      svg += `<g class="chart-month" data-chart-month="${key}" role="button" tabindex="0" aria-label="View ${RTData.labels[key]}"${key === selected ? ' aria-pressed="true"' : ' aria-pressed="false"'}><rect x="${x - 23}" y="12" width="111" height="161" rx="8" fill="${key === selected ? '#f3f2e8' : 'transparent'}"/>`;
      [[t.income, '#244d3f'], [t.spent, '#d3a653'], [t.saved, '#a8bb92']].forEach(([value, color], j) => {
        const h = Math.max(value > 0 ? 2 : 0, scale(value));
        svg += `<rect x="${x + j * 24}" y="${floor - h}" width="17" height="${h}" rx="3" fill="${color}"><title>${['Income', 'Expenses', 'Savings'][j]}: ${money(value)}</title></rect>`;
      });
      svg += `<text x="${x + 32}" y="168" text-anchor="middle" class="axis-label ${key === selected ? 'selected-axis' : ''}">${shortLabels[key]}</text></g>`;
    });
    return `<svg class="trend-chart" viewBox="0 0 510 181" role="group" aria-label="Monthly income, spending and savings from September to November 2026. Select a month to explore it.">${svg}</svg>`;
  }
  function ring(percent, color) {
    const value = Math.min(100, Math.max(0, percent));
    const label = Math.round(RTData.round(percent));
    return `<svg class="goal-ring" viewBox="0 0 90 90" role="img" aria-label="${label} percent of goal saved"><circle cx="45" cy="45" r="35" fill="none" stroke="#e9ebdf" stroke-width="7"/><circle cx="45" cy="45" r="35" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${value * 2.1991} 219.911" transform="rotate(-90 45 45)"/><text x="45" y="50" text-anchor="middle">${label}%</text></svg>`;
  }
  function progress(value, max, color = '#789477') {
    const percent = max > 0 ? Math.min(value / max * 100, 100) : value > 0 ? 100 : 0;
    return `<span class="progress-track" role="meter" aria-label="Budget used" aria-valuemin="0" aria-valuemax="${Math.max(max, value, 1)}" aria-valuenow="${value}"><span style="width:${percent}%;background:${value > max ? '#b47b3d' : color}"></span></span>`;
  }
  return { icon, donut, trend, ring, progress };
})();
