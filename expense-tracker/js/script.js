(() => {
  'use strict';

  const STORAGE_KEY = 'pocketwise.transactions.v1';
  const SETTINGS_KEY = 'pocketwise.settings.v1';
  const SAMPLE_INCOME_V2_KEY = 'pocketwise.sample-income.v2';
  const categories = [
    { name: 'Housing', type: 'expense', icon: 'bi-house-door', color: '#7658c9' },
    { name: 'Groceries', type: 'expense', icon: 'bi-basket2', color: '#43a986' },
    { name: 'Dining', type: 'expense', icon: 'bi-cup-hot', color: '#ed9b52' },
    { name: 'Transport', type: 'expense', icon: 'bi-car-front', color: '#5e9dd0' },
    { name: 'Utilities', type: 'expense', icon: 'bi-lightning-charge', color: '#df706a' },
    { name: 'Health', type: 'expense', icon: 'bi-heart-pulse', color: '#d46b9a' },
    { name: 'Shopping', type: 'expense', icon: 'bi-bag', color: '#8972c9' },
    { name: 'Entertainment', type: 'expense', icon: 'bi-ticket-perforated', color: '#4ca8b1' },
    { name: 'Other', type: 'expense', icon: 'bi-three-dots', color: '#92909e' },
    { name: 'Salary', type: 'income', icon: 'bi-briefcase', color: '#43a986' },
    { name: 'Freelance', type: 'income', icon: 'bi-laptop', color: '#5e9dd0' },
    { name: 'Investment', type: 'income', icon: 'bi-graph-up-arrow', color: '#ed9b52' },
    { name: 'Other income', type: 'income', icon: 'bi-plus-circle', color: '#8972c9' }
  ];
  const palette = ['#7658c9', '#43a986', '#ed9b52', '#5e9dd0', '#df706a', '#d46b9a', '#8972c9', '#4ca8b1', '#92909e'];
  const pageLabels = {
    dashboard: 'Overview',
    transactions: 'Transactions',
    'add-transaction': 'Add transaction',
    reports: 'Reports',
    settings: 'Settings'
  };
  const els = {};
  let transactions = [];
  let settings = { currency: 'USD', theme: 'light' };
  let expenseChart;
  let comparisonChart;
  let categoryChart;
  let pendingConfirmation;
  let editingTransaction = false;

  function byId(id) {
    return document.getElementById(id);
  }

  function localDateString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function monthString(date = new Date()) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  }

  function dateInPastMonths(monthOffset, day) {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - monthOffset);
    date.setDate(Math.min(day, new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()));
    return localDateString(date);
  }

  function createSampleTransactions() {
    const seed = [
      ['Salary', 4400, 'income', 'Salary', 0, 1, 'Monthly salary'],
      ['Rent', 1450, 'expense', 'Housing', 0, 2, 'Monthly apartment rent'],
      ['Freelance project', 700, 'income', 'Freelance', 0, 4, 'Brand design project'],
      ['Groceries', 86.42, 'expense', 'Groceries', 0, 7, 'Weekly market shop'],
      ['Electric bill', 74.18, 'expense', 'Utilities', 0, 8, 'Monthly electricity'],
      ['Coffee with Maya', 18.5, 'expense', 'Dining', 0, 9, 'Catch-up downtown'],
      ['Transit pass', 64, 'expense', 'Transport', 0, 10, 'Monthly transit card'],
      ['Streaming subscription', 15.99, 'expense', 'Entertainment', 0, 11, 'Monthly subscription'],
      ['Salary', 4400, 'income', 'Salary', 1, 1, 'Monthly salary'],
      ['Rent', 1450, 'expense', 'Housing', 1, 2, 'Monthly apartment rent'],
      ['Grocery store', 112.76, 'expense', 'Groceries', 1, 5, 'Household groceries'],
      ['Dinner out', 54.2, 'expense', 'Dining', 1, 12, 'Dinner with friends'],
      ['Salary', 4400, 'income', 'Salary', 2, 1, 'Monthly salary'],
      ['Weekend train', 48.5, 'expense', 'Transport', 2, 6, 'Day trip'],
      ['New running shoes', 94.99, 'expense', 'Shopping', 2, 15, 'Running shoes'],
      ['Salary', 4400, 'income', 'Salary', 3, 1, 'Monthly salary'],
      ['Health checkup', 120, 'expense', 'Health', 3, 8, 'Annual checkup'],
      ['Salary', 4400, 'income', 'Salary', 4, 1, 'Monthly salary'],
      ['Freelance project', 550, 'income', 'Freelance', 4, 17, 'Editorial illustration'],
      ['Home supplies', 67.35, 'expense', 'Shopping', 4, 11, 'Kitchen essentials'],
      ['Salary', 4400, 'income', 'Salary', 5, 1, 'Monthly salary'],
      ['Water bill', 39.8, 'expense', 'Utilities', 5, 9, 'Quarterly water bill']
    ];
    return seed.map(([title, amount, type, category, monthsAgo, day, description], index) => ({
      id: `sample-${index + 1}`,
      title,
      amount,
      type,
      category,
      date: dateInPastMonths(monthsAgo, day),
      description
    }));
  }

  function readTransactions() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === null) {
        const samples = createSampleTransactions();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(samples));
        localStorage.setItem(SAMPLE_INCOME_V2_KEY, '1');
        return samples;
      }
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? migrateSampleIncome(parsed.filter(isValidTransaction)) : [];
    } catch (error) {
      console.warn('Could not read saved transactions.', error);
      return createSampleTransactions();
    }
  }

  function migrateSampleIncome(items) {
    if (localStorage.getItem(SAMPLE_INCOME_V2_KEY) === '1') return items;
    const increases = {
      'sample-1': [4200, 4400],
      'sample-3': [680, 700],
      'sample-9': [4200, 4400],
      'sample-13': [4200, 4400],
      'sample-16': [4200, 4400],
      'sample-18': [4200, 4400],
      'sample-19': [520, 550],
      'sample-21': [4200, 4400]
    };
    let changed = false;
    items.forEach((item) => {
      const increase = increases[item.id];
      if (increase && Number(item.amount) === increase[0] && item.type === 'income') {
        item.amount = increase[1];
        changed = true;
      }
    });
    localStorage.setItem(SAMPLE_INCOME_V2_KEY, '1');
    if (changed) localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    return items;
  }

  function isValidTransaction(item) {
    return item && typeof item.id === 'string' && typeof item.title === 'string' &&
      Number.isFinite(Number(item.amount)) && Number(item.amount) > 0 &&
      (item.type === 'income' || item.type === 'expense') &&
      typeof item.category === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date);
  }

  function readSettings() {
    try {
      const stored = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
      const allowedCurrencies = ['USD', 'CAD', 'EUR', 'GBP', 'AUD', 'JPY', 'INR'];
      return {
        currency: allowedCurrencies.includes(stored.currency) ? stored.currency : 'USD',
        theme: stored.theme === 'dark' ? 'dark' : 'light'
      };
    } catch (error) {
      return { currency: 'USD', theme: 'light' };
    }
  }

  function saveTransactions() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
      return true;
    } catch (error) {
      console.error('Could not save transactions.', error);
      showToast('Could not save data in this browser.', 'error');
      return false;
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (error) {
      showToast('Could not save your preferences.', 'error');
    }
  }

  function formatMoney(value, options = {}) {
    const digits = settings.currency === 'JPY' ? 0 : 2;
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: settings.currency,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
      ...options
    }).format(Number(value) || 0);
  }

  function currencySymbol() {
    const parts = new Intl.NumberFormat(undefined, { style: 'currency', currency: settings.currency }).formatToParts(0);
    return parts.find((part) => part.type === 'currency')?.value || settings.currency;
  }

  function formatDate(dateString, options = { month: 'short', day: 'numeric', year: 'numeric' }) {
    const [year, month, day] = dateString.split('-').map(Number);
    return new Intl.DateTimeFormat(undefined, options).format(new Date(year, month - 1, day));
  }

  function getMonthTransactions(month) {
    return transactions.filter((item) => item.date.startsWith(month));
  }

  function sumTransactions(items, type) {
    return items.reduce((sum, item) => sum + (item.type === type ? Number(item.amount) : 0), 0);
  }

  function getCategory(name) {
    return categories.find((category) => category.name === name) || categories.find((category) => category.name === 'Other');
  }

  function categoryMarkup(name) {
    const category = getCategory(name);
    return `<span class="category-cell"><span class="category-dot" style="--category-color:${category.color};background:${category.color}"></span>${escapeHtml(name)}</span>`;
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character]);
  }

  function transactionNameMarkup(item) {
    const category = getCategory(item.category);
    return `<div class="transaction-name-cell"><span class="transaction-glyph" style="color:${category.color};background:${category.color}20"><i class="bi ${category.icon}"></i></span><span class="transaction-copy"><strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(item.category)}</span></span></div>`;
  }

  function sortedTransactions(items = transactions) {
    return [...items].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  }

  function renderSummary() {
    const currentMonth = monthString();
    const monthTransactions = getMonthTransactions(currentMonth);
    const income = sumTransactions(monthTransactions, 'income');
    const expenses = sumTransactions(monthTransactions, 'expense');
    const allIncome = sumTransactions(transactions, 'income');
    const allExpenses = sumTransactions(transactions, 'expense');
    const savings = income - expenses;
    const savingsRate = income > 0 ? Math.round((savings / income) * 100) : 0;

    byId('totalBalance').textContent = formatMoney(allIncome - allExpenses);
    byId('totalIncome').textContent = formatMoney(income);
    byId('totalExpenses').textContent = formatMoney(expenses);
    byId('monthlySavings').textContent = formatMoney(savings);
    byId('savingsRate').textContent = `${savingsRate}% saved`;
    byId('incomePeriod').textContent = 'This month';
    byId('transactionCount').textContent = transactions.length;
    byId('dataSummary').textContent = `${transactions.length} transaction${transactions.length === 1 ? '' : 's'} stored locally`;
    byId('amountCurrencySymbol').textContent = currencySymbol();
  }

  function renderRecentTransactions() {
    const recent = sortedTransactions().slice(0, 5);
    const body = byId('recentTransactions');
    body.innerHTML = recent.map((item) => `<tr><td>${transactionNameMarkup(item)}</td><td>${categoryMarkup(item.category)}</td><td>${formatDate(item.date)}</td><td class="text-end ${item.type === 'income' ? 'amount-positive' : 'amount-negative'}">${item.type === 'income' ? '+' : '-'}${formatMoney(item.amount)}</td></tr>`).join('');
    byId('recentEmpty').classList.toggle('d-none', recent.length > 0);
    body.closest('.table-responsive').classList.toggle('d-none', recent.length === 0);
  }

  function getFilteredTransactions() {
    const query = byId('transactionSearch').value.trim().toLowerCase();
    const category = byId('categoryFilter').value;
    const type = byId('typeFilter').value;
    const from = byId('dateFromFilter').value;
    const to = byId('dateToFilter').value;
    return sortedTransactions().filter((item) => {
      const matchesQuery = !query || [item.title, item.category, item.description].some((value) => String(value || '').toLowerCase().includes(query));
      return matchesQuery && (!category || item.category === category) && (!type || item.type === type) &&
        (!from || item.date >= from) && (!to || item.date <= to);
    });
  }

  function renderTransactions() {
    const filtered = getFilteredTransactions();
    const body = byId('transactionsTableBody');
    body.innerHTML = filtered.map((item) => `<tr>
      <td>${transactionNameMarkup(item)}</td>
      <td>${categoryMarkup(item.category)}</td>
      <td>${formatDate(item.date)}</td>
      <td><span class="transaction-description" title="${escapeHtml(item.description || '')}">${escapeHtml(item.description || '—')}</span></td>
      <td><span class="type-pill ${item.type}"><i class="bi ${item.type === 'income' ? 'bi-arrow-down-left' : 'bi-arrow-up-right'}"></i>${item.type === 'income' ? 'Income' : 'Expense'}</span></td>
      <td class="text-end ${item.type === 'income' ? 'amount-positive' : 'amount-negative'}">${item.type === 'income' ? '+' : '-'}${formatMoney(item.amount)}</td>
      <td><div class="row-actions"><button class="row-action" type="button" data-action="edit" data-id="${escapeHtml(item.id)}" aria-label="Edit ${escapeHtml(item.title)}" title="Edit"><i class="bi bi-pencil"></i></button><button class="row-action delete" type="button" data-action="delete" data-id="${escapeHtml(item.id)}" aria-label="Delete ${escapeHtml(item.title)}" title="Delete"><i class="bi bi-trash3"></i></button></div></td>
    </tr>`).join('');
    byId('transactionsEmpty').classList.toggle('d-none', filtered.length > 0);
    byId('transactionResultsCount').textContent = `Showing ${filtered.length} of ${transactions.length} transaction${transactions.length === 1 ? '' : 's'}`;
    byId('transactionsTableBody').closest('.table-responsive').classList.toggle('d-none', filtered.length === 0);
  }

  function fillCategorySelect(select, type, selected = '') {
    const available = categories.filter((category) => category.type === type);
    select.innerHTML = available.map((category) => `<option value="${escapeHtml(category.name)}">${escapeHtml(category.name)}</option>`).join('');
    if (available.some((category) => category.name === selected)) select.value = selected;
  }

  function populateCategoryFilters() {
    const filter = byId('categoryFilter');
    const selected = filter.value;
    filter.innerHTML = '<option value="">All categories</option>' + categories.map((category) => `<option value="${escapeHtml(category.name)}">${escapeHtml(category.name)}</option>`).join('');
    filter.value = selected;
  }

  function renderCharts() {
    if (typeof Chart === 'undefined') return;
    const chartText = getComputedStyle(document.documentElement).getPropertyValue('--text-faint').trim();
    const chartGrid = getComputedStyle(document.documentElement).getPropertyValue('--line').trim();
    const labels = [];
    const monthlyIncome = [];
    const monthlyExpenses = [];
    const now = new Date();
    for (let offset = 5; offset >= 0; offset -= 1) {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const key = monthString(monthDate);
      labels.push(new Intl.DateTimeFormat(undefined, { month: 'short' }).format(monthDate));
      const monthTransactions = getMonthTransactions(key);
      monthlyIncome.push(sumTransactions(monthTransactions, 'income'));
      monthlyExpenses.push(sumTransactions(monthTransactions, 'expense'));
    }
    const commonOptions = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: (context) => `${context.dataset.label || 'Amount'}: ${formatMoney(context.parsed.y ?? context.parsed)}` } } },
      scales: {
        x: { grid: { display: false }, border: { display: false }, ticks: { color: chartText, font: { family: 'DM Sans', size: 9 } } },
        y: { beginAtZero: true, border: { display: false }, grid: { color: chartGrid, drawTicks: false }, ticks: { color: chartText, padding: 8, font: { family: 'DM Sans', size: 9 }, callback: (value) => compactMoney(value) } }
      }
    };
    if (expenseChart) expenseChart.destroy();
    if (comparisonChart) comparisonChart.destroy();
    if (categoryChart) categoryChart.destroy();
    expenseChart = new Chart(byId('monthlyExpenseChart'), {
      type: 'line',
      data: { labels, datasets: [{ label: 'Expenses', data: monthlyExpenses, borderColor: '#7658c9', backgroundColor: 'rgba(118, 88, 201, .12)', borderWidth: 2, fill: true, tension: .38, pointRadius: 3, pointHoverRadius: 5, pointBackgroundColor: '#7658c9' }] },
      options: { ...commonOptions, interaction: { intersect: false, mode: 'index' } }
    });
    comparisonChart = new Chart(byId('incomeExpenseChart'), {
      type: 'bar',
      data: { labels, datasets: [
        { label: 'Income', data: monthlyIncome, backgroundColor: '#43a986', borderRadius: 3, maxBarThickness: 15 },
        { label: 'Expenses', data: monthlyExpenses, backgroundColor: '#e18a79', borderRadius: 3, maxBarThickness: 15 }
      ] },
      options: { ...commonOptions, interaction: { intersect: false, mode: 'index' }, scales: { ...commonOptions.scales, x: { ...commonOptions.scales.x, grid: { display: false } } }, plugins: { ...commonOptions.plugins, tooltip: { callbacks: { label: (context) => `${context.dataset.label}: ${formatMoney(context.parsed.y)}` } } } }
    });
    renderCategoryChart(chartText);
  }

  function compactMoney(value) {
    const digits = settings.currency === 'JPY' ? 0 : 0;
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: settings.currency, notation: 'compact', maximumFractionDigits: digits }).format(value);
  }

  function renderCategoryChart(chartText = '') {
    const month = monthString();
    const expenses = getMonthTransactions(month).filter((item) => item.type === 'expense');
    const totals = new Map();
    expenses.forEach((item) => totals.set(item.category, (totals.get(item.category) || 0) + Number(item.amount)));
    const sorted = [...totals.entries()].sort((a, b) => b[1] - a[1]);
    const top = sorted.slice(0, 5);
    if (sorted.length > 5) top.push(['Other', sorted.slice(5).reduce((sum, entry) => sum + entry[1], 0)]);
    const total = expenses.reduce((sum, item) => sum + Number(item.amount), 0);
    byId('categoryTotal').textContent = compactMoney(total);
    byId('categoryMonthLabel').textContent = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(new Date());
    byId('categoryLegend').innerHTML = top.map(([name, amount], index) => `<div class="legend-item"><span class="category-dot" style="background:${getCategory(name).color || palette[index]}"></span><span>${escapeHtml(name)}</span><strong>${Math.round((amount / (total || 1)) * 100)}%</strong></div>`).join('');
    if (categoryChart) categoryChart.destroy();
    categoryChart = new Chart(byId('categoryChart'), {
      type: 'doughnut',
      data: { labels: top.map(([name]) => name), datasets: [{ data: top.length ? top.map(([, amount]) => amount) : [1], backgroundColor: top.length ? top.map(([name], index) => getCategory(name).color || palette[index]) : [getComputedStyle(document.documentElement).getPropertyValue('--line-strong').trim()], borderWidth: 0, hoverOffset: 4 }] },
      options: { responsive: true, maintainAspectRatio: false, cutout: '75%', plugins: { legend: { display: false }, tooltip: { enabled: top.length > 0, callbacks: { label: (context) => `${context.label}: ${formatMoney(context.parsed)}` } } } }
    });
  }

  function renderReport() {
    const month = byId('reportMonth').value || monthString();
    const monthTransactions = sortedTransactions(getMonthTransactions(month));
    const income = sumTransactions(monthTransactions, 'income');
    const expenseItems = monthTransactions.filter((item) => item.type === 'expense');
    const expenses = expenseItems.reduce((sum, item) => sum + Number(item.amount), 0);
    const savings = income - expenses;
    const monthDate = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1, 1);
    const monthLabel = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(monthDate);
    const categoryTotals = new Map();
    expenseItems.forEach((item) => categoryTotals.set(item.category, (categoryTotals.get(item.category) || 0) + Number(item.amount)));
    const entries = [...categoryTotals.entries()].sort((a, b) => b[1] - a[1]);
    byId('reportHeading').textContent = `${monthLabel} expense report`;
    byId('reportIncome').textContent = formatMoney(income);
    byId('reportExpenses').textContent = formatMoney(expenses);
    byId('reportSavings').textContent = formatMoney(savings);
    byId('reportSavingsNote').textContent = income ? `${Math.round((savings / income) * 100)}% of income saved` : 'Income minus expenses';
    byId('reportTotalExpenses').textContent = formatMoney(expenses);
    byId('reportTransactionsSubtitle').textContent = `${monthTransactions.length} transaction${monthTransactions.length === 1 ? '' : 's'} for ${monthLabel}`;
    byId('reportCategories').classList.toggle('d-none', entries.length === 0);
    byId('reportEmpty').classList.toggle('d-none', entries.length > 0);
    byId('reportCategories').innerHTML = entries.map(([name, amount], index) => {
      const percent = expenses ? (amount / expenses) * 100 : 0;
      return `<div class="report-category-row"><span class="report-category-name"><span class="category-dot" style="background:${getCategory(name).color || palette[index]}"></span>${escapeHtml(name)}</span><span class="report-bar"><span style="width:${percent}%;background:${getCategory(name).color || palette[index]}"></span></span><strong class="report-category-amount">${formatMoney(amount)}</strong><span class="report-category-share">${Math.round(percent)}%</span></div>`;
    }).join('');
    byId('reportTransactionsBody').innerHTML = monthTransactions.map((item) => `<tr><td>${transactionNameMarkup(item)}</td><td>${categoryMarkup(item.category)}</td><td>${formatDate(item.date)}</td><td><span class="type-pill ${item.type}">${item.type === 'income' ? 'Income' : 'Expense'}</span></td><td class="text-end ${item.type === 'income' ? 'amount-positive' : 'amount-negative'}">${item.type === 'income' ? '+' : '-'}${formatMoney(item.amount)}</td></tr>`).join('');
    byId('reportTransactionsEmpty').classList.toggle('d-none', monthTransactions.length > 0);
    byId('reportTransactionsBody').closest('.table-responsive').classList.toggle('d-none', monthTransactions.length === 0);
  }

  function renderAll() {
    renderSummary();
    renderRecentTransactions();
    renderTransactions();
    renderCharts();
    renderReport();
  }

  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `app-toast${type === 'error' ? ' error' : ''}`;
    toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
    toast.innerHTML = `<i class="bi ${type === 'error' ? 'bi-exclamation-circle' : 'bi-check-circle'}"></i><span>${escapeHtml(message)}</span>`;
    byId('toastContainer').append(toast);
    window.setTimeout(() => toast.remove(), 3300);
  }

  function navigateTo(section) {
    if (!pageLabels[section]) return;
    if (window.location.hash === `#${section}`) showSection(section);
    else window.location.hash = section;
  }

  function showSection(section) {
    const target = pageLabels[section] ? section : 'dashboard';
    document.querySelectorAll('.page-section').forEach((page) => {
      const active = page.id === target;
      page.classList.toggle('active', active);
      page.hidden = !active;
    });
    document.querySelectorAll('.app-nav [data-section]').forEach((link) => {
      link.classList.toggle('active', link.dataset.section === target);
    });
    byId('currentPageLabel').textContent = pageLabels[target];
    document.title = `Expense Tracker | ${pageLabels[target]}`;
    document.body.classList.remove('sidebar-open');
    byId('menuToggle').setAttribute('aria-expanded', 'false');
    if (target === 'reports') renderReport();
    if (target === 'dashboard' && typeof Chart !== 'undefined') {
      window.requestAnimationFrame(() => { expenseChart?.resize(); comparisonChart?.resize(); categoryChart?.resize(); });
    }
  }

  function resetForm() {
    const form = byId('transactionForm');
    form.reset();
    form.classList.remove('was-validated');
    byId('transactionId').value = '';
    byId('transactionDate').value = localDateString();
    byId('transactionDate').max = localDateString();
    byId('transactionType').value = 'expense';
    fillCategorySelect(byId('transactionCategory'), 'expense', 'Groceries');
    byId('formPageTitle').textContent = 'Add transaction';
    byId('saveTransactionLabel').textContent = 'Save transaction';
    editingTransaction = false;
  }

  function beginEdit(id) {
    const item = transactions.find((transaction) => transaction.id === id);
    if (!item) return;
    resetForm();
    editingTransaction = true;
    byId('transactionId').value = item.id;
    byId('transactionTitle').value = item.title;
    byId('transactionAmount').value = item.amount;
    byId('transactionType').value = item.type;
    fillCategorySelect(byId('transactionCategory'), item.type, item.category);
    byId('transactionDate').value = item.date;
    byId('transactionDescription').value = item.description || '';
    byId('formPageTitle').textContent = 'Edit transaction';
    byId('saveTransactionLabel').textContent = 'Save changes';
    navigateTo('add-transaction');
  }

  function validateTransactionForm() {
    const form = byId('transactionForm');
    const title = byId('transactionTitle').value.trim();
    const amount = Number(byId('transactionAmount').value);
    const date = byId('transactionDate').value;
    const type = byId('transactionType').value;
    const category = byId('transactionCategory').value;
    byId('transactionTitle').setCustomValidity(title ? '' : 'A title is required.');
    byId('transactionAmount').setCustomValidity(Number.isFinite(amount) && amount > 0 ? '' : 'Enter an amount greater than zero.');
    byId('transactionDate').setCustomValidity(date && date <= localDateString() ? '' : 'Choose a valid date no later than today.');
    byId('transactionType').setCustomValidity(['income', 'expense'].includes(type) ? '' : 'Choose a transaction type.');
    byId('transactionCategory').setCustomValidity(category ? '' : 'Choose a category.');
    form.classList.add('was-validated');
    return form.checkValidity();
  }

  function submitTransaction(event) {
    event.preventDefault();
    if (!validateTransactionForm()) {
      showToast('Check the highlighted fields and try again.', 'error');
      byId('transactionForm').querySelector(':invalid')?.focus();
      return;
    }
    const id = byId('transactionId').value;
    const transaction = {
      id: id || (window.crypto?.randomUUID ? window.crypto.randomUUID() : `transaction-${Date.now()}`),
      title: byId('transactionTitle').value.trim(),
      amount: Number(byId('transactionAmount').value),
      type: byId('transactionType').value,
      category: byId('transactionCategory').value,
      date: byId('transactionDate').value,
      description: byId('transactionDescription').value.trim()
    };
    const existingIndex = transactions.findIndex((item) => item.id === id);
    if (existingIndex >= 0) transactions[existingIndex] = transaction;
    else transactions.push(transaction);
    saveTransactions();
    renderAll();
    resetForm();
    showToast(existingIndex >= 0 ? 'Transaction updated.' : 'Transaction added.');
    navigateTo('transactions');
  }

  function openConfirmation({ title, message, confirmLabel, action }) {
    byId('confirmTitle').textContent = title;
    byId('confirmBackdrop').querySelector('.confirm-dialog > p').textContent = message;
    byId('confirmClear').textContent = confirmLabel;
    pendingConfirmation = action;
    byId('confirmBackdrop').classList.remove('d-none');
    byId('confirmClear').focus();
  }

  function closeConfirmation() {
    byId('confirmBackdrop').classList.add('d-none');
    pendingConfirmation = null;
  }

  function deleteTransaction(id) {
    const item = transactions.find((transaction) => transaction.id === id);
    if (!item) return;
    openConfirmation({
      title: 'Delete this transaction?',
      message: `“${item.title}” will be permanently removed from your transaction history.`,
      confirmLabel: 'Delete',
      action: () => {
        transactions = transactions.filter((transaction) => transaction.id !== id);
        saveTransactions();
        renderAll();
        showToast('Transaction deleted.');
      }
    });
  }

  function setTheme(theme) {
    settings.theme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = settings.theme;
    const dark = settings.theme === 'dark';
    byId('themeToggle').innerHTML = `<i class="bi ${dark ? 'bi-sun' : 'bi-moon-stars'}"></i>`;
    byId('themeToggle').setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} mode`);
    byId('themeToggle').title = `Switch to ${dark ? 'light' : 'dark'} mode`;
    document.querySelectorAll('[data-theme-choice]').forEach((button) => button.classList.toggle('active', button.dataset.themeChoice === settings.theme));
    saveSettings();
    if (typeof Chart !== 'undefined') renderCharts();
  }

  function setCurrency(currency) {
    settings.currency = currency;
    saveSettings();
    renderAll();
    showToast(`Currency changed to ${currency}.`);
  }

  function initialize() {
    [
      'todayLabel', 'menuToggle', 'themeToggle', 'recentTransactions', 'transactionsTableBody', 'transactionSearch',
      'categoryFilter', 'typeFilter', 'dateFromFilter', 'dateToFilter', 'transactionForm', 'transactionDate',
      'transactionType', 'transactionCategory', 'reportMonth', 'currencySelect', 'sidebarBackdrop', 'confirmBackdrop', 'confirmClear'
    ].forEach((id) => { els[id] = byId(id); });
    transactions = readTransactions();
    settings = readSettings();
    document.documentElement.dataset.theme = settings.theme;
    byId('currencySelect').value = settings.currency;
    byId('todayLabel').textContent = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date());
    byId('reportMonth').value = monthString();
    byId('transactionDate').max = localDateString();
    byId('transactionDate').value = localDateString();
    fillCategorySelect(byId('transactionCategory'), 'expense', 'Groceries');
    populateCategoryFilters();
    setTheme(settings.theme);
    renderAll();
    showSection(window.location.hash.slice(1));

    window.addEventListener('hashchange', () => showSection(window.location.hash.slice(1)));
    byId('transactionForm').addEventListener('submit', submitTransaction);
    byId('transactionType').addEventListener('change', () => fillCategorySelect(byId('transactionCategory'), byId('transactionType').value));
    byId('transactionSearch').addEventListener('input', renderTransactions);
    [byId('categoryFilter'), byId('typeFilter'), byId('dateFromFilter'), byId('dateToFilter')].forEach((element) => element.addEventListener('change', renderTransactions));
    byId('clearFilters').addEventListener('click', () => {
      byId('transactionSearch').value = '';
      byId('categoryFilter').value = '';
      byId('typeFilter').value = '';
      byId('dateFromFilter').value = '';
      byId('dateToFilter').value = '';
      renderTransactions();
    });
    byId('transactionsTableBody').addEventListener('click', (event) => {
      const button = event.target.closest('[data-action]');
      if (!button) return;
      if (button.dataset.action === 'edit') beginEdit(button.dataset.id);
      if (button.dataset.action === 'delete') deleteTransaction(button.dataset.id);
    });
    document.querySelectorAll('a[href="#add-transaction"]').forEach((link) => link.addEventListener('click', () => {
      if (!editingTransaction) resetForm();
    }));
    byId('cancelTransaction').addEventListener('click', resetForm);
    byId('reportMonth').addEventListener('change', renderReport);
    byId('themeToggle').addEventListener('click', () => setTheme(settings.theme === 'dark' ? 'light' : 'dark'));
    document.querySelectorAll('[data-theme-choice]').forEach((button) => button.addEventListener('click', () => setTheme(button.dataset.themeChoice)));
    byId('currencySelect').addEventListener('change', (event) => setCurrency(event.target.value));
    byId('menuToggle').addEventListener('click', () => {
      const isOpen = document.body.classList.toggle('sidebar-open');
      byId('menuToggle').setAttribute('aria-expanded', String(isOpen));
    });
    byId('sidebarBackdrop').addEventListener('click', () => {
      document.body.classList.remove('sidebar-open');
      byId('menuToggle').setAttribute('aria-expanded', 'false');
    });
    byId('clearAllData').addEventListener('click', () => openConfirmation({
      title: 'Delete all transactions?',
      message: 'This action cannot be undone. Your saved transaction history will be removed from this browser.',
      confirmLabel: 'Delete all',
      action: () => {
        transactions = [];
        saveTransactions();
        renderAll();
        showToast('All transactions cleared.');
      }
    }));
    byId('cancelClear').addEventListener('click', closeConfirmation);
    byId('confirmClear').addEventListener('click', () => {
      const action = pendingConfirmation;
      closeConfirmation();
      action?.();
    });
    byId('confirmBackdrop').addEventListener('click', (event) => {
      if (event.target === byId('confirmBackdrop')) closeConfirmation();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        closeConfirmation();
        document.body.classList.remove('sidebar-open');
        byId('menuToggle').setAttribute('aria-expanded', 'false');
      }
    });
  }

  document.addEventListener('DOMContentLoaded', initialize);
})();
