export type TransactionType = 'income' | 'expense';
export type SyncStatus = 'pending' | 'synced' | 'failed';

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  icon: string | null;
  is_active: boolean;
}

export interface PaymentMethod {
  id: string;
  name: string;
  is_active: boolean;
}

export interface Account {
  id: string;
  name: string;
  account_type: string | null;
  opening_balance: number;
  is_active: boolean;
}

export interface Transaction {
  id: string;
  user_id: string;
  transaction_type: TransactionType;
  amount: number;
  category_id: string | null;
  payment_method_id: string | null;
  account_id: string | null;
  description: string | null;
  notes: string | null;
  transaction_date: string;
  created_at: string;
  deleted_at: string | null;
  sync_status: SyncStatus;
  category?: Category | null;
  payment_method?: PaymentMethod | null;
  account?: Account | null;
}

export interface TransactionDraft {
  transaction_type: TransactionType;
  amount: number;
  category_id: string;
  payment_method_id: string;
  account_id: string;
  description: string;
  notes: string;
  transaction_date: string;
}

export interface DashboardStats {
  income: number;
  expense: number;
  balance: number;
  transactionCount: number;
}

export interface CategorySpend {
  name: string;
  amount: number;
  icon: string;
}

export interface FilterState {
  search: string;
  type: 'all' | TransactionType;
  categoryId: string;
  month: string;
}
