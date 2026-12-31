// Webhook Stripe: segerakkan status langgan Premium ResepiKita.
// Stripe memanggil function ini bila bayaran berjaya, diperbaharui atau dibatalkan.
import Stripe from 'npm:stripe@17.4.0';
import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey, Stripe-Signature',
};

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 200, headers: corsHeaders });
  try {
    if (req.method !== 'POST') return json({ error: 'Method tidak disokong' }, 405);
    const secretKey = Deno.env.get('STRIPE_SECRET_KEY');
    const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!secretKey || !webhookSecret || !supabaseUrl || !serviceKey) {
      return json({ error: 'Webhook belum dikonfigur' }, 500);
    }
    const stripe = new Stripe(secretKey);
    const signature = req.headers.get('Stripe-Signature') || '';
    const body = await req.text();
    let event;
    try {
      event = await stripe.webhooks.constructEventAsync(body, signature, webhookSecret);
    } catch {
      return json({ error: 'Tandatangan webhook tidak sah' }, 400);
    }
    const db = createClient(supabaseUrl, serviceKey);
    const now = Date.now();

    if (event.type === 'checkout.session.completed') {
      const s = event.data.object;
      const profile = s.metadata?.profile || s.client_reference_id;
      const plan = s.metadata?.plan || null;
      if (s.subscription && profile) {
        await db.from('premium').upsert({ id: profile, aktif: true, plan, sub: s.subscription, at: now });
      }
    } else if (/^customer\.subscription\.(updated|deleted)$/.test(event.type)) {
      const sub = event.data.object;
      const profile = sub.metadata?.profile;
      const active = ['active', 'trialing', 'past_due'].includes(sub.status);
      if (profile) {
        await db.from('premium').upsert({ id: profile, aktif: active, plan: sub.metadata?.plan || null, sub: sub.id, at: now });
      }
    }
    return json({ received: true });
  } catch (err) {
    return json({ error: err?.message || 'Ralat pelayan' }, 500);
  }
});
