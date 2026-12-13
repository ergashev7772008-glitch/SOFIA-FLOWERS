import {createClient} from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const customerAuth = url && key ? createClient(url, key, {auth: {flowType: 'pkce'}}).auth : null;

export async function customerHeaders(): Promise<Record<string, string>> {
  const session = await customerAuth?.getSession();
  if (session?.error) throw session.error;
  const token = session?.data.session?.access_token;
  return token ? {Authorization: 'Bearer ' + token} : {};
}
