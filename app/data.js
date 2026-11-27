/* Fixed example records, money calculations, and in-memory household mutations. */
window.RTData = (() => {
  const categories = [
    { id: 'housing', name: 'Housing', kind: 'needs', color: '#244d3f', icon: 'home' },
    { id: 'groceries', name: 'Groceries', kind: 'needs', color: '#789477', icon: 'basket' },
    { id: 'utilities', name: 'Utilities', kind: 'needs', color: '#b3bfa0', icon: 'bolt' },
    { id: 'transport', name: 'Transport', kind: 'needs', color: '#d6b66a', icon: 'car' },
    { id: 'health', name: 'Health', kind: 'needs', color: '#a7b7af', icon: 'heart' },
    { id: 'dining', name: 'Dining out', kind: 'wants', color: '#c78f43', icon: 'cup' },
    { id: 'shopping', name: 'Shopping', kind: 'wants', color: '#a98e70', icon: 'bag' },
    { id: 'leisure', name: 'Leisure', kind: 'wants', color: '#c8cbb8', icon: 'sun' }
  ];
  const order = ['2026-09', '2026-10', '2026-11'];
  const labels = { '2026-09': 'September 2026', '2026-10': 'October 2026', '2026-11': 'November 2026' };
  const shortLabels = { '2026-09': 'Sep', '2026-10': 'Oct', '2026-11': 'Nov' };
  const seed = {
    '2026-09': {
      incomes: [{ name: 'Sofia · take-home pay', amount: 3600 }, { name: 'Mateo · take-home pay', amount: 2800 }],
      budgets: { housing: 1950, groceries: 800, utilities: 330, transport: 450, health: 200, dining: 350, shopping: 350, leisure: 200 },
      savingsPlan: 1280, savings: { emergency: 500, holiday: 250, home: 200 },
      records: [
        [1, 'Oak Street apartment', 'housing', 1850], [2, 'Home insurance', 'housing', 100],
        [3, 'Neighborhood market', 'groceries', 205], [10, 'Weekly grocery shop', 'groceries', 198], [17, 'Weekly grocery shop', 'groceries', 212], [24, 'Weekly grocery shop', 'groceries', 195],
        [5, 'Electricity & water', 'utilities', 197], [6, 'Internet & mobile', 'utilities', 118],
        [8, 'Car payment', 'transport', 280], [22, 'Fuel & transit', 'transport', 160],
        [7, 'Health insurance', 'health', 140], [19, 'Family pharmacy', 'health', 55],
        [12, 'Family meals out', 'dining', 240], [26, 'Coffee & takeout', 'dining', 152],
        [15, 'School supplies', 'shopping', 220], [21, 'Home essentials', 'shopping', 150],
        [4, 'Family subscriptions', 'leisure', 30], [27, 'Weekend activities', 'leisure', 150]
      ]
    },
    '2026-10': {
      incomes: [{ name: 'Sofia · take-home pay', amount: 3700 }, { name: 'Mateo · take-home pay', amount: 2900 }],
      budgets: { housing: 1950, groceries: 780, utilities: 320, transport: 430, health: 190, dining: 330, shopping: 330, leisure: 200 },
      savingsPlan: 1320, savings: { emergency: 550, holiday: 280, home: 300 },
      records: [
        [1, 'Oak Street apartment', 'housing', 1850], [2, 'Home insurance', 'housing', 100],
        [3, 'Neighborhood market', 'groceries', 192], [10, 'Weekly grocery shop', 'groceries', 203], [17, 'Weekly grocery shop', 'groceries', 185], [24, 'Weekly grocery shop', 'groceries', 205],
        [5, 'Electricity & water', 'utilities', 186], [6, 'Internet & mobile', 'utilities', 118],
        [8, 'Car payment', 'transport', 280], [22, 'Fuel & transit', 'transport', 115],
        [7, 'Health insurance', 'health', 140], [19, 'Family pharmacy', 'health', 40],
        [12, 'Family meals out', 'dining', 225], [26, 'Coffee & takeout', 'dining', 150],
        [15, 'Autumn clothes', 'shopping', 215], [21, 'Home essentials', 'shopping', 150],
        [4, 'Family subscriptions', 'leisure', 27], [27, 'Pumpkin patch & movies', 'leisure', 145]
      ]
    },
    '2026-11': {
      incomes: [{ name: 'Sofia · take-home pay', amount: 3800 }, { name: 'Mateo · take-home pay', amount: 3000 }],
      budgets: { housing: 1950, groceries: 750, utilities: 320, transport: 450, health: 180, dining: 300, shopping: 300, leisure: 200 },
      savingsPlan: 1360, savings: { emergency: 650, holiday: 320, home: 390 },
      records: [
        [1, 'Oak Street apartment', 'housing', 1850], [2, 'Home insurance', 'housing', 100],
        [3, 'Neighborhood market', 'groceries', 143.25], [8, 'Weekly grocery shop', 'groceries', 162.08], [15, 'Weekly grocery shop', 'groceries', 131.75], [21, 'Weekly grocery shop', 'groceries', 145.32], [26, 'Thanksgiving groceries', 'groceries', 150],
        [5, 'Electricity', 'utilities', 120.40], [6, 'Home internet', 'utilities', 65], [9, 'Water bill', 'utilities', 48.20], [12, 'Mobile plan', 'utilities', 53],
        [8, 'Car payment', 'transport', 280], [17, 'Neighborhood fuel stop', 'transport', 82.50], [3, 'Metro passes', 'transport', 50],
        [7, 'Health insurance', 'health', 140], [19, 'Family pharmacy', 'health', 25],
        [6, 'Friday family dinner', 'dining', 86.50], [10, 'Workday lunches', 'dining', 42], [14, 'Friday takeout', 'dining', 64], [22, 'Sunday brunch', 'dining', 74], [25, 'Coffee with friends', 'dining', 60],
        [13, 'Winter clothes', 'shopping', 154], [23, 'Home essentials', 'shopping', 160],
        [4, 'Family subscriptions', 'leisure', 26], [16, 'Museum afternoon', 'leisure', 65], [24, 'Family movie night', 'leisure', 50]
      ]
    }
  };
  const months = Object.fromEntries(order.map(key => {
    const month = structuredClone(seed[key]);
    month.expenses = month.records.map(([day, name, category, amount], i) => ({ id: `${key}-${i + 1}`, date: `${key}-${String(day).padStart(2, '0')}`, name, category, amount, note: '' }));
    delete month.records;
    return [key, month];
  }));
  const goals = [
    { id: 'emergency', name: 'A little peace of mind', label: 'Emergency fund', target: 10000, base: 4050, deadline: '2027-06', icon: 'shield', color: '#244d3f', description: 'A cushion for the things life doesn’t put on the calendar.' },
    { id: 'holiday', name: 'Memories, not miles', label: 'Family vacation', target: 3000, base: 600, deadline: '2027-05', icon: 'sun', color: '#c78f43', description: 'A week away, a slower pace, and a few new family stories.' },
    { id: 'home', name: 'Home, a little warmer', label: 'Home refresh', target: 2000, base: 360, deadline: '2027-03', icon: 'home', color: '#789477', description: 'Fresh paint, a reading corner, and space to feel at home.' }
  ];
  let nextId = 100;
  const round = n => Math.round((n + Number.EPSILON) * 100) / 100;
  const sum = items => round(items.reduce((a, n) => a + n, 0));
  const money = (n, cents = false) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: cents || !Number.isInteger(n) ? 2 : 0, maximumFractionDigits: 2 }).format(n);
  const category = id => categories.find(c => c.id === id);
  function totals(key) {
    const month = months[key];
    const income = sum(month.incomes.map(i => i.amount));
    const spent = sum(month.expenses.map(e => e.amount));
    const saved = sum(Object.values(month.savings));
    const budget = sum(Object.values(month.budgets));
    const byCategory = Object.fromEntries(categories.map(c => [c.id, sum(month.expenses.filter(e => e.category === c.id).map(e => e.amount))]));
    return { income, spent, saved, budget, left: round(income - spent - saved), byCategory,
      needs: sum(categories.filter(c => c.kind === 'needs').map(c => byCategory[c.id])),
      wants: sum(categories.filter(c => c.kind === 'wants').map(c => byCategory[c.id])) };
  }
  function goalSaved(goal, key) {
    return sum([goal.base, ...order.filter(m => m <= key).map(m => months[m].savings[goal.id] || 0)]);
  }
  function saveExpense(key, record, id) {
    if (!category(record.category) || !record.date.startsWith(`${key}-`) || !record.name.trim() || !Number.isFinite(record.amount) || record.amount <= 0) throw new Error('Please enter a description, a valid category, and a positive amount for this month.');
    const expense = { ...record, name: record.name.trim(), amount: round(record.amount), id: id || `added-${nextId++}` };
    if (id) months[key].expenses = months[key].expenses.map(e => e.id === id ? expense : e);
    else months[key].expenses.push(expense);
    return expense;
  }
  function removeExpense(key, id) { months[key].expenses = months[key].expenses.filter(e => e.id !== id); }
  function contribute(key, id, amount) {
    const value = round(amount);
    if (!Number.isFinite(value) || value <= 0 || value > totals(key).left) throw new Error('Choose a positive amount within the money left this month.');
    months[key].savings[id] = round((months[key].savings[id] || 0) + value);
  }
  function saveGoal(values, id) {
    if (!values.label.trim() || !Number.isFinite(values.target) || values.target <= 0 || !Number.isFinite(values.base) || values.base < 0) throw new Error('Give your goal a name, a positive target, and a valid starting balance.');
    if (id) Object.assign(goals.find(g => g.id === id), values);
    else goals.push({ ...values, id: `goal-${nextId++}`, name: 'Something worth saving for', description: 'A new chapter in your household plan.', icon: 'spark', color: '#789477' });
  }
  const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  return { categories, order, labels, shortLabels, months, goals, round, sum, money, category, totals, goalSaved, saveExpense, removeExpense, contribute, saveGoal, escape };
})();
