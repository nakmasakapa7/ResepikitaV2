import {createClient} from '@supabase/supabase-js';

const url=import.meta.env.VITE_SUPABASE_URL;
const key=import.meta.env.VITE_SUPABASE_ANON_KEY;

/* Tiada sesi log masuk: klien tanpa session persistence. batal = null, app guna localStorage. */
export const sb=url&&key?createClient(url,key,{auth:{persistSession:false}}):null;
