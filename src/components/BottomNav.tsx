import { BarChart3, Home, ListFilter, Plus, Settings } from 'lucide-react';

interface Props { active: string; onChange: (view: string) => void; }

export function BottomNav({ active, onChange }: Props) {
  const items = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'transactions', label: 'Transactions', icon: ListFilter },
    { id: 'summary', label: 'Summary', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];
  return <nav className="bottom-nav" aria-label="Primary navigation">
    {items.slice(0, 2).map(({ id, label, icon: Icon }) => <button key={id} className={active === id ? 'nav-item active' : 'nav-item'} onClick={() => onChange(id)}><Icon size={20} /><span>{label}</span></button>)}
    <button className="add-nav" aria-label="Add transaction" onClick={() => onChange('add')}><Plus size={26} /></button>
    {items.slice(2).map(({ id, label, icon: Icon }) => <button key={id} className={active === id ? 'nav-item active' : 'nav-item'} onClick={() => onChange(id)}><Icon size={20} /><span>{label}</span></button>)}
  </nav>;
}
