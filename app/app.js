/* Application lifecycle, hash navigation, and user interactions. No remote services. */
(() => {
  const D = RTData, V = RTViews;
  const state = { route: 'overview', month: '2026-11', category: 'all', kind: 'all', search: '', sort: 'date', donutMode: 'expenses', guideCategory: 'all', calculator: { income: 6800, needs: 50, wants: 30 } };
  const main = document.querySelector('#main');
  const editor = document.querySelector('#editor');
  const titles = { overview: 'Overview', budget: 'Monthly budget', expenses: 'Expenses', goals: 'Savings goals', guides: 'Tips & guides' };
  let toastTimer;
  function notify(message) {
    const toast = document.querySelector('#toast');
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), 3600);
  }
  function render() {
    main.innerHTML = V[state.route](state);
    main.dataset.view = state.route;
    document.title = `${titles[state.route]} · ${D.labels[state.month]} — RUMAH TANGGA`;
    document.querySelectorAll('[data-route]').forEach(a => {
      const active = a.dataset.route === state.route;
      a.classList.toggle('active', active);
      if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    updateCalculator();
  }
  function route() {
    if (location.hash === '#main') { main.focus(); return; }
    const key = location.hash.replace(/^#\/?/, '') || 'overview';
    state.route = Object.hasOwn(titles, key) ? key : 'overview';
    if (!location.hash || !Object.hasOwn(titles, key)) history.replaceState(null, '', '#/');
    if (editor.open) editor.close();
    render();
    window.scrollTo(0, 0);
  }
  function setMonth(key) {
    if (!D.order.includes(key)) return;
    state.month = key;
    render();
  }
  function openEditor(kind, id) {
    editor.classList.remove('article-dialog');
    editor.innerHTML = V.dialog(state, kind, id);
    editor.showModal();
    const first = editor.querySelector('input');
    if (first) first.focus();
  }
  function updateCalculator() {
    if (!document.querySelector('.calculator')) return;
    const c = state.calculator, shares = { needs: c.needs, wants: c.wants, savings: 100 - c.needs - c.wants };
    Object.entries(shares).forEach(([key, percent]) => {
      document.querySelector(`[data-calc-percent="${key}"]`).textContent = `${percent}%`;
      document.querySelector(`[data-calc-amount="${key}"]`).textContent = D.money(D.round(c.income * percent / 100));
      document.querySelector(`[data-allocation="${key}"]`).style.width = `${percent}%`;
      const slider = document.querySelector(`#calc-${key}`);
      if (slider) { slider.value = percent; slider.setAttribute('aria-valuetext', `${percent} percent, ${D.money(D.round(c.income * percent / 100))}`); }
    });
    const difference = D.round(c.income * c.needs / 100 - D.totals(state.month).needs);
    document.querySelector('#calc-feedback').textContent = c.income === 0 ? 'Enter take-home income to explore the split.' : `${D.shortLabels[state.month]} essentials: ${D.money(D.totals(state.month).needs)}. That’s ${D.money(Math.abs(difference))} ${difference >= 0 ? 'below' : 'above'} this needs allowance.`;
  }
  function updateLedger() {
    const list = V.filteredExpenses(state);
    document.querySelector('#transaction-rows').innerHTML = V.transactionRows(state);
    document.querySelector('#ledger-count').textContent = `${list.length} ${list.length === 1 ? 'expense' : 'expenses'} in this view`;
    document.querySelector('#ledger-sum').textContent = D.money(D.sum(list.map(x => x.amount)), true);
  }
  function clearFilters() { state.category = 'all'; state.kind = 'all'; state.search = ''; render(); }
  function exportExpenses() {
    const quote = value => `"${String(value).replace(/^[=+@-]/, "'$&").replace(/"/g, '""')}"`;
    const rows = [['Date', 'Description', 'Category', 'Amount (USD)', 'Note'], ...V.filteredExpenses(state).map(x => [x.date, x.name, D.category(x.category).name, x.amount.toFixed(2), x.note])];
    const blob = new Blob([rows.map(row => row.map(quote).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = `alvarez-expenses-${state.month}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('Your current ledger view has been exported.');
  }
  document.addEventListener('click', event => {
    const categoryLink = event.target.closest('[data-go-category]');
    if (categoryLink) {
      state.category = categoryLink.dataset.goCategory; state.kind = 'all'; state.search = '';
      if (state.route === 'expenses') render();
    }
    const monthBar = event.target.closest('[data-chart-month]');
    if (monthBar) setMonth(monthBar.dataset.chartMonth);
    const kind = event.target.closest('[data-kind]');
    if (kind) { state.kind = kind.dataset.kind; render(); }
    const guideCategory = event.target.closest('[data-guide-category]');
    if (guideCategory) { state.guideCategory = guideCategory.dataset.guideCategory; render(); }
    const guide = event.target.closest('[data-guide]');
    if (guide) { editor.innerHTML = V.article(guide.dataset.guide); editor.classList.add('article-dialog'); editor.showModal(); }
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const id = button.dataset.id;
    switch (button.dataset.action) {
      case 'month-prev': setMonth(D.order[D.order.indexOf(state.month) - 1]); break;
      case 'month-next': setMonth(D.order[D.order.indexOf(state.month) + 1]); break;
      case 'add-expense': openEditor('expense'); break;
      case 'edit-expense': openEditor('expense', id); break;
      case 'delete-expense': openEditor('delete', id); break;
      case 'edit-income': openEditor('income'); break;
      case 'edit-budget': openEditor('budget'); break;
      case 'add-goal': openEditor('goal'); break;
      case 'edit-goal': openEditor('goal', id); break;
      case 'contribute': openEditor('contribution', id); break;
      case 'close-dialog': editor.close(); break;
      case 'clear-filters': clearFilters(); break;
      case 'export-expenses': exportExpenses(); break;
      case 'calc-use-income': state.calculator.income = D.totals(state.month).income; document.querySelector('#calc-income').value = state.calculator.income; updateCalculator(); break;
      case 'calc-reset': state.calculator.needs = 50; state.calculator.wants = 30; updateCalculator(); break;
    }
  });
  document.addEventListener('keydown', event => {
    const bar = event.target.closest('[data-chart-month]');
    if (bar && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); setMonth(bar.dataset.chartMonth); }
  });
  document.addEventListener('change', event => {
    const control = event.target;
    if (control.id === 'month-select') setMonth(control.value);
    if (control.id === 'donut-mode') { state.donutMode = control.value; render(); }
    if (control.id === 'category-filter') { state.category = control.value; updateLedger(); }
    if (control.id === 'expense-sort') { state.sort = control.value; updateLedger(); }
  });
  document.addEventListener('input', event => {
    const control = event.target;
    if (control.id === 'expense-search') { state.search = control.value; updateLedger(); }
    if (control.id === 'calc-income') { state.calculator.income = Math.max(0, Math.min(1000000, Number(control.value) || 0)); updateCalculator(); }
    if (control.dataset.calcSlider) {
      const key = control.dataset.calcSlider, other = key === 'needs' ? 'wants' : 'needs';
      state.calculator[key] = Number(control.value);
      state.calculator[other] = Math.min(state.calculator[other], 100 - state.calculator[key]);
      updateCalculator();
    }
  });
  editor.addEventListener('click', event => { if (event.target === editor) { const r = editor.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) editor.close(); } });
  document.addEventListener('submit', event => {
    if (event.target.id !== 'editor-form') return;
    event.preventDefault();
    const form = event.target, f = new FormData(form), id = form.dataset.id || undefined, kind = form.dataset.kind;
    const number = key => Number(f.get(key));
    try {
      let message = 'Your household plan has been updated.';
      if (kind === 'expense') { D.saveExpense(state.month, { name: f.get('name'), category: f.get('category'), date: f.get('date'), amount: number('amount'), note: f.get('note').trim() }, id); message = id ? 'Expense updated. Your totals are in sync.' : 'Expense added. Your totals are in sync.'; }
      if (kind === 'delete') { D.removeExpense(state.month, id); message = 'Expense removed and monthly totals updated.'; }
      if (kind === 'income') D.months[state.month].incomes.forEach((i, n) => { i.amount = D.round(number(`income${n}`)); });
      if (kind === 'budget') { D.categories.forEach(c => { D.months[state.month].budgets[c.id] = D.round(number(c.id)); }); D.months[state.month].savingsPlan = D.round(number('savingsPlan')); }
      if (kind === 'contribution') { D.contribute(state.month, id, number('amount')); message = 'A little closer. Your savings contribution is recorded.'; }
      if (kind === 'goal') { D.saveGoal({ label: f.get('label').trim(), target: number('target'), base: number('base'), deadline: f.get('deadline') }, id); message = id ? 'Your goal has been updated.' : 'A new goal, and something to look forward to.'; }
      editor.close(); render(); notify(message);
    } catch (error) { document.querySelector('#form-error').textContent = error.message; }
  });
  window.addEventListener('hashchange', route);
  route();
})();
