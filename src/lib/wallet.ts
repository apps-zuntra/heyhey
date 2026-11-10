import { supabase } from './supabase';

/** Asks the google-wallet-pass Edge Function for a "Save to Google Wallet" link. */
export async function googleWalletSaveUrl(slug: string): Promise<string> {
  if (!supabase) throw new Error('Cloud storage is not configured.');
  const { data, error } = await supabase.functions.invoke('google-wallet-pass', { body: { slug } });
  if (error) {
    let message = '';
    try { message = (await (error as { context?: Response }).context?.json())?.error || ''; } catch { /* body unreadable */ }
    throw new Error(message || 'Google Wallet could not be reached. Try again in a moment.');
  }
  if (!data?.saveUrl) throw new Error('Google Wallet did not return a link.');
  return data.saveUrl as string;
}
