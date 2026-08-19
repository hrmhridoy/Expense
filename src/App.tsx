import { FormEvent, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ChevronDown, Download, Filter, LogOut, Plus, Search, SlidersHorizontal, Sparkles, Trash2, WalletCards, X } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BottomNav } from './components/BottomNav';
import { TransactionRow } from './components/TransactionRow';
import { demoAccounts, demoCategories, demoMethods, demoTransactions } from './lib/demo';
import { currentMonth, formatCurrency, monthLabel, todayInDhaka } from './lib/format';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { transactionService } from './services/transactions';
import type { Account, Category, FilterState, PaymentMethod, Transaction, TransactionDraft, TransactionType } from './types';
import './styles.css';

const initialFilters: FilterState = { search: '', type: 'all', categoryId: '', month: currentMonth() };

function App() {
  const [view, setView] = useState('home');
  const [month, setMonth] = useState(currentMonth());
  const [filters, setFilters] = useState(initialFilters);
  const [transactions, setTransactions] = useState<Transaction[]>(demoTransactions);
  const [categories] = useState<Category[]>(demoCategories);
  const [methods] = useState<PaymentMethod[]>(demoMethods);
  const [accounts] = useState<Account[]>(demoAccounts);
  const [stats, setStats] = useState({ income: 50000, expense: 11600, balance: 38400, transactionCount: 4 });
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');

  const monthTransactions = useMemo(() => transactions.filter((item) => item.transaction_date.startsWith(month)), [month, transactions]);
  const categorySpend = useMemo(() => categories.filter((category) => category.type === 'expense').map((category) => ({ name: category.name, amount: monthTransactions.filter((item) => item.category_id === category.id).reduce((sum, item) => sum + item.amount, 0), icon: category.icon || 'circle' })).filter((item) => item.amount > 0).sort((a, b) => b.amount - a.amount), [categories, monthTransactions]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    setLoading(true);
    Promise.all([transactionService.dashboard(month), transactionService.list({ ...initialFilters, month })]).then(([dashboard, list]) => { setStats(dashboard); setTransactions(list); }).catch(() => setNotice('Could not reach Supabase. Showing the last available view.')).finally(() => setLoading(false));
  }, [month]);

  useEffect(() => { if (!notice) return; const timer = window.setTimeout(() => setNotice(''), 3800); return () => window.clearTimeout(timer); }, [notice]);

  const navigate = (next: string) => { setEditing(null); setView(next); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const filteredTransactions = transactions.filter((item) => {
    const search = filters.search.toLowerCase();
    const matchesSearch = !search || [item.description, item.notes, item.category?.name, item.payment_method?.name].some((value) => value?.toLowerCase().includes(search));
    return matchesSearch && (filters.type === 'all' || item.transaction_type === filters.type) && (!filters.categoryId || item.category_id === filters.categoryId) && (!filters.month || item.transaction_date.startsWith(filters.month));
  });

  const saveTransaction = async (draft: TransactionDraft) => {
    setLoading(true);
    try {
      if (!isSupabaseConfigured) {
        const category = categories.find((item) => item.id === draft.category_id);
        const method = methods.find((item) => item.id === draft.payment_method_id);
        const account = accounts.find((item) => item.id === draft.account_id);
        const local: Transaction = { ...draft, id: crypto.randomUUID(), user_id: 'offline-demo', amount: Math.abs(draft.amount), category, payment_method: method, account, created_at: new Date().toISOString(), deleted_at: null, sync_status: 'pending' };
        setTransactions((current) => [local, ...current]);
        setStats((current) => ({ ...current, income: current.income + (draft.transaction_type === 'income' ? draft.amount : 0), expense: current.expense + (draft.transaction_type === 'expense' ? draft.amount : 0), balance: current.balance + (draft.transaction_type === 'income' ? draft.amount : -draft.amount), transactionCount: current.transactionCount + 1 }));
        setNotice(editing ? 'Updated in demo view.' : 'Saved offline. Connect Supabase to sync this transaction.');
      } else {
        const { data: { user } } = await supabase!.auth.getUser();
        if (!user) throw new Error('Your session has expired. Please sign in again.');
        const saved = editing
          ? await transactionService.update(editing.id, draft)
          : await transactionService.create(draft, user.id);
        setTransactions((current) => editing ? current.map((item) => item.id === saved.id ? saved : item) : [saved, ...current]);
        setNotice(editing ? 'Transaction updated.' : 'Transaction saved.');
      }
      navigate('home');
    } catch (error) { console.error(error); setNotice('Could not save transaction. Please try again.'); } finally { setLoading(false); }
  };

  const deleteTransaction = async (transaction: Transaction) => {
    if (!window.confirm('Delete this transaction?')) return;
    try { if (isSupabaseConfigured) await transactionService.remove(transaction.id); setTransactions((current) => current.filter((item) => item.id !== transaction.id)); setNotice('Transaction moved to deleted records.'); } catch (error) { console.error(error); setNotice('Could not delete transaction. Please try again.'); }
  };

  return <div className="app-shell">
    <header className="topbar"><div className="brand-mark">PL</div><div className="topbar-copy"><span>POCKET LEDGER</span><strong>Personal finance, made clear.</strong></div><button className="avatar" aria-label="Open profile">HR</button></header>
    <main className="main-content">
      {view === 'home' && <Dashboard month={month} setMonth={setMonth} stats={stats} transactions={monthTransactions} categorySpend={categorySpend} loading={loading} navigate={navigate} onDelete={deleteTransaction} />}
      {view === 'transactions' && <Transactions transactions={filteredTransactions} filters={filters} setFilters={setFilters} showFilters={showFilters} setShowFilters={setShowFilters} loading={loading} onEdit={(item) => { setEditing(item); setView('add'); }} onDelete={deleteTransaction} />}
      {view === 'summary' && <Summary month={month} setMonth={setMonth} stats={stats} categorySpend={categorySpend} transactions={monthTransactions} />}
      {view === 'settings' && <Settings configured={isSupabaseConfigured} />}
      {view === 'add' && <AddTransaction editing={editing} categories={categories} methods={methods} accounts={accounts} onCancel={() => navigate('home')} onSave={saveTransaction} loading={loading} />}
    </main>
    {notice && <div className="toast" role="status">{notice}</div>}
    <BottomNav active={view} onChange={navigate} />
  </div>;
}

function PageHeading({ eyebrow, title, action }: { eyebrow: string; title: string; action?: React.ReactNode }) { return <div className="page-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1></div>{action}</div>; }

function MonthPicker({ month, onChange }: { month: string; onChange: (value: string) => void }) { return <label className="month-picker"><span>{monthLabel(month)}</span><ChevronDown size={16} /><input type="month" value={month} onChange={(event) => onChange(event.target.value)} aria-label="Select month" /></label>; }

function Dashboard({ month, setMonth, stats, transactions, categorySpend, loading, navigate, onDelete }: { month: string; setMonth: (value: string) => void; stats: { income: number; expense: number; balance: number; transactionCount: number }; transactions: Transaction[]; categorySpend: { name: string; amount: number; icon: string }[]; loading: boolean; navigate: (view: string) => void; onDelete: (item: Transaction) => void }) {
  const hour = new Date().getHours(); const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  return <><section className="hero"><div className="hero-top"><div><span className="eyebrow light">{greeting}</span><h1>Your money, in focus.</h1></div><Sparkles size={22} /></div><MonthPicker month={month} onChange={setMonth} /><div className="balance-label">Available balance</div><div className="balance-value">{formatCurrency(stats.balance)}</div><div className="balance-foot"><span>Updated just now</span><span className="status-pill"><span className="status-check">✓</span> {isSupabaseConfigured ? 'Synced' : 'Demo view'}</span></div></section>
    <section className="metric-grid"><Metric label="Income" value={stats.income} kind="income" /><Metric label="Expenses" value={stats.expense} kind="expense" /></section>
    <section className="content-section quick-section"><div className="section-heading"><div><span className="eyebrow">Shortcuts</span><h2>Make a move</h2></div></div><div className="quick-actions"><button onClick={() => navigate('add')}><span className="quick-icon income-bg"><ArrowDownIcon /></span><span>Add income</span></button><button onClick={() => navigate('add')}><span className="quick-icon expense-bg"><ArrowUpIcon /></span><span>Add expense</span></button></div></section>
    <section className="content-section"><div className="section-heading"><div><span className="eyebrow">{monthLabel(month)}</span><h2>Recent activity</h2></div><button className="text-button" onClick={() => navigate('transactions')}>See all</button></div>{loading ? <SkeletonList /> : transactions.length ? <div className="transaction-list">{transactions.slice(0, 4).map((item) => <TransactionRow key={item.id} transaction={item} onDelete={onDelete} />)}</div> : <EmptyState text="No transactions this month." />}</section>
    <section className="content-section"><div className="section-heading"><div><span className="eyebrow">Where it goes</span><h2>Spending by category</h2></div><button className="icon-button" onClick={() => navigate('summary')} aria-label="Open summary"><SlidersHorizontal size={18} /></button></div>{categorySpend.length ? <div className="category-list">{categorySpend.slice(0, 4).map((item, index) => <div className="category-item" key={item.name}><span className={`category-symbol symbol-${index}`} /> <span>{item.name}</span><strong>{formatCurrency(item.amount)}</strong></div>)}</div> : <EmptyState text="Categories will appear here as you spend." />}</section>
  </>;
}

function Metric({ label, value, kind }: { label: string; value: number; kind: string }) { return <div className="metric-card"><span className={`metric-dot ${kind}`} /><span>{label}</span><strong>{formatCurrency(value)}</strong><small>This month</small></div>; }
function ArrowDownIcon() { return <span aria-hidden="true">↙</span>; }
function ArrowUpIcon() { return <span aria-hidden="true">↗</span>; }
function SkeletonList() { return <div className="skeleton-list"><span /><span /><span /></div>; }
function EmptyState({ text }: { text: string }) { return <div className="empty-state">{text}</div>; }

function Transactions({ transactions, filters, setFilters, showFilters, setShowFilters, loading, onEdit, onDelete }: { transactions: Transaction[]; filters: FilterState; setFilters: (value: FilterState) => void; showFilters: boolean; setShowFilters: (value: boolean) => void; loading: boolean; onEdit: (item: Transaction) => void; onDelete: (item: Transaction) => void }) { return <section className="page-view"><PageHeading eyebrow="Activity" title="Transactions" action={<button className="icon-button outlined" onClick={() => setShowFilters(!showFilters)} aria-label="Toggle filters"><Filter size={18} /></button>} /><div className="search-field"><Search size={18} /><input value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} placeholder="Search description, notes..." /><kbd>⌘ K</kbd></div>{showFilters && <div className="filter-panel"><label>Type<select value={filters.type} onChange={(event) => setFilters({ ...filters, type: event.target.value as FilterState['type'] })}><option value="all">All types</option><option value="income">Income</option><option value="expense">Expense</option></select></label><label>Month<input type="month" value={filters.month} onChange={(event) => setFilters({ ...filters, month: event.target.value })} /></label><label>Category<select value={filters.categoryId} onChange={(event) => setFilters({ ...filters, categoryId: event.target.value })}><option value="">All categories</option>{demoCategories.filter((item) => item.type === 'expense').map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label></div>}<div className="list-meta"><span>{transactions.length} records</span><span>Newest first</span></div>{loading ? <SkeletonList /> : transactions.length ? <div className="transaction-list">{transactions.map((item) => <TransactionRow key={item.id} transaction={item} onEdit={onEdit} onDelete={onDelete} />)}</div> : <EmptyState text="Nothing matches those filters." />}</section>; }

function Summary({ month, setMonth, stats, categorySpend, transactions }: { month: string; setMonth: (value: string) => void; stats: { income: number; expense: number; balance: number }; categorySpend: { name: string; amount: number }[]; transactions: Transaction[] }) { const daily = Array.from({ length: 7 }, (_, index) => ({ day: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][index], amount: transactions.filter((item) => new Date(item.transaction_date).getDay() === (index + 1) % 7 && item.transaction_type === 'expense').reduce((sum, item) => sum + item.amount, 0) })); return <section className="page-view"><PageHeading eyebrow="Patterns" title="Monthly summary" action={<MonthPicker month={month} onChange={setMonth} />} /><div className="summary-total"><span>Net for {monthLabel(month)}</span><strong className={stats.balance >= 0 ? 'amount-income' : 'amount-expense'}>{formatCurrency(stats.balance, true)}</strong></div><div className="chart-card"><div className="section-heading"><div><span className="eyebrow">Daily rhythm</span><h2>Spending trend</h2></div></div><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><BarChart data={daily}><CartesianGrid vertical={false} stroke="#e8e3da" /><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#8a887f', fontSize: 11 }} /><YAxis hide /><Tooltip formatter={(value) => formatCurrency(Number(value))} cursor={{ fill: '#f4f1eb' }} /><Bar dataKey="amount" fill="#e86f51" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div></div><div className="summary-grid"><div className="breakdown-card"><span className="eyebrow">By category</span><h2>Expense mix</h2>{categorySpend.map((item, index) => <div className="breakdown-row" key={item.name}><span><i className={`category-symbol symbol-${index}`} />{item.name}</span><strong>{formatCurrency(item.amount)}</strong></div>)}</div><div className="breakdown-card numbers"><span className="eyebrow">Snapshot</span><h2>Month to date</h2><div><span>Income</span><strong className="amount-income">{formatCurrency(stats.income)}</strong></div><div><span>Expenses</span><strong className="amount-expense">{formatCurrency(stats.expense)}</strong></div><div><span>Transactions</span><strong>{transactions.length}</strong></div></div></div></section>; }

function AddTransaction({ editing, categories, methods, accounts, onCancel, onSave, loading }: { editing: Transaction | null; categories: Category[]; methods: PaymentMethod[]; accounts: Account[]; onCancel: () => void; onSave: (draft: TransactionDraft) => void; loading: boolean }) { const [type, setType] = useState<TransactionType>(editing?.transaction_type || 'expense'); const [amount, setAmount] = useState(String(editing?.amount || '')); const [categoryId, setCategoryId] = useState(editing?.category_id || ''); const [methodId, setMethodId] = useState(editing?.payment_method_id || ''); const [accountId, setAccountId] = useState(editing?.account_id || ''); const [description, setDescription] = useState(editing?.description || ''); const [notes, setNotes] = useState(editing?.notes || ''); const [date, setDate] = useState(editing?.transaction_date || todayInDhaka()); const submit = (event: FormEvent) => { event.preventDefault(); const numeric = Number(amount); if (!numeric || numeric <= 0 || !categoryId || !methodId || !accountId) return; onSave({ transaction_type: type, amount: Math.abs(numeric), category_id: categoryId, payment_method_id: methodId, account_id: accountId, description, notes, transaction_date: date }); }; return <section className="page-view form-view"><button className="back-button" onClick={onCancel}><ArrowLeft size={18} /> Back</button><PageHeading eyebrow={editing ? 'Edit record' : 'New record'} title={editing ? 'Update transaction' : 'Add transaction'} /><form className="transaction-form" onSubmit={submit}><div className="segmented"><button type="button" className={type === 'expense' ? 'selected expense-select' : ''} onClick={() => setType('expense')}>Expense</button><button type="button" className={type === 'income' ? 'selected income-select' : ''} onClick={() => setType('income')}>Income</button></div><label className="amount-field"><span>Amount</span><div><b>৳</b><input required inputMode="decimal" min="0.01" step="0.01" type="number" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0" /></div></label><div className="form-grid"><label>Category<select required value={categoryId} onChange={(event) => setCategoryId(event.target.value)}><option value="">Choose category</option>{categories.filter((item) => item.type === type && item.is_active).map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label><label>Date<input required type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label><label>Payment method<select required value={methodId} onChange={(event) => setMethodId(event.target.value)}><option value="">Choose method</option>{methods.filter((item) => item.is_active).map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label><label>Account<select required value={accountId} onChange={(event) => setAccountId(event.target.value)}><option value="">Choose account</option>{accounts.filter((item) => item.is_active).map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label></div><label>Description<input value={description} onChange={(event) => setDescription(event.target.value)} placeholder={type === 'expense' ? 'What did you spend on?' : 'Where did it come from?'} /></label><label>Notes<textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Add context for future you" /></label><button className="primary-button submit-button" disabled={loading}>{loading ? 'Saving...' : editing ? 'Update transaction' : 'Save transaction'} <span>↗</span></button></form></section>; }

function Settings({ configured }: { configured: boolean }) { return <section className="page-view"><PageHeading eyebrow="Workspace" title="Settings" action={<button className="avatar large">HR</button>} /><div className="profile-card"><div className="profile-avatar">HR</div><div><strong>Hridoy</strong><span>Personal account</span></div><button className="icon-button"><ChevronDown size={18} /></button></div><div className="settings-list"><SettingRow icon={<WalletCards size={18} />} title="Currency" detail="Bangladeshi taka · BDT" /><SettingRow icon={<Download size={18} />} title="Export data" detail="Download a CSV of your records" /><SettingRow icon={<Sparkles size={18} />} title="Google Sheets sync" detail={configured ? 'Connected through Supabase' : 'Connect Supabase to enable sync'} status={configured ? '✓' : '!'} /><SettingRow icon={<LogOut size={18} />} title="Sign out" detail="End this session" danger /></div><div className="demo-note"><strong>{configured ? 'Cloud workspace' : 'Demo workspace'}</strong><span>{configured ? 'Your data is protected by Supabase Row Level Security.' : 'Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to connect your own secure database.'}</span></div></section>; }
function SettingRow({ icon, title, detail, danger, status }: { icon: React.ReactNode; title: string; detail: string; danger?: boolean; status?: string }) { return <button className={`setting-row ${danger ? 'danger' : ''}`}><span className="setting-icon">{icon}</span><span><strong>{title}</strong><small>{detail}</small></span>{status || <ChevronDown size={17} />}</button>; }

export default App;
