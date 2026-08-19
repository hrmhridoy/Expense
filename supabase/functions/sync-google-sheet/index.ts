import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const batchSize = Math.min(Number((await request.json().catch(() => ({}))).batchSize || 50), 50);
    const { data: pending, error: fetchError } = await admin.from('transactions').select('*, category:categories(name), payment_method:payment_methods(name), account:accounts(name)').in('sync_status', ['pending', 'failed']).order('created_at').limit(batchSize);
    if (fetchError) throw fetchError;
    if (!pending?.length) return json({ synced: 0 });
    const syncUrl = `${Deno.env.get('GOOGLE_SYNC_URL')!}?secret=${encodeURIComponent(Deno.env.get('GOOGLE_SYNC_SECRET')!)}`;
    const response = await fetch(syncUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ transactions: pending }) });
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error(result.error || 'Google Apps Script rejected the batch');
    const syncedAt = new Date().toISOString();
    const ids = pending.map((transaction) => transaction.id);
    const { error: updateError } = await admin.from('transactions').update({ sync_status: 'synced', sync_error: null, synced_at: syncedAt }).in('id', ids);
    if (updateError) throw updateError;
    return json({ synced: ids.length, syncedAt });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown synchronization error';
    return json({ error: message }, 500);
  }
});
