import { ArrowDownLeft, ArrowUpRight, CircleHelp, MoreHorizontal } from 'lucide-react';
import type { Transaction } from '../types';
import { formatCurrency, formatDate } from '../lib/format';

interface Props {
  transaction: Transaction;
  onEdit?: (transaction: Transaction) => void;
  onDelete?: (transaction: Transaction) => void;
}

export function TransactionRow({ transaction, onEdit, onDelete }: Props) {
  const income = transaction.transaction_type === 'income';
  return (
    <article className="transaction-row">
      <div className={`transaction-icon ${income ? 'income-icon' : ''}`} aria-hidden="true">
        {income ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
      </div>
      <div className="transaction-copy">
        <strong>{transaction.description || transaction.category?.name || 'Untitled transaction'}</strong>
        <span>{transaction.category?.name || 'Uncategorised'} <i>·</i> {formatDate(transaction.transaction_date)}</span>
        <small>{transaction.payment_method?.name || 'Account'} {transaction.account?.name ? `· ${transaction.account.name}` : ''}</small>
      </div>
      <div className="transaction-end">
        <strong className={income ? 'amount-income' : 'amount-expense'}>{formatCurrency(transaction.amount, true)}</strong>
        <span className={`sync-dot ${transaction.sync_status}`} title={`Sync ${transaction.sync_status}`} />
        {(onEdit || onDelete) && <div className="row-actions"><button className="icon-button" aria-label="More transaction actions" onClick={() => onEdit?.(transaction)}><MoreHorizontal size={18} /></button></div>}
      </div>
      {!transaction.category?.name && <CircleHelp className="muted-icon" size={14} aria-label="Missing category" />}
    </article>
  );
}
