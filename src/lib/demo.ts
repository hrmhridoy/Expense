import type { Account, Category, PaymentMethod, Transaction } from '../types';

export const demoCategories: Category[] = [
  { id: 'food', name: 'Food', type: 'expense', icon: 'utensils', is_active: true },
  { id: 'transport', name: 'Transport', type: 'expense', icon: 'train-front', is_active: true },
  { id: 'shopping', name: 'Shopping', type: 'expense', icon: 'shopping-bag', is_active: true },
  { id: 'bills', name: 'Bills', type: 'expense', icon: 'receipt', is_active: true },
  { id: 'salary', name: 'Salary', type: 'income', icon: 'briefcase-business', is_active: true },
  { id: 'freelance', name: 'Freelance', type: 'income', icon: 'laptop', is_active: true },
];

export const demoMethods: PaymentMethod[] = [
  { id: 'cash', name: 'Cash', is_active: true },
  { id: 'bank', name: 'Bank account', is_active: true },
  { id: 'bkash', name: 'bKash', is_active: true },
];

export const demoAccounts: Account[] = [
  { id: 'wallet', name: 'Cash wallet', account_type: 'cash', opening_balance: 5000, is_active: true },
  { id: 'main-bank', name: 'Main bank', account_type: 'bank', opening_balance: 25000, is_active: true },
];

export const demoTransactions: Transaction[] = [
  { id: '1', user_id: 'demo', transaction_type: 'income', amount: 50000, category_id: 'salary', payment_method_id: 'bank', account_id: 'main-bank', description: 'August salary', notes: null, transaction_date: '2026-08-01', created_at: '2026-08-01T08:00:00Z', deleted_at: null, sync_status: 'synced', category: demoCategories[4], payment_method: demoMethods[1], account: demoAccounts[1] },
  { id: '2', user_id: 'demo', transaction_type: 'expense', amount: 5200, category_id: 'food', payment_method_id: 'cash', account_id: 'wallet', description: 'Groceries & lunch', notes: null, transaction_date: '2026-08-17', created_at: '2026-08-17T09:00:00Z', deleted_at: null, sync_status: 'synced', category: demoCategories[0], payment_method: demoMethods[0], account: demoAccounts[0] },
  { id: '3', user_id: 'demo', transaction_type: 'expense', amount: 4100, category_id: 'shopping', payment_method_id: 'bank', account_id: 'main-bank', description: 'Household supplies', notes: null, transaction_date: '2026-08-14', created_at: '2026-08-14T09:00:00Z', deleted_at: null, sync_status: 'pending', category: demoCategories[2], payment_method: demoMethods[1], account: demoAccounts[1] },
  { id: '4', user_id: 'demo', transaction_type: 'expense', amount: 2300, category_id: 'transport', payment_method_id: 'bkash', account_id: 'main-bank', description: 'Ride shares', notes: null, transaction_date: '2026-08-11', created_at: '2026-08-11T09:00:00Z', deleted_at: null, sync_status: 'synced', category: demoCategories[1], payment_method: demoMethods[2], account: demoAccounts[1] },
];
