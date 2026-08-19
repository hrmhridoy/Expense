import { supabase } from '../lib/supabase';

export const syncService = {
  async retryPending() {
    if (!supabase) return;
    await supabase.functions.invoke('sync-google-sheet', { body: { batchSize: 50 } });
  },
};
