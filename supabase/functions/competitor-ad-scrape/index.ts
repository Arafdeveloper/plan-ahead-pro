// Scrape Facebook Ad Library for a given advertiser via Apify
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';

const APIFY_TOKEN = Deno.env.get('APIFY_API_TOKEN');
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
// curious_coder/facebook-ads-library-scraper
const APIFY_ACTOR = 'curious_coder~facebook-ads-library-scraper';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    if (!APIFY_TOKEN) {
      return json({ error: 'APIFY_API_TOKEN not configured. Add it in Lovable Cloud secrets.' }, 400);
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) return json({ error: 'Unauthorized' }, 401);

    const anon = createClient(SUPABASE_URL, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: claims } = await anon.auth.getClaims(authHeader.replace('Bearer ', ''));
    if (!claims?.claims?.sub) return json({ error: 'Unauthorized' }, 401);

    const admin = createClient(SUPABASE_URL, SERVICE_KEY);
    const { advertiser_id } = await req.json();
    if (!advertiser_id) return json({ error: 'advertiser_id required' }, 400);

    const { data: advertiser, error: advErr } = await admin
      .from('competitor_advertisers').select('*').eq('id', advertiser_id).single();
    if (advErr || !advertiser) return json({ error: 'Advertiser not found' }, 404);

    // Build Ad Library URL
    const country = advertiser.country || 'US';
    const searchUrl = advertiser.page_id
      ? `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=${country}&view_all_page_id=${advertiser.page_id}`
      : `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=${country}&q=${encodeURIComponent(advertiser.page_name)}`;

    // Trigger Apify actor synchronously
    const apifyRes = await fetch(
      `https://api.apify.com/v2/acts/${APIFY_ACTOR}/run-sync-get-dataset-items?token=${APIFY_TOKEN}&timeout=120`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          urls: [{ url: searchUrl }],
          count: 30,
          scrapePageAds: {
            active_status: 'active',
          },
          'scrapeAdDetails': true,
        }),
      },
    );

    if (!apifyRes.ok) {
      const errText = await apifyRes.text();
      return json({ error: `Apify error ${apifyRes.status}: ${errText.slice(0, 400)}` }, 502);
    }

    const items: any[] = await apifyRes.json();
    const now = new Date();
    let upserted = 0;

    for (const item of items) {
      const archiveId = String(item.ad_archive_id || item.adArchiveID || item.id || '');
      if (!archiveId) continue;

      const startTs = item.start_date || item.startDate || item.ad_delivery_start_time;
      const startDate = startTs ? new Date(typeof startTs === 'number' ? startTs * 1000 : startTs) : null;
      const daysRunning = startDate ? Math.max(1, Math.floor((now.getTime() - startDate.getTime()) / 86400000)) : 0;

      const snapshot = item.snapshot || item;
      const body = snapshot?.body?.text || snapshot?.link_description || item.body || '';
      const title = snapshot?.title || snapshot?.link_title || item.title || '';
      const cta = snapshot?.cta_text || item.cta_text || '';
      const landing = snapshot?.link_url || item.link_url || '';
      const thumb = snapshot?.images?.[0]?.original_image_url ||
                    snapshot?.videos?.[0]?.video_preview_image_url ||
                    snapshot?.cards?.[0]?.original_image_url || null;
      const video = snapshot?.videos?.[0]?.video_sd_url || snapshot?.videos?.[0]?.video_hd_url || null;
      const creativeType = video ? 'video' : (snapshot?.cards?.length ? 'carousel' : 'image');

      // Heuristic spend estimate: $50-200/day baseline scaled by days running
      const baseLow = 30, baseHigh = 150;
      const spendMin = baseLow * daysRunning;
      const spendMax = baseHigh * daysRunning;

      await admin.from('competitor_ads').upsert({
        workspace_id: advertiser.workspace_id,
        advertiser_id: advertiser.id,
        ad_archive_id: archiveId,
        ad_start_date: startDate,
        last_seen: now.toISOString(),
        days_running: daysRunning,
        is_active: item.is_active ?? true,
        is_winner: daysRunning >= 14,
        creative_type: creativeType,
        thumbnail_url: thumb,
        video_url: video,
        headline: title,
        body_text: body,
        cta_text: cta,
        landing_url: landing,
        page_name: item.page_name || snapshot?.page_name || advertiser.page_name,
        publisher_platforms: item.publisher_platforms || [],
        estimated_spend_min: spendMin,
        estimated_spend_max: spendMax,
        raw: item,
      }, { onConflict: 'workspace_id,ad_archive_id' });
      upserted++;
    }

    await admin.from('competitor_advertisers')
      .update({ last_synced_at: now.toISOString() })
      .eq('id', advertiser_id);

    return json({ ok: true, count: upserted });
  } catch (e) {
    return json({ error: String(e?.message || e) }, 500);
  }
});

function json(body: any, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
