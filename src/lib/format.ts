export const formatCurrency = (amount: number, signed = false) => {
  const value = new Intl.NumberFormat('en-BD', {
    style: 'currency',
    currency: 'BDT',
    maximumFractionDigits: 0,
  }).format(Math.abs(amount));
  if (!signed) return value;
  return `${amount >= 0 ? '+' : '-'}${value}`;
};

export const formatDate = (date: string) => new Intl.DateTimeFormat('en-BD', {
  month: 'short',
  day: 'numeric',
}).format(new Date(`${date}T12:00:00`));

export const monthLabel = (month: string) => new Intl.DateTimeFormat('en-BD', {
  month: 'long',
  year: 'numeric',
}).format(new Date(`${month}-01T12:00:00`));

export const currentMonth = () => new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Dhaka',
  year: 'numeric',
  month: '2-digit',
}).format(new Date());

export const todayInDhaka = () => new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Dhaka',
}).format(new Date());
