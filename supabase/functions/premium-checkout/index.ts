// Menyediakan sessi Stripe Checkout untuk langgan ResepiKita Premium.
// Produk/price dicipta dalam Stripe pada permintaan pertama supaya tiada tetapan manual.
import Stripe from 'npm:stripe@17.4.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

// Pelan: MYR14.50 sebulan (bulanan), MYR148.00 setahun (tahunan).
const PELAN = {
  bulanan: {
    nama: 'ResepiKita Premium Bulanan',
    desc: 'Langgan ResepiKita Premium untuk akses koleksi resipi dan idea menu harian, menu untuk jualan setiap minggu. Satu menu baru ukir senyuman ramai orang.',
    unit: 1450,
    interval: 'month',
  },
  tahunan: {
    nama: 'ResepiKita Premium Tahunan',
    desc: 'Langgan ResepiKita Premium untuk akses koleksi pelbagai jenis resipi istimewa zaman berzaman, tradisional sehingga ekslusif.',
    unit: 14800,
    interval: 'year',
  },
};

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

async function getOrCreateProduct(stripe, p) {
  const existing = await stripe.products.search({ query: `name:"${p.nama}"` });
  if (existing.data.length) return existing.data[0].id;
  const product = await stripe.products.create({ name: p.nama, description: p.desc });
  return product.id;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 200, headers: corsHeaders });
  try {
    if (req.method !== 'POST') return json({ error: 'Method tidak disokong' }, 405);
    const secret = Deno.env.get('STRIPE_SECRET_KEY');
    if (!secret) return json({ error: 'Stripe belum dikonfigur' }, 500);
    const stripe = new Stripe(secret);

    const { plan, profile, origin } = await req.json().catch(() => ({}));
    const p = PELAN[plan];
    if (!p) return json({ error: 'Pelan tidak sah' }, 400);
    if (!profile || typeof profile !== 'string' || profile.length > 64) {
      return json({ error: 'ID profil tidak sah' }, 400);
    }

    const productId = await getOrCreateProduct(stripe, p);
    const prices = await stripe.prices.list({ product: productId, active: true, limit: 10 });
    let priceId = prices.data.find((x) => x.unit_amount === p.unit && x.recurring?.interval === p.interval)?.id;
    if (!priceId) {
      const price = await stripe.prices.create({
        product: productId,
        currency: 'myr',
        unit_amount: p.unit,
        recurring: { interval: p.interval },
      });
      priceId = price.id;
    }

    const site = (origin || req.headers.get('origin') || '').replace(/\/+$/, '') || undefined;
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      client_reference_id: profile,
      metadata: { profile, plan },
      subscription_data: { metadata: { profile, plan } },
      allow_promotion_codes: true,
      success_url: `${site || 'https://example.com'}/#premium`,
      cancel_url: `${site || 'https://example.com'}/#premium`,
    });
    return json({ url: session.url });
  } catch (err) {
    return json({ error: err?.message || 'Ralat pelayan' }, 500);
  }
});
