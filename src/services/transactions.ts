import { supabase } from '../lib/supabase';
import type { DashboardStats, FilterState, Transaction, TransactionDraft } from '../types';

export const transactionService = {
  async list(filters: FilterState, limit = 30): Promise<Transaction[]> {
    if (!supabase) return [];
    let query = supabase.from('transactions').select('*, category:categories(*), payment_method:payment_methods(*), account:accounts(*)').is('deleted_at', null).order('transaction_date', { ascending: false }).limit(limit);
    if (filters.type !== 'all') query = query.eq('transaction_type', filters.type);
    if (filters.categoryId) query = query.eq('category_id', filters.categoryId);
    if (filters.month) query = query.gte('transaction_date', `${filters.month}-01`).lt('transaction_date', `${filters.month}-32`);
    if (filters.search.trim()) query = query.or(`description.ilike.%${filters.search.trim()}%,notes.ilike.%${filters.search.trim()}%`);
    const { data, error } = await query;
    if (error) throw error;
    return data ?? [];
  },
  async create(draft: TransactionDraft, userId: string) {
    if (!supabase) throw new Error('Supabase is not configured. Demo mode cannot persist records.');
    const { data, error } = await supabase.from('transactions').insert({ ...draft, user_id: userId, sync_status: 'pending' }).select('*, category:categories(*), payment_method:payment_methods(*), account:accounts(*)').single();
    if (error) throw error;
    return data as Transaction;
  },
  async update(id: string, draft: TransactionDraft) {
    if (!supabase) throw new Error('Supabase is not configured. Demo mode cannot persist records.');
    const { data, error } = await supabase.from('transactions').update({ ...draft, sync_status: 'pending', sync_error: null }).eq('id', id).select('*, category:categories(*), payment_method:payment_methods(*), account:accounts(*)').single();
    if (error) throw error;
    return data as Transaction;
  },
  async remove(id: string) {
    if (!supabase) throw new Error('Supabase is not configured. Demo mode cannot persist records.');
    const { error } = await supabase.from('transactions').update({ deleted_at: new Date().toISOString(), sync_status: 'pending' }).eq('id', id);
    if (error) throw error;
  },
  async dashboard(month: string): Promise<DashboardStats> {
    if (!supabase) return { income: 0, expense: 0, balance: 0, transactionCount: 0 };
    const { data, error } = await supabase.rpc('get_dashboard_stats', { target_month: `${month}-01` });
    if (error) throw error;
    return data as DashboardStats;
  },
};
