class ExpenseTracker {
    constructor() {
        this.expenses = this.loadExpenses();
        this.categoryChart = null;
        this.trendChart = null;
        this.sortState = { key: 'amount', direction: 'desc' };
        this.selectedMonth = null;
        this.monthlyTotalsSelectedCategory = null;
        this.trendCategory = 'all';
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.setDefaultDate();
        this.initMonthPicker();
        this.initCharts();
        this.updateUI();
    }

    setupEventListeners() {
        // Form submission
        document.getElementById('expenseForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addExpense();
        });

        // Search and filters
        document.getElementById('searchInput').addEventListener('input', () => this.filterExpenses());
        document.getElementById('filterCategory').addEventListener('change', () => this.filterExpenses());
        document.getElementById('filterDate').addEventListener('change', () => this.filterExpenses());
        const showExcluded = document.getElementById('showExcluded');
        if (showExcluded) {
            showExcluded.addEventListener('change', () => this.filterExpenses());
        }

        // Monthly totals
        const monthPicker = document.getElementById('monthPicker');
        if (monthPicker) {
            monthPicker.addEventListener('change', () => {
                this.selectedMonth = monthPicker.value || null;
                this.monthlyTotalsSelectedCategory = null;
                this.updateMonthlyCategoryTotals();
                this.updateExpenseList();
            });
        }

        // Trend category
        const trendCategory = document.getElementById('trendCategory');
        if (trendCategory) {
            trendCategory.addEventListener('change', () => {
                this.trendCategory = trendCategory.value || 'all';
                this.updateTrendChart();
            });
        }

        const monthlyTotalsUseFilters = document.getElementById('monthlyTotalsUseFilters');
        if (monthlyTotalsUseFilters) {
            monthlyTotalsUseFilters.addEventListener('change', () => {
                this.updateMonthlyCategoryTotals();
            });
        }

        const monthlyTotalsIncidentalMode = document.getElementById('monthlyTotalsIncidentalMode');
        if (monthlyTotalsIncidentalMode) {
            monthlyTotalsIncidentalMode.addEventListener('change', () => {
                this.updateMonthlyCategoryTotals();
                this.updateExpenseList();
            });
        }

        // Export/Import
        document.getElementById('exportBtn').addEventListener('click', () => this.exportData());
        document.getElementById('exportCsvBtn').addEventListener('click', () => this.exportCsv());
        document.getElementById('importBtn').addEventListener('click', () => this.importData());
        document.getElementById('importFile').addEventListener('change', (e) => this.handleImportFile(e));
        document.getElementById('importCsvBtn').addEventListener('click', () => this.importCsvData());
        document.getElementById('importCsvFile').addEventListener('change', (e) => this.handleImportCsvFile(e));
        
        // Clear expenses
        document.getElementById('clearBtn').addEventListener('click', () => this.clearAllExpenses());

        // Sorting
        this.setupSortHandlers();
    }

    setupSortHandlers() {
        const sortHeaders = document.querySelectorAll('th[data-sort-key]');
        sortHeaders.forEach((th) => {
            th.addEventListener('click', () => {
                const key = th.getAttribute('data-sort-key');
                this.toggleSort(key);
            });
        });

        this.updateSortIndicators();
    }

    toggleSort(key) {
        if (this.sortState.key === key) {
            this.sortState.direction = this.sortState.direction === 'asc' ? 'desc' : 'asc';
        } else {
            this.sortState.key = key;
            this.sortState.direction = 'asc';
        }

        this.updateExpenseList();
        this.updateSortIndicators();
    }

    updateSortIndicators() {
        const sortHeaders = document.querySelectorAll('th[data-sort-key]');
        sortHeaders.forEach((th) => {
            const key = th.getAttribute('data-sort-key');
            const indicator = th.querySelector('.sort-indicator');
            if (!indicator) return;

            if (key !== this.sortState.key) {
                indicator.textContent = '';
                return;
            }

            indicator.textContent = this.sortState.direction === 'asc' ? '▲' : '▼';
        });
    }

    setDefaultDate() {
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('date').value = today;
    }

    // Data Management
    loadExpenses() {
        const stored = localStorage.getItem('expenses');
        const parsed = stored ? JSON.parse(stored) : [];
        if (!Array.isArray(parsed)) return [];
        return parsed.map((e) => this.normalizeExpense(e));
    }

    saveExpenses() {
        localStorage.setItem('expenses', JSON.stringify(this.expenses));
    }

    normalizeExpense(expense) {
        const category = this.normalizeCategory(expense?.category);
        const spreadMonths = this.getSpreadMonths(expense);

        return {
            ...expense,
            category,
            incidental: Boolean(expense?.incidental),
            spreadMonths,
            excluded: Boolean(expense?.excluded)
        };
    }

    getExpenseMergeKey(expense) {
        const date = String(expense?.date || '').trim();
        const desc = String(expense?.description || '')
            .toLowerCase()
            .replace(/\s+/g, ' ')
            .trim();
        const amountCents = Math.round((Number(expense?.amount) || 0) * 100);
        return `${date}|${amountCents}|${desc}`;
    }

    normalizeCategory(category) {
        if (!category) return 'other';
        if (category === 'food') return 'groceries';
        return category;
    }

    addExpense() {
        const description = document.getElementById('description').value.trim();
        const amount = parseFloat(document.getElementById('amount').value);
        const category = this.normalizeCategory(document.getElementById('category').value);
        const date = document.getElementById('date').value;
        const spreadMonths = parseInt(document.getElementById('spreadMonths')?.value || '1', 10);

        if (!description || !amount || !category || !date) {
            this.showNotification('Please fill in all fields', 'error');
            return;
        }

        const expense = {
            id: Date.now().toString(),
            description,
            amount,
            category,
            date,
            spreadMonths: Number.isFinite(spreadMonths) && spreadMonths > 0 ? spreadMonths : 1,
            incidental: false,
            timestamp: new Date().toISOString()
        };

        this.expenses.unshift(expense);
        this.saveExpenses();
        this.updateUI();
        this.resetForm();
        this.showNotification('Expense added successfully!', 'success');
    }

    deleteExpense(id) {
        if (confirm('Are you sure you want to delete this expense?')) {
            this.expenses = this.expenses.filter(expense => expense.id !== id);
            this.saveExpenses();
            this.updateUI();
            this.showNotification('Expense deleted successfully!', 'success');
        }
    }

    resetForm() {
        document.getElementById('expenseForm').reset();
        this.setDefaultDate();
    }

    getSpreadMonths(expense) {
        const n = parseInt(expense?.spreadMonths ?? 1, 10);
        return Number.isFinite(n) && n > 0 ? n : 1;
    }

    monthKeyFromDate(dateString) {
        if (!dateString || typeof dateString !== 'string') return null;
        return dateString.slice(0, 7);
    }

    addMonths(monthKey, offset) {
        const [y, m] = monthKey.split('-').map(Number);
        if (!y || !m) return monthKey;
        const d = new Date(y, m - 1, 1);
        d.setMonth(d.getMonth() + offset);
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        return `${d.getFullYear()}-${mm}`;
    }

    getAllocatedAmountForMonth(expense, monthKey) {
        const startMonth = this.monthKeyFromDate(expense.date);
        if (!startMonth || !monthKey) return 0;

        const spread = this.getSpreadMonths(expense);
        const perMonth = (Number(expense.amount) || 0) / spread;

        for (let i = 0; i < spread; i++) {
            if (this.addMonths(startMonth, i) === monthKey) {
                return perMonth;
            }
        }
        return 0;
    }

    expenseAffectsMonth(expense, monthKey) {
        return this.getAllocatedAmountForMonth(expense, monthKey) > 0;
    }

    // UI Updates
    updateUI() {
        this.updateSummaryCards();
        this.updateExpenseList();
        this.updateMonthlyCategoryTotals();
        this.updateCharts();
    }

    initMonthPicker() {
        const monthPicker = document.getElementById('monthPicker');
        if (!monthPicker) return;

        // default to current month
        const now = new Date();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const defaultMonth = `${now.getFullYear()}-${month}`;
        monthPicker.value = defaultMonth;
        this.selectedMonth = defaultMonth;
    }

    updateMonthlyCategoryTotals() {
        const tbody = document.getElementById('monthlyCategoryTotals');
        const empty = document.getElementById('noMonthlyTotals');
        const grandTotalEl = document.getElementById('monthlyCategoryGrandTotal');
        if (!tbody || !empty) return;

        const month = this.selectedMonth;
        if (!month) {
            tbody.innerHTML = '';
            empty.style.display = 'block';
            if (grandTotalEl) grandTotalEl.textContent = '€0.00';
            return;
        }

        const useFilters = Boolean(document.getElementById('monthlyTotalsUseFilters')?.checked);
        const baseExpensesRaw = useFilters ? this.getFilteredExpensesUnsorted() : [...this.expenses];
        const baseExpenses = baseExpensesRaw.filter((e) => !Boolean(e.excluded));

        const incidentalMode = (document.getElementById('monthlyTotalsIncidentalMode')?.value || 'all');
        const filteredByIncidental = this.applyIncidentalMode(baseExpenses, incidentalMode);

        const totals = this.getTotalsPerCategoryForMonth(month, filteredByIncidental);
        const rows = Object.entries(totals)
            .sort((a, b) => b[1] - a[1]);

        const grandTotal = rows.reduce((sum, [, total]) => sum + total, 0);

        if (rows.length === 0) {
            tbody.innerHTML = '';
            empty.style.display = 'block';
            if (grandTotalEl) grandTotalEl.textContent = '€0.00';
            return;
        }

        empty.style.display = 'none';
        tbody.innerHTML = rows.map(([category, total]) => {
            const isSelected = category === this.monthlyTotalsSelectedCategory;
            const rowClass = isSelected ? 'bg-indigo-50' : '';
            return `
                <tr data-monthly-category="${category}" class="border-b border-gray-100 hover:bg-gray-50 cursor-pointer ${rowClass}">
                    <td class="py-3 px-4">
                        <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${this.getCategoryColor(category)}">
                            ${this.getCategoryIcon(category)} ${this.getCategoryName(category)}
                        </span>
                    </td>
                    <td class="py-3 px-4 text-right font-semibold text-gray-800">€${total.toFixed(2)}</td>
                </tr>
            `;
        }).join('');

        if (grandTotalEl) grandTotalEl.textContent = `€${grandTotal.toFixed(2)}`;

        tbody.querySelectorAll('tr[data-monthly-category]').forEach((tr) => {
            tr.addEventListener('click', () => {
                const category = tr.getAttribute('data-monthly-category');
                this.onMonthlyTotalsCategoryClick(category);
            });
        });
    }

    onMonthlyTotalsCategoryClick(category) {
        if (!category) return;

        if (this.monthlyTotalsSelectedCategory === category) {
            this.monthlyTotalsSelectedCategory = null;
        } else {
            this.monthlyTotalsSelectedCategory = category;
        }

        this.updateMonthlyCategoryTotals();
        this.updateExpenseList();

        const expenseList = document.getElementById('expenseList');
        if (expenseList) {
            expenseList.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    getTotalsPerCategoryForMonth(month, expenses) {
        // month is YYYY-MM
        const totals = {};

        for (const expense of expenses) {
            const cat = this.normalizeCategory(expense.category);
            const allocated = this.getAllocatedAmountForMonth(expense, month);
            if (allocated <= 0) continue;
            totals[cat] = (totals[cat] || 0) + allocated;
        }

        return totals;
    }

    getFilteredExpensesUnsorted() {
        let filtered = [...this.expenses];

        const showExcluded = Boolean(document.getElementById('showExcluded')?.checked);
        if (!showExcluded) {
            filtered = filtered.filter((e) => !Boolean(e.excluded));
        }

        const searchTerm = document.getElementById('searchInput').value.toLowerCase();
        const categoryFilter = document.getElementById('filterCategory').value;
        const dateFilter = document.getElementById('filterDate').value;

        if (searchTerm) {
            filtered = filtered.filter(expense =>
                expense.description.toLowerCase().includes(searchTerm)
            );
        }

        if (categoryFilter) {
            filtered = filtered.filter(expense => this.normalizeCategory(expense.category) === categoryFilter);
        }

        if (dateFilter) {
            filtered = filtered.filter(expense => expense.date === dateFilter);
        }

        return filtered;
    }

    updateSummaryCards() {
        const included = this.expenses.filter((e) => !Boolean(e.excluded));
        const total = included.reduce((sum, expense) => sum + expense.amount, 0);
        const currentMonth = new Date().getMonth();
        const currentYear = new Date().getFullYear();
        const today = new Date().toISOString().split('T')[0];

        const currentMonthKey = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`;

        const monthlyExpenses = included
            .reduce((sum, expense) => sum + this.getAllocatedAmountForMonth(expense, currentMonthKey), 0);

        const dailyExpenses = included
            .filter(expense => expense.date === today)
            .reduce((sum, expense) => sum + expense.amount, 0);

        document.getElementById('totalExpenses').textContent = `€${total.toFixed(2)}`;
        document.getElementById('monthlyExpenses').textContent = `€${monthlyExpenses.toFixed(2)}`;
        document.getElementById('dailyExpenses').textContent = `€${dailyExpenses.toFixed(2)}`;
        document.getElementById('transactionCount').textContent = included.length;
    }

    updateExpenseList() {
        const expenseList = document.getElementById('expenseList');
        const noExpenses = document.getElementById('noExpenses');
        const filteredExpenses = this.getFilteredExpenses();

        if (filteredExpenses.length === 0) {
            expenseList.innerHTML = '';
            noExpenses.style.display = 'block';
            return;
        }

        noExpenses.style.display = 'none';
        expenseList.innerHTML = filteredExpenses.map(expense => {
            const spread = this.getSpreadMonths(expense);
            const perMonth = spread > 1 ? (Number(expense.amount) || 0) / spread : null;
            const splitBadge = spread > 1
                ? `<span class="ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-800">${spread} mo</span>`
                : '';

            const perMonthLine = spread > 1
                ? `<div class="text-xs text-gray-500">€${perMonth.toFixed(2)}/mo</div>`
                : '';

            const rowClass = expense.excluded ? 'bg-gray-50 opacity-75' : 'hover:bg-gray-50';
            const excludedBadge = expense.excluded
                ? `<span class="ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-200 text-gray-800">Excluded</span>`
                : '';

            return `
            <tr class="border-b border-gray-100 ${rowClass}">
                <td class="py-3 px-4">
                    <div class="flex items-center">
                        <i class="fas fa-calendar-alt text-gray-400 mr-2"></i>
                        ${this.formatDate(expense.date)}
                    </div>
                </td>
                <td class="py-3 px-4">
                    <div class="font-medium text-gray-800">${expense.description}${splitBadge}${excludedBadge}</div>
                </td>
                <td class="py-3 px-4">
                    <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${this.getCategoryColor(expense.category)}">
                        ${this.getCategoryIcon(expense.category)} ${this.getCategoryName(expense.category)}
                    </span>
                </td>
                <td class="py-3 px-4 text-right font-semibold text-gray-800">
                    €${expense.amount.toFixed(2)}
                    ${perMonthLine}
                </td>
                <td class="py-3 px-4 text-center">
                    <button onclick="expenseTracker.toggleExcluded('${expense.id}')"
                        class="${expense.excluded ? 'text-gray-700 hover:text-gray-900' : 'text-gray-400 hover:text-gray-600'} transition-colors mr-3"
                        title="Exclude from totals">
                        <i class="fas fa-eye-slash"></i>
                    </button>
                    <button onclick="expenseTracker.toggleIncidental('${expense.id}')"
                        class="${expense.incidental ? 'text-amber-600 hover:text-amber-800' : 'text-gray-400 hover:text-gray-600'} transition-colors mr-3"
                        title="Mark as incidental">
                        <i class="fas fa-star"></i>
                    </button>
                    <button onclick="expenseTracker.editSpreadMonths('${expense.id}')"
                        class="text-gray-400 hover:text-gray-600 transition-colors mr-3"
                        title="Split across months">
                        <i class="fas fa-arrows-alt-h"></i>
                    </button>
                    <button onclick="expenseTracker.editCategory('${expense.id}')"
                        class="text-gray-400 hover:text-gray-600 transition-colors mr-3"
                        title="Change category">
                        <i class="fas fa-tag"></i>
                    </button>
                    <button onclick="expenseTracker.deleteExpense('${expense.id}')" 
                        class="text-red-500 hover:text-red-700 transition-colors">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
        }).join('');
    }

    toggleIncidental(id) {
        const idx = this.expenses.findIndex(e => e.id === id);
        if (idx === -1) return;

        this.expenses[idx].incidental = !Boolean(this.expenses[idx].incidental);
        this.saveExpenses();
        this.updateUI();
    }

    toggleExcluded(id) {
        const idx = this.expenses.findIndex(e => e.id === id);
        if (idx === -1) return;

        this.expenses[idx].excluded = !Boolean(this.expenses[idx].excluded);
        this.saveExpenses();
        this.updateUI();
    }

    editSpreadMonths(id) {
        const idx = this.expenses.findIndex(e => e.id === id);
        if (idx === -1) return;

        const current = this.getSpreadMonths(this.expenses[idx]);
        const input = prompt('Split this expense across how many months? (1, 3, 6, 12)', String(current));
        if (input === null) return;

        const value = parseInt(String(input).trim(), 10);
        const allowed = new Set([1, 3, 6, 12]);
        if (!allowed.has(value)) {
            this.showNotification('Invalid value. Use 1, 3, 6, or 12.', 'error');
            return;
        }

        this.expenses[idx].spreadMonths = value;
        this.saveExpenses();
        this.updateUI();
    }

    editCategory(id) {
        const idx = this.expenses.findIndex(e => e.id === id);
        if (idx === -1) return;

        const current = this.normalizeCategory(this.expenses[idx].category);
        const input = prompt(
            'Change category to (e.g. groceries, dining, transport, shopping, entertainment, bills, healthcare, education, travel, other):',
            String(current || 'other')
        );
        if (input === null) return;

        const mapped = this.normalizeCategory(this.mapCategory(String(input).trim()));
        const next = mapped || 'other';

        const target = this.expenses[idx];
        target.category = next;

        const merchantKey = String(target.description || '').split(' - ')[0].toLowerCase().trim();
        const comparable = merchantKey
            ? this.expenses.filter((e) => {
                if (!e || e.id === id) return false;
                const ek = String(e.description || '').split(' - ')[0].toLowerCase().trim();
                return ek && ek === merchantKey;
            })
            : [];

        if (comparable.length > 0) {
            const applyToAll = confirm(
                `Apply this category change to ${comparable.length} comparable expenses too?\n\nMatch: ${merchantKey}`
            );
            if (applyToAll) {
                comparable.forEach((e) => {
                    e.category = next;
                });
            }
        }

        this.saveExpenses();
        this.updateUI();
    }

    getFilteredExpenses() {
        let filtered = [...this.expenses];

        const showExcluded = Boolean(document.getElementById('showExcluded')?.checked);
        if (!showExcluded) {
            filtered = filtered.filter((e) => !Boolean(e.excluded));
        }
        
        const searchTerm = document.getElementById('searchInput').value.toLowerCase();
        const categoryFilter = document.getElementById('filterCategory').value;
        const dateFilter = document.getElementById('filterDate').value;

        if (searchTerm) {
            filtered = filtered.filter(expense => 
                expense.description.toLowerCase().includes(searchTerm)
            );
        }

        if (categoryFilter) {
            filtered = filtered.filter(expense => this.normalizeCategory(expense.category) === categoryFilter);
        }

        if (dateFilter) {
            filtered = filtered.filter(expense => expense.date === dateFilter);
        }

        if (this.selectedMonth && this.monthlyTotalsSelectedCategory) {
            filtered = filtered.filter(expense =>
                this.normalizeCategory(expense.category) === this.monthlyTotalsSelectedCategory &&
                this.expenseAffectsMonth(expense, this.selectedMonth)
            );
        }

        const incidentalMode = (document.getElementById('monthlyTotalsIncidentalMode')?.value || 'all');
        filtered = this.applyIncidentalMode(filtered, incidentalMode);

        return this.sortExpenses(filtered);
    }

    applyIncidentalMode(expenses, mode) {
        if (mode === 'exclude') {
            return expenses.filter(e => !Boolean(e.incidental));
        }
        if (mode === 'only') {
            return expenses.filter(e => Boolean(e.incidental));
        }
        return expenses;
    }

    parseIncidentalFlag(value) {
        if (value === undefined || value === null) return false;
        const v = String(value).trim().toLowerCase();
        if (!v) return false;
        return v === '1' || v === 'true' || v === 'yes' || v === 'ja' || v === 'x';
    }

    sortExpenses(expenses) {
        const { key, direction } = this.sortState;
        const dir = direction === 'asc' ? 1 : -1;

        const sorted = [...expenses].sort((a, b) => {
            let va = a[key];
            let vb = b[key];

            if (key === 'amount') {
                va = Number(va);
                vb = Number(vb);
                return (va - vb) * dir;
            }

            if (key === 'date') {
                va = new Date(va).getTime();
                vb = new Date(vb).getTime();
                return (va - vb) * dir;
            }

            va = (va ?? '').toString().toLowerCase();
            vb = (vb ?? '').toString().toLowerCase();

            if (va < vb) return -1 * dir;
            if (va > vb) return 1 * dir;
            return 0;
        });

        return sorted;
    }

    filterExpenses() {
        this.updateExpenseList();
        this.updateMonthlyCategoryTotals();
    }

    // Charts
    initCharts() {
        this.initCategoryChart();
        this.initTrendChart();
    }

    initCategoryChart() {
        const ctx = document.getElementById('categoryChart').getContext('2d');
        this.categoryChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: [],
                datasets: [{
                    data: [],
                    backgroundColor: [
                        '#3B82F6', '#10B981', '#F59E0B', '#EF4444',
                        '#8B5CF6', '#EC4899', '#14B8A6', '#6B7280'
                    ],
                    borderWidth: 2,
                    borderColor: '#ffffff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 15,
                            font: { size: 12 }
                        }
                    }
                }
            }
        });
    }

    initTrendChart() {
        const ctx = document.getElementById('trendChart').getContext('2d');
        this.trendChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Monthly Expenses',
                    data: [],
                    borderColor: '#3B82F6',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    borderWidth: 2,
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return '€' + value.toFixed(0);
                            }
                        }
                    }
                }
            }
        });
    }

    updateCharts() {
        if (!this.categoryChart || !this.trendChart) {
            return;
        }

        this.updateCategoryChart();
        this.updateTrendChart();
    }

    updateCategoryChart() {
        if (!this.categoryChart) return;
        const categoryTotals = {};
        let incidentalTotal = 0;
        this.expenses.forEach(expense => {
            if (expense.excluded) return;
            if (expense.incidental) {
                incidentalTotal += Number(expense.amount) || 0;
                return;
            }
            const cat = this.normalizeCategory(expense.category);
            categoryTotals[cat] = (categoryTotals[cat] || 0) + expense.amount;
        });

        const labels = Object.keys(categoryTotals).map(cat => this.getCategoryName(cat));
        const data = Object.values(categoryTotals);

        if (incidentalTotal > 0) {
            labels.push('Incidental');
            data.push(incidentalTotal);
        }

        this.categoryChart.data.labels = labels;
        this.categoryChart.data.datasets[0].data = data;
        this.categoryChart.update();
    }

    updateTrendChart() {
        if (!this.trendChart) return;
        const monthlyData = {};
        const last12Months = [];
        
        for (let i = 11; i >= 0; i--) {
            const date = new Date();
            date.setMonth(date.getMonth() - i);
            const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            last12Months.push(monthKey);
            monthlyData[monthKey] = 0;
        }

        const selectedCategory = this.normalizeCategory(this.trendCategory);

        this.expenses.forEach(expense => {
            if (expense.incidental) return;
            if (expense.excluded) return;

            if (selectedCategory && selectedCategory !== 'all') {
                const cat = this.normalizeCategory(expense.category);
                if (cat !== selectedCategory) return;
            }

            const spread = this.getSpreadMonths(expense);
            const startMonth = this.monthKeyFromDate(expense.date);
            if (!startMonth) return;
            const perMonth = (Number(expense.amount) || 0) / spread;
            for (let i = 0; i < spread; i++) {
                const mk = this.addMonths(startMonth, i);
                if (monthlyData.hasOwnProperty(mk)) {
                    monthlyData[mk] += perMonth;
                }
            }
        });

        const labels = last12Months.map(month => {
            const [year, monthNum] = month.split('-');
            const date = new Date(year, monthNum - 1);
            return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        });

        const data = last12Months.map(month => monthlyData[month]);

        this.trendChart.data.labels = labels;
        this.trendChart.data.datasets[0].data = data;
        this.trendChart.update();

    }

    // Export/Import
    exportData() {
        const dataStr = JSON.stringify(this.expenses, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = 'expenses.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    exportCsv() {
        const headers = ['date', 'description', 'category', 'amount', 'incidental', 'spreadMonths', 'exclude'];
        const lines = [headers.join(',')];

        const escapeCsv = (value) => {
            const v = value === undefined || value === null ? '' : String(value);
            if (/["\n\r,]/.test(v)) {
                return '"' + v.replace(/"/g, '""') + '"';
            }
            return v;
        };

        for (const e of this.expenses) {
            const row = {
                date: e.date,
                description: e.description,
                category: this.normalizeCategory(e.category),
                amount: Number(e.amount ?? 0),
                incidental: Boolean(e.incidental) ? 1 : 0,
                spreadMonths: this.getSpreadMonths(e),
                exclude: Boolean(e.excluded) ? 1 : 0
            };

            lines.push(headers.map((h) => escapeCsv(row[h])).join(','));
        }

        const csv = lines.join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);

        const now = new Date();
        const yyyy = now.getFullYear();
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const dd = String(now.getDate()).padStart(2, '0');

        const a = document.createElement('a');
        a.href = url;
        a.download = `expenses-${yyyy}-${mm}-${dd}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        this.showNotification('CSV exported successfully!', 'success');
    }

    importData() {
        document.getElementById('importFile').click();
    }

    handleImportFile(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importedExpenses = JSON.parse(e.target.result);
                if (Array.isArray(importedExpenses)) {
                    const normalized = importedExpenses.map((ex) => ({
                        ...ex,
                        incidental: Boolean(ex.incidental)
                    }));
                    this.expenses = [...normalized.map((e) => this.normalizeExpense(e)), ...this.expenses];
                    this.saveExpenses();
                    this.updateUI();
                    this.showNotification('Data imported successfully!', 'success');
                } else {
                    this.showNotification('Invalid file format', 'error');
                }
            } catch (error) {
                this.showNotification('Error importing file', 'error');
            }
        };
        reader.readAsText(file);
        event.target.value = '';
    }

    // Clear Expenses Function
    clearAllExpenses() {
        if (this.expenses.length === 0) {
            this.showNotification('No expenses to clear', 'info');
            return;
        }

        const confirmClear = confirm(
            `Are you sure you want to clear all ${this.expenses.length} expenses?\n\n` +
            'This action cannot be undone. Consider exporting your data first if you want to keep a backup.'
        );

        if (confirmClear) {
            this.expenses = [];
            this.saveExpenses();
            this.updateUI();
            this.showNotification('All expenses cleared successfully!', 'success');
        }
    }

    // CSV Import Functions
    importCsvData() {
        document.getElementById('importCsvFile').click();
    }

    handleImportCsvFile(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const csvText = e.target.result;
                const expenses = this.parseCSV(csvText);
                
                if (expenses.length > 0) {
                    const existingKeys = new Set(
                        this.expenses.map((ex) => this.getExpenseMergeKey(ex))
                    );

                    const normalizedIncoming = expenses.map((e) => this.normalizeExpense(e));
                    const uniqueIncoming = [];
                    let skipped = 0;

                    for (const ex of normalizedIncoming) {
                        const key = this.getExpenseMergeKey(ex);
                        if (existingKeys.has(key)) {
                            skipped += 1;
                            continue;
                        }
                        existingKeys.add(key);
                        uniqueIncoming.push(ex);
                    }

                    this.expenses = [...uniqueIncoming, ...this.expenses];

                    const latestImportedMonth = expenses
                        .map((ex) => this.monthKeyFromDate(ex.date))
                        .filter(Boolean)
                        .sort()
                        .slice(-1)[0];
                    if (latestImportedMonth) {
                        this.selectedMonth = latestImportedMonth;
                        const monthPicker = document.getElementById('monthPicker');
                        if (monthPicker) monthPicker.value = latestImportedMonth;
                        this.monthlyTotalsSelectedCategory = null;
                    }

                    this.saveExpenses();
                    this.updateUI();
                    const importedCount = uniqueIncoming.length;
                    const skippedText = skipped > 0 ? ` (${skipped} skipped as duplicates)` : '';
                    this.showNotification(`Successfully imported ${importedCount} expenses from CSV!${skippedText}`, 'success');
                } else {
                    this.showNotification('No valid expenses found in CSV file', 'error');
                }
            } catch (error) {
                this.showNotification('Error importing CSV file: ' + error.message, 'error');
            }
        };
        reader.readAsText(file);
        event.target.value = '';
    }

    parseCSV(csvText) {
        const lines = csvText.split('\n').filter(line => line.trim());
        if (lines.length === 0) {
            throw new Error('CSV file is empty');
        }

        // Detect delimiter (comma or semicolon)
        const delimiter = lines[0].includes(';') ? ';' : ',';
        
        // Parse header
        const headers = lines[0].split(delimiter).map(h => h.trim().toLowerCase());
        
        // Check if this is Dutch banking format
        const hasDutchDate = headers.includes('datum') || headers.includes('verwerkingsdatum') || headers.includes('valutadatum');
        const hasDutchAmount = headers.includes('bedrag') || headers.includes('bedrag bij / af') || headers.includes('bedrag bij/af');
        const hasDutchDescription = headers.includes('omschrijving');
        const isDutchFormat = hasDutchDate && hasDutchAmount && hasDutchDescription;
        
        if (isDutchFormat) {
            return this.parseDutchCSV(lines, delimiter, headers);
        }
        
        // Standard format validation
        const requiredColumns = ['description', 'amount', 'date'];
        const missingColumns = requiredColumns.filter(col => !headers.includes(col));
        
        if (missingColumns.length > 0) {
            throw new Error(`Missing required columns: ${missingColumns.join(', ')}`);
        }

        const expenses = [];
        
        // Parse data rows
        for (let i = 1; i < lines.length; i++) {
            const values = this.parseCSVLine(lines[i], delimiter);
            
            if (values.length !== headers.length) {
                continue; // Skip malformed rows
            }

            const row = {};
            headers.forEach((header, index) => {
                row[header] = this.normalizeCsvValue(values[index]);
            });

            // Validate and convert data
            const expense = this.validateAndConvertExpense(row);
            if (expense) {
                expenses.push(expense);
            }
        }

        return expenses;
    }

    normalizeCsvValue(value) {
        if (value === undefined || value === null) return '';

        let v = String(value).trim();

        // Strip surrounding single or double quotes if present
        if (
            (v.startsWith("'") && v.endsWith("'")) ||
            (v.startsWith('"') && v.endsWith('"'))
        ) {
            v = v.slice(1, -1).trim();
        }

        return v;
    }

    parseDutchCSV(lines, delimiter, headers) {
        const expenses = [];
        
        for (let i = 1; i < lines.length; i++) {
            const values = this.parseCSVLine(lines[i], delimiter);
            
            if (values.length !== headers.length) {
                continue; // Skip malformed rows
            }

            const row = {};
            headers.forEach((header, index) => {
                row[header] = this.normalizeCsvValue(values[index]);
            });

            // Skip if exclude flag is set to '1'
            if (row.exclude === '1') {
                continue;
            }

            // Only process expenses (negative amounts)
            const amountRaw = row.bedrag || row['bedrag bij / af'] || row['bedrag bij/af'] || '0';
            const amount = parseFloat(amountRaw);
            if (amount >= 0) {
                continue; // Skip income/deposits
            }

            // Combine name + basic + extended description (where available)
            const nameDesc = (row.naam || '').trim();
            const basicDesc = (row.omschrijving || '').trim();
            const extendedDesc = (row['omschrijving uitgebried'] || '').trim();

            const parts = [nameDesc, basicDesc, extendedDesc]
                .map((p) => String(p || '').trim())
                .filter(Boolean);

            const uniqueParts = [];
            for (const p of parts) {
                if (!uniqueParts.includes(p)) uniqueParts.push(p);
            }

            let description = uniqueParts.join(' - ');
            description = description.substring(0, 160);
            
            if (!description) {
                continue; // Skip rows without description
            }

            // Parse Dutch date format (DD-MM-YYYY)
            const dateRaw = row.datum || row.verwerkingsdatum || row.valutadatum;
            const date = this.parseDutchDate(dateRaw);
            if (!date) {
                continue; // Skip rows with invalid dates
            }

            // Map Dutch categories to our categories
            // Handle different possible header names for category
            const categoryValue = row.categorie || row.category || '';
            const categoryValueNorm = String(categoryValue).toLowerCase().trim();
            if (categoryValueNorm === 'eigen rekening' || categoryValueNorm === 'sparen') {
                continue;
            }
            const category = this.normalizeCategory(this.mapDutchCategory(categoryValue));

            expenses.push({
                id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
                description,
                amount: Math.abs(amount), // Convert to positive
                category,
                date,
                incidental: this.parseIncidentalFlag(row.incidenteel),
                timestamp: new Date().toISOString()
            });
        }

        return expenses;
    }

    parseDutchDate(dateString) {
        if (!dateString) return null;
        
        // Handle DD-MM-YYYY format
        const parts = dateString.split('-');
        if (parts.length === 3) {
            const day = parts[0].padStart(2, '0');
            const month = parts[1].padStart(2, '0');
            const year = parts[2];
            
            const date = new Date(`${year}-${month}-${day}`);
            if (!isNaN(date.getTime())) {
                return date.toISOString().split('T')[0];
            }
        }
        
        return null;
    }

    mapDutchCategory(dutchCategory) {
        if (!dutchCategory) return 'other';
        
        const category = dutchCategory.toLowerCase().trim();
        const categoryMap = {
            // Food related
            'boodschappen': 'groceries',
            'supermarkt': 'groceries',
            'restaurant': 'dining',
            'cafe': 'dining',
            'koffie': 'dining',
            'lunch': 'dining',
            'diner': 'dining',
            'eten & drinken': 'dining',
            
            // Transport related
            'transport': 'transport',
            'vervoer': 'transport',
            'taxi': 'transport',
            'ov': 'transport',
            'benzine': 'transport',
            'brandstof': 'transport',
            'parkeerkosten': 'transport',
            'auto': 'transport',
            
            // Shopping related
            'shopping': 'shopping',
            'winkelen': 'shopping',
            'kleding': 'shopping',
            'elektronica': 'shopping',
            'online': 'shopping',
            'aankopen': 'shopping',
            
            // Entertainment related
            'entertainment': 'entertainment',
            'vermaak': 'entertainment',
            'bioscoop': 'entertainment',
            'theater': 'entertainment',
            'concert': 'entertainment',
            'muziek': 'entertainment',
            'games': 'entertainment',
            'streaming': 'entertainment',
            
            // Bills related
            'bankkosten': 'bills',
            'gas water & licht': 'bills',
            'utilities': 'bills',
            'elektriciteit': 'bills',
            'water': 'bills',
            'internet tv & bellen': 'bills',
            'telefoon': 'bills',
            'huur': 'bills',
            'hypotheek': 'bills',
            'verzekering': 'bills',
            'belasting': 'bills',
            
            // Healthcare related
            'healthcare': 'healthcare',
            'zorg': 'healthcare',
            'medisch': 'healthcare',
            'dokter': 'healthcare',
            'ziekenhuis': 'healthcare',
            'apotheek': 'healthcare',
            'geneesmiddelen': 'healthcare',
            'verzorging & gezondheid': 'healthcare',
            'verzorging': 'healthcare',
            'gezondheid': 'healthcare',
            
            // Education related
            'education': 'education',
            'onderwijs': 'education',
            'school': 'education',
            'universiteit': 'education',
            'cursus': 'education',
            'training': 'education',
            'boeken': 'education',
            
            // Map other Dutch categories
            'cadeaus': 'shopping',
            'contanten': 'other',
            'dier & tuin': 'shopping',
            'goede doelen': 'other',
            'hobby sport & vrije tijd': 'entertainment',
            'huishouden & elektronica': 'shopping',
            'belastingen & toeslagen': 'bills',
            'bankkosten': 'bills',
            'verzekering': 'bills',
            'hypotheek': 'bills',
            'huur': 'bills',
            'contributie': 'entertainment',
            'abonnement': 'entertainment',
            'telecommunicatie': 'bills',
            'kleding': 'shopping',
            'schoenen': 'shopping',
            'meubels': 'shopping',
            'sport': 'entertainment',
            'fitness': 'entertainment',
            'vakantie': 'entertainment',
            'reizen': 'transport',
            'tanken': 'transport',
            'openbaar vervoer': 'transport',
            'parkeergeld': 'transport',
            'onderhoud': 'other',
            'reparaties': 'other',
            'diensten': 'other',
            'belastingen': 'bills',
            'gemeente': 'bills',
            'overheid': 'bills'
        };

        return categoryMap[category] || 'other';
    }

    parseCSVLine(line, delimiter) {
        const result = [];
        let current = '';
        let inQuotes = false;
        
        for (let i = 0; i < line.length; i++) {
            const char = line[i];
            
            if (char === '"') {
                inQuotes = !inQuotes;
            } else if (char === delimiter && !inQuotes) {
                result.push(current);
                current = '';
            } else {
                current += char;
            }
        }
        
        result.push(current);
        return result;
    }

    validateAndConvertExpense(row) {
        try {
            // Required fields
            const description = row.description || row.desc || '';
            const amount = parseFloat(row.amount || row.cost || row.price || '0');
            const date = this.parseDate(row.date || row.transaction_date || row.created_at);
            
            if (!description || isNaN(amount) || amount <= 0 || !date) {
                return null;
            }

            // Optional category - map or default to 'other'
            const category = this.mapCategory(row.category || row.type || row.class || 'other');

            // Optional flags
            const parseFlag = (v) => {
                const s = String(v ?? '').trim().toLowerCase();
                return s === '1' || s === 'true' || s === 'yes' || s === 'y';
            };
            const incidental = parseFlag(row.incidental);
            const excluded = parseFlag(row.excluded ?? row.exclude);
            const spreadMonthsRaw = parseInt(String(row.spreadMonths ?? row.spreadmonths ?? '').trim(), 10);
            const spreadMonths = Number.isFinite(spreadMonthsRaw) && spreadMonthsRaw > 0 ? spreadMonthsRaw : 1;

            return {
                id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
                description: description.substring(0, 100), // Limit length
                amount: Math.round(amount * 100) / 100, // Round to 2 decimal places
                category,
                date,
                incidental,
                spreadMonths,
                excluded,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return null;
        }
    }

    parseDate(dateString) {
        if (!dateString) return null;
        
        // Try different date formats
        const formats = [
            // ISO format: 2023-12-31
            /^\d{4}-\d{2}-\d{2}$/,
            // US format: 12/31/2023
            /^\d{1,2}\/\d{1,2}\/\d{4}$/,
            // European format: 31/12/2023
            /^\d{1,2}\.\d{1,2}\.\d{4}$/,
            // European format with hyphens: 31-12-2023
            /^\d{1,2}-\d{1,2}-\d{4}$/
        ];

        for (const format of formats) {
            if (format.test(dateString)) {
                const date = new Date(dateString);
                if (!isNaN(date.getTime())) {
                    return date.toISOString().split('T')[0];
                }
            }
        }

        // Try parsing as is (for formats like "Dec 31, 2023")
        const date = new Date(dateString);
        if (!isNaN(date.getTime())) {
            return date.toISOString().split('T')[0];
        }

        return null;
    }

    mapCategory(categoryString) {
        if (!categoryString) return 'other';
        
        const category = categoryString.toLowerCase().trim();
        const categoryMap = {
            // Food related
            'food': 'groceries',
            'groceries': 'groceries', 'grocery': 'groceries', 'supermarket': 'groceries',
            'dining': 'dining', 'restaurant': 'dining', 'cafe': 'dining', 'coffee': 'dining',
            'meal': 'dining', 'lunch': 'dining', 'dinner': 'dining',
            'breakfast': 'dining', 'snack': 'dining', 'bar': 'dining', 'pub': 'dining',
            
            // Transport related
            'transport': 'transport', 'transportation': 'transport', 'taxi': 'transport', 'uber': 'transport',
            'lyft': 'transport', 'bus': 'transport', 'train': 'transport', 'metro': 'transport',
            'subway': 'transport', 'gas': 'transport', 'fuel': 'transport', 'parking': 'transport',
            'car': 'transport', 'auto': 'transport', 'vehicle': 'transport',
            
            // Shopping related
            'shopping': 'shopping', 'retail': 'shopping', 'store': 'shopping', 'clothing': 'shopping',
            'electronics': 'shopping', 'amazon': 'shopping', 'online': 'shopping', 'purchase': 'shopping',
            'goods': 'shopping', 'product': 'shopping',
            
            // Entertainment related
            'entertainment': 'entertainment', 'movie': 'entertainment', 'cinema': 'entertainment',
            'theater': 'entertainment', 'concert': 'entertainment', 'music': 'entertainment',
            'games': 'entertainment', 'streaming': 'entertainment', 'netflix': 'entertainment',
            'subscription': 'entertainment',
            
            // Bills related
            'bills': 'bills', 'utilities': 'bills', 'electric': 'bills', 'water': 'bills',
            'gas bill': 'bills', 'internet': 'bills', 'phone': 'bills', 'mobile': 'bills',
            'rent': 'bills', 'mortgage': 'bills', 'insurance': 'bills', 'tax': 'bills',
            
            // Healthcare related
            'healthcare': 'healthcare', 'health': 'healthcare', 'medical': 'healthcare',
            'doctor': 'healthcare', 'hospital': 'healthcare', 'pharmacy': 'healthcare',
            'medicine': 'healthcare', 'dental': 'healthcare',
            
            // Education related
            'education': 'education', 'school': 'education', 'university': 'education',
            'college': 'education', 'course': 'education', 'training': 'education',
            'books': 'education', 'tuition': 'education', 'learning': 'education'
        };

        return categoryMap[category] || 'other';
    }

    // Utility Functions
    getCategoryName(category) {
        category = this.normalizeCategory(category);
        const names = {
            groceries: 'Groceries',
            dining: 'Dining',
            transport: 'Transportation',
            shopping: 'Shopping',
            entertainment: 'Entertainment',
            bills: 'Bills & Utilities',
            healthcare: 'Healthcare',
            education: 'Education',
            other: 'Other'
        };
        return names[category] || category;
    }

    getCategoryIcon(category) {
        category = this.normalizeCategory(category);
        const icons = {
            groceries: '🛒',
            dining: '�️',
            transport: '🚗',
            shopping: '🛍️',
            entertainment: '🎬',
            bills: '📄',
            healthcare: '🏥',
            education: '📚',
            other: '📦'
        };
        return icons[category] || '📦';
    }

    getCategoryColor(category) {
        category = this.normalizeCategory(category);
        const colors = {
            groceries: 'bg-blue-100 text-blue-800',
            dining: 'bg-cyan-100 text-cyan-800',
            transport: 'bg-green-100 text-green-800',
            shopping: 'bg-yellow-100 text-yellow-800',
            entertainment: 'bg-red-100 text-red-800',
            bills: 'bg-purple-100 text-purple-800',
            healthcare: 'bg-pink-100 text-pink-800',
            education: 'bg-indigo-100 text-indigo-800',
            other: 'bg-gray-100 text-gray-800'
        };
        return colors[category] || 'bg-gray-100 text-gray-800';
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric', 
            year: 'numeric' 
        });
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `fixed top-4 right-4 px-6 py-3 rounded-lg shadow-lg z-50 transform transition-all duration-300 ${
            type === 'success' ? 'bg-green-500 text-white' : 
            type === 'error' ? 'bg-red-500 text-white' : 
            'bg-blue-500 text-white'
        }`;
        notification.innerHTML = `
            <div class="flex items-center">
                <i class="fas ${
                    type === 'success' ? 'fa-check-circle' : 
                    type === 'error' ? 'fa-exclamation-circle' : 
                    'fa-info-circle'
                } mr-2"></i>
                ${message}
            </div>
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.style.transform = 'translateX(400px)';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }
}

// Initialize the app
window.expenseTracker = new ExpenseTracker();
