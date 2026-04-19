// Column definitions for the customizable Ads Performance table

export interface AdColumnDef {
  key: string;
  label: string;
  category: string;
  sticky?: boolean;
  locked?: boolean;
  format: 'text' | 'number' | 'currency' | 'percent' | 'roas' | 'action' | 'cost_per_action' | 'toggle' | 'ranking' | 'two_line' | 'time';
  actionType?: string; // for action/cost_per_action format
  metaRawKey?: string; // key inside meta_raw
  width?: number;
}

export const ALL_COLUMNS: AdColumnDef[] = [
  // Default sticky columns
  { key: 'toggle', label: 'Off/On', category: 'default', sticky: true, locked: true, format: 'toggle', width: 60 },
  { key: 'campaign_name', label: 'Campaign Name', category: 'default', sticky: true, locked: true, format: 'text', width: 240 },

  // Default visible
  { key: 'results', label: 'Results', category: 'default', format: 'two_line' },
  { key: 'cost_per_result', label: 'Cost Per Result', category: 'default', format: 'two_line' },
  { key: 'orders_created', label: 'Orders Created', category: 'default', format: 'action', actionType: 'onsite_conversion.purchase' },
  { key: 'spend', label: 'Amount Spent', category: 'default', format: 'currency' },
  { key: 'roas', label: 'ROAS', category: 'default', format: 'roas' },
  { key: 'ctr', label: 'CTR (all)', category: 'default', format: 'percent' },
  { key: 'lpv_rate', label: 'LPV Rate / Link Clicks', category: 'default', format: 'percent' },

  // Performance
  { key: 'impressions', label: 'Impressions', category: 'Performance', format: 'number' },
  { key: 'reach', label: 'Reach', category: 'Performance', format: 'number', metaRawKey: 'reach' },
  { key: 'frequency', label: 'Frequency', category: 'Performance', format: 'number', metaRawKey: 'frequency' },
  { key: 'cpm', label: 'CPM', category: 'Performance', format: 'currency', metaRawKey: 'cpm' },
  { key: 'cpc', label: 'CPC', category: 'Performance', format: 'currency', metaRawKey: 'cpc' },
  { key: 'unique_clicks', label: 'Unique Clicks', category: 'Performance', format: 'number', metaRawKey: 'unique_clicks' },
  { key: 'unique_ctr', label: 'Unique CTR', category: 'Performance', format: 'percent', metaRawKey: 'unique_ctr' },
  { key: 'clicks', label: 'Clicks', category: 'Performance', format: 'number' },

  // Conversions
  { key: 'purchases', label: 'Website Purchases', category: 'Conversions', format: 'action', actionType: 'purchase' },
  { key: 'cost_per_purchase', label: 'Cost Per Purchase', category: 'Conversions', format: 'cost_per_action', actionType: 'purchase' },
  { key: 'orders_created_conv', label: 'Orders Created (Messaging)', category: 'Conversions', format: 'action', actionType: 'onsite_conversion.purchase' },
  { key: 'cost_per_order_created', label: 'Cost Per Order Created', category: 'Conversions', format: 'cost_per_action', actionType: 'onsite_conversion.purchase' },
  { key: 'add_to_cart', label: 'Add to Cart', category: 'Conversions', format: 'action', actionType: 'add_to_cart' },
  { key: 'cost_per_atc', label: 'Cost Per ATC', category: 'Conversions', format: 'cost_per_action', actionType: 'add_to_cart' },
  { key: 'initiate_checkout', label: 'Checkout Initiated', category: 'Conversions', format: 'action', actionType: 'initiate_checkout' },
  { key: 'view_content', label: 'Content Views', category: 'Conversions', format: 'action', actionType: 'view_content' },
  { key: 'add_payment_info', label: 'Payment Info Added', category: 'Conversions', format: 'action', actionType: 'add_payment_info' },

  // Leads
  { key: 'meta_form_leads', label: 'Meta Form Leads', category: 'Leads', format: 'action', actionType: 'leadgen_grouped' },
  { key: 'cost_per_form_lead', label: 'Cost Per Form Lead', category: 'Leads', format: 'cost_per_action', actionType: 'leadgen_grouped' },
  { key: 'whatsapp_leads', label: 'WhatsApp Leads', category: 'Leads', format: 'action', actionType: 'onsite_conversion.messaging_conversation_started_7d' },
  { key: 'cost_per_wa_lead', label: 'Cost Per WhatsApp Lead', category: 'Leads', format: 'cost_per_action', actionType: 'onsite_conversion.messaging_conversation_started_7d' },
  { key: 'message_leads', label: 'Message Leads', category: 'Leads', format: 'action', actionType: 'onsite_conversion.messaging_first_reply' },
  { key: 'cost_per_msg_lead', label: 'Cost Per Message Lead', category: 'Leads', format: 'cost_per_action', actionType: 'onsite_conversion.messaging_first_reply' },

  // Traffic
  { key: 'landing_page_views', label: 'Landing Page Views', category: 'Traffic', format: 'action', actionType: 'landing_page_view' },
  { key: 'cost_per_lpv', label: 'Cost Per LPV', category: 'Traffic', format: 'cost_per_action', actionType: 'landing_page_view' },
  { key: 'outbound_clicks', label: 'Outbound Clicks', category: 'Traffic', format: 'action', actionType: 'outbound_click' },
  { key: 'outbound_ctr', label: 'Outbound CTR', category: 'Traffic', format: 'percent', metaRawKey: 'outbound_clicks_ctr' },
  { key: 'link_clicks', label: 'Link Clicks', category: 'Traffic', format: 'action', actionType: 'link_click' },

  // Engagement
  { key: 'post_engagement', label: 'Post Engagements', category: 'Engagement', format: 'action', actionType: 'post_engagement' },
  { key: 'cost_per_engagement', label: 'Cost Per Engagement', category: 'Engagement', format: 'cost_per_action', actionType: 'post_engagement' },
  { key: 'page_likes', label: 'Page Likes', category: 'Engagement', format: 'action', actionType: 'like' },
  { key: 'comments', label: 'Comments', category: 'Engagement', format: 'action', actionType: 'comment' },
  { key: 'shares', label: 'Shares', category: 'Engagement', format: 'action', actionType: 'post' },

  // Video
  { key: 'video_views', label: 'Video Views', category: 'Video', format: 'action', actionType: 'video_view' },
  { key: 'thruplay', label: 'ThruPlay Views', category: 'Video', format: 'number', metaRawKey: 'video_thruplay_watched_actions' },
  { key: 'video_p25', label: '25% Watched', category: 'Video', format: 'number', metaRawKey: 'video_p25_watched_actions' },
  { key: 'video_p50', label: '50% Watched', category: 'Video', format: 'number', metaRawKey: 'video_p50_watched_actions' },
  { key: 'video_p75', label: '75% Watched', category: 'Video', format: 'number', metaRawKey: 'video_p75_watched_actions' },
  { key: 'video_p100', label: '100% Watched', category: 'Video', format: 'number', metaRawKey: 'video_p100_watched_actions' },
  { key: 'video_avg_time', label: 'Avg Watch Time', category: 'Video', format: 'time', metaRawKey: 'video_avg_time_watched_actions' },

  // Quality Ranking
  { key: 'quality_ranking', label: 'Quality Ranking', category: 'Quality Ranking', format: 'ranking', metaRawKey: 'quality_ranking' },
  { key: 'engagement_rate_ranking', label: 'Engagement Rate Ranking', category: 'Quality Ranking', format: 'ranking', metaRawKey: 'engagement_rate_ranking' },
  { key: 'conversion_rate_ranking', label: 'Conversion Rate Ranking', category: 'Quality Ranking', format: 'ranking', metaRawKey: 'conversion_rate_ranking' },
];

export const DEFAULT_COLUMN_KEYS = [
  'toggle', 'campaign_name', 'results', 'cost_per_result',
  'orders_created', 'spend', 'roas', 'ctr', 'lpv_rate',
];

export const COLUMN_PRESETS: Record<string, { label: string; keys: string[] }> = {
  default: {
    label: 'Default',
    keys: DEFAULT_COLUMN_KEYS,
  },
  performance: {
    label: 'Performance & Clicks',
    keys: ['toggle', 'campaign_name', 'spend', 'impressions', 'clicks', 'ctr', 'cpc', 'cpm', 'unique_clicks', 'unique_ctr', 'reach', 'frequency'],
  },
  delivery: {
    label: 'Delivery',
    keys: ['toggle', 'campaign_name', 'spend', 'impressions', 'reach', 'frequency', 'cpm', 'roas'],
  },
  engagement: {
    label: 'Engagement',
    keys: ['toggle', 'campaign_name', 'spend', 'post_engagement', 'cost_per_engagement', 'page_likes', 'comments', 'shares'],
  },
  video: {
    label: 'Video Engagement',
    keys: ['toggle', 'campaign_name', 'spend', 'video_views', 'thruplay', 'video_p25', 'video_p50', 'video_p75', 'video_p100', 'video_avg_time'],
  },
};

export function getColumnDef(key: string): AdColumnDef | undefined {
  return ALL_COLUMNS.find(c => c.key === key);
}

export function getCategories(): string[] {
  const cats = new Set<string>();
  ALL_COLUMNS.forEach(c => {
    if (c.category !== 'default') cats.add(c.category);
  });
  return Array.from(cats);
}

// Helpers to extract data from meta_raw
export function getAction(metaRaw: any, actionType: string): number {
  if (!metaRaw?.actions) return 0;
  const action = metaRaw.actions.find((a: any) => a.action_type === actionType);
  return action ? parseInt(action.value || '0') : 0;
}

export function getActionValue(metaRaw: any, actionType: string): number {
  if (!metaRaw?.action_values) return 0;
  const action = metaRaw.action_values.find((a: any) => a.action_type === actionType);
  return action ? parseFloat(action.value || '0') : 0;
}

export function getCostPerAction(metaRaw: any, actionType: string): number {
  if (!metaRaw?.cost_per_action_type) return 0;
  const action = metaRaw.cost_per_action_type.find((a: any) => a.action_type === actionType);
  return action ? parseFloat(action.value || '0') : 0;
}

export function getMetaRawValue(metaRaw: any, key: string): any {
  if (!metaRaw) return null;
  const val = metaRaw[key];
  if (Array.isArray(val) && val.length > 0) return parseFloat(val[0]?.value || '0');
  if (typeof val === 'number') return val;
  if (typeof val === 'string') return val;
  return val;
}

// Determine primary conversion type based on objective
export function getPrimaryConversion(metaRaw: any, objective?: string): { count: number; label: string; actionType: string } {
  const objectiveMap: Record<string, { actionType: string; label: string }> = {
    'OUTCOME_SALES': { actionType: 'purchase', label: 'Purchases' },
    'CONVERSIONS': { actionType: 'purchase', label: 'Purchases' },
    'OUTCOME_LEADS': { actionType: 'leadgen_grouped', label: 'Leads' },
    'LEAD_GENERATION': { actionType: 'leadgen_grouped', label: 'Leads' },
    'OUTCOME_TRAFFIC': { actionType: 'link_click', label: 'Link Clicks' },
    'LINK_CLICKS': { actionType: 'link_click', label: 'Link Clicks' },
    'OUTCOME_ENGAGEMENT': { actionType: 'post_engagement', label: 'Engagements' },
    'POST_ENGAGEMENT': { actionType: 'post_engagement', label: 'Engagements' },
    'OUTCOME_AWARENESS': { actionType: 'reach', label: 'Reach' },
    'REACH': { actionType: 'reach', label: 'Reach' },
    'VIDEO_VIEWS': { actionType: 'video_view', label: 'Video Views' },
    'MESSAGES': { actionType: 'onsite_conversion.messaging_first_reply', label: 'Messages' },
  };

  if (objective && objectiveMap[objective]) {
    const { actionType, label } = objectiveMap[objective];
    const count = actionType === 'reach'
      ? getMetaRawValue(metaRaw, 'reach') || 0
      : getAction(metaRaw, actionType);
    return { count, label, actionType };
  }

  // Fallback: find highest value action
  const priorities = ['purchase', 'leadgen_grouped', 'link_click', 'landing_page_view', 'post_engagement'];
  for (const at of priorities) {
    const count = getAction(metaRaw, at);
    if (count > 0) {
      const labels: Record<string, string> = {
        purchase: 'Purchases', leadgen_grouped: 'Leads', link_click: 'Link Clicks',
        landing_page_view: 'LPV', post_engagement: 'Engagements',
      };
      return { count, label: labels[at] || at, actionType: at };
    }
  }

  return { count: 0, label: 'Results', actionType: '' };
}
