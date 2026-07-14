// Column definitions for the customizable Ads Performance table.
// Mirrors Meta Ads Manager's "Customize Columns" catalogue (Performance,
// Engagement, Video, Clicks, Awareness, Conversions, Settings, etc.).

export interface AdColumnDef {
  key: string;
  label: string;
  category: string;
  subcategory?: string;
  sticky?: boolean;
  locked?: boolean;
  format:
    | 'text'
    | 'number'
    | 'currency'
    | 'percent'
    | 'roas'
    | 'action'
    | 'action_value'
    | 'cost_per_action'
    | 'toggle'
    | 'ranking'
    | 'two_line'
    | 'time'
    | 'datetime'
    | 'duration_secs'
    | 'score'
    | 'custom';
  actionType?: string;     // for action / action_value / cost_per_action
  metaRawKey?: string;     // key inside meta_raw
  rowKey?: string;         // direct column on ad_metrics row
  width?: number;
  // For format === 'custom': computed from two other columns.
  formula?: {
    a: string;                 // column key of operand A
    op: '+' | '-' | '*' | '/';
    b: string;                 // column key of operand B
    outputFormat: 'number' | 'currency' | 'percent';
  };
  isCustom?: boolean;
}

// ---------------------------------------------------------------------------
// Standard conversion event types (Meta pixel + on-Meta events). For each we
// generate three columns: count, cost per, conversion value.
// ---------------------------------------------------------------------------
const STD_CONVERSIONS: Array<{ type: string; label: string }> = [
  { type: 'purchase', label: 'Purchases' },
  { type: 'add_to_cart', label: 'Adds to Cart' },
  { type: 'initiate_checkout', label: 'Checkouts Initiated' },
  { type: 'add_payment_info', label: 'Payment Info Added' },
  { type: 'view_content', label: 'Content Views' },
  { type: 'search', label: 'Searches' },
  { type: 'lead', label: 'Leads' },
  { type: 'complete_registration', label: 'Registrations Completed' },
  { type: 'subscribe', label: 'Subscriptions' },
  { type: 'start_trial', label: 'Trials Started' },
  { type: 'contact', label: 'Contacts' },
  { type: 'customize_product', label: 'Products Customized' },
  { type: 'donate', label: 'Donations' },
  { type: 'find_location', label: 'Locations Found' },
  { type: 'schedule', label: 'Schedules' },
  { type: 'submit_application', label: 'Applications Submitted' },
];

const conversionColumns: AdColumnDef[] = STD_CONVERSIONS.flatMap(({ type, label }) => [
  { key: `conv_${type}`, label, category: 'Conversions', subcategory: 'Standard events', format: 'action', actionType: type },
  { key: `conv_${type}_cost`, label: `Cost per ${label.replace(/s$/, '')}`, category: 'Conversions', subcategory: 'Standard events', format: 'cost_per_action', actionType: type },
  { key: `conv_${type}_value`, label: `${label} Conversion Value`, category: 'Conversions', subcategory: 'Standard events', format: 'action_value', actionType: type },
]);

export const ALL_COLUMNS: AdColumnDef[] = [
  // -------------------------------------------------------------- Default
  { key: 'toggle', label: 'Off/On', category: 'default', sticky: true, locked: true, format: 'toggle', width: 60 },
  { key: 'campaign_name', label: 'Campaign Name', category: 'default', sticky: true, locked: true, format: 'text', width: 240 },

  // Default visible block — matches Ads Manager's first view
  { key: 'results', label: 'Results', category: 'default', format: 'two_line' },
  { key: 'cost_per_result', label: 'Cost Per Result', category: 'default', format: 'two_line' },
  { key: 'orders_created', label: 'Orders Created', category: 'default', format: 'action', actionType: 'onsite_conversion.messaging_order_created_v2' },
  { key: 'spend', label: 'Amount Spent', category: 'default', format: 'currency', rowKey: 'spend' },
  { key: 'roas', label: 'ROAS', category: 'default', format: 'roas' },
  { key: 'ctr', label: 'CTR (all)', category: 'default', format: 'percent', metaRawKey: 'ctr' },
  { key: 'lpv_rate', label: 'LPV Rate / Link Clicks', category: 'default', format: 'percent' },

  // -------------------------------------------------------------- Performance
  { key: 'impressions', label: 'Impressions', category: 'Performance', subcategory: 'Delivery', format: 'number', rowKey: 'impressions' },
  { key: 'reach', label: 'Reach', category: 'Performance', subcategory: 'Delivery', format: 'number', metaRawKey: 'reach' },
  { key: 'frequency', label: 'Frequency', category: 'Performance', subcategory: 'Delivery', format: 'number', metaRawKey: 'frequency' },
  { key: 'cpm', label: 'CPM (Cost per 1,000 Impr.)', category: 'Performance', subcategory: 'Delivery', format: 'currency', metaRawKey: 'cpm' },
  { key: 'cpp', label: 'CPP (Cost per 1,000 Reached)', category: 'Performance', subcategory: 'Delivery', format: 'currency', metaRawKey: 'cpp' },
  { key: 'quality_ranking', label: 'Quality Ranking', category: 'Performance', subcategory: 'Ad Relevance Diagnostics', format: 'ranking', metaRawKey: 'quality_ranking' },
  { key: 'engagement_rate_ranking', label: 'Engagement Rate Ranking', category: 'Performance', subcategory: 'Ad Relevance Diagnostics', format: 'ranking', metaRawKey: 'engagement_rate_ranking' },
  { key: 'conversion_rate_ranking', label: 'Conversion Rate Ranking', category: 'Performance', subcategory: 'Ad Relevance Diagnostics', format: 'ranking', metaRawKey: 'conversion_rate_ranking' },
  { key: 'estimated_ad_recallers', label: 'Estimated Ad Recall Lift (People)', category: 'Performance', subcategory: 'Brand Awareness', format: 'number', metaRawKey: 'estimated_ad_recallers' },
  { key: 'estimated_ad_recall_rate', label: 'Estimated Ad Recall Lift Rate', category: 'Performance', subcategory: 'Brand Awareness', format: 'percent', metaRawKey: 'estimated_ad_recall_rate' },
  { key: 'cost_per_estimated_ad_recallers', label: 'Cost per Estimated Ad Recall Lift', category: 'Performance', subcategory: 'Brand Awareness', format: 'currency', metaRawKey: 'cost_per_estimated_ad_recallers' },

  // -------------------------------------------------------------- Clicks
  { key: 'clicks', label: 'Clicks (All)', category: 'Clicks', subcategory: 'All Clicks', format: 'number', rowKey: 'clicks' },
  { key: 'unique_clicks', label: 'Unique Clicks (All)', category: 'Clicks', subcategory: 'All Clicks', format: 'number', metaRawKey: 'unique_clicks' },
  { key: 'ctr_all', label: 'CTR (All)', category: 'Clicks', subcategory: 'All Clicks', format: 'percent', metaRawKey: 'ctr' },
  { key: 'unique_ctr', label: 'Unique CTR (All)', category: 'Clicks', subcategory: 'All Clicks', format: 'percent', metaRawKey: 'unique_ctr' },
  { key: 'cpc_all', label: 'CPC (All)', category: 'Clicks', subcategory: 'All Clicks', format: 'currency', metaRawKey: 'cpc' },
  { key: 'inline_link_clicks', label: 'Link Clicks', category: 'Clicks', subcategory: 'Link Clicks', format: 'number', metaRawKey: 'inline_link_clicks' },
  { key: 'inline_link_click_ctr', label: 'CTR (Link Click-Through Rate)', category: 'Clicks', subcategory: 'Link Clicks', format: 'percent', metaRawKey: 'inline_link_click_ctr' },
  { key: 'cost_per_inline_link_click', label: 'CPC (Cost per Link Click)', category: 'Clicks', subcategory: 'Link Clicks', format: 'currency', metaRawKey: 'cost_per_inline_link_click' },
  { key: 'unique_inline_link_clicks', label: 'Unique Link Clicks', category: 'Clicks', subcategory: 'Link Clicks', format: 'number', metaRawKey: 'unique_inline_link_clicks' },
  { key: 'unique_inline_link_click_ctr', label: 'Unique Link CTR', category: 'Clicks', subcategory: 'Link Clicks', format: 'percent', metaRawKey: 'unique_inline_link_click_ctr' },
  { key: 'outbound_clicks', label: 'Outbound Clicks', category: 'Clicks', subcategory: 'Outbound', format: 'action', actionType: 'outbound_click' },
  { key: 'outbound_clicks_ctr', label: 'Outbound CTR', category: 'Clicks', subcategory: 'Outbound', format: 'percent', metaRawKey: 'outbound_clicks_ctr' },
  { key: 'cost_per_outbound_click', label: 'Cost per Outbound Click', category: 'Clicks', subcategory: 'Outbound', format: 'cost_per_action', actionType: 'outbound_click' },
  { key: 'unique_outbound_clicks', label: 'Unique Outbound Clicks', category: 'Clicks', subcategory: 'Outbound', format: 'action', actionType: 'unique_outbound_click' },
  { key: 'landing_page_views', label: 'Landing Page Views', category: 'Clicks', subcategory: 'Landing Page', format: 'action', actionType: 'landing_page_view' },
  { key: 'cost_per_lpv', label: 'Cost per Landing Page View', category: 'Clicks', subcategory: 'Landing Page', format: 'cost_per_action', actionType: 'landing_page_view' },

  // -------------------------------------------------------------- Engagement
  { key: 'post_engagement', label: 'Post Engagements', category: 'Engagement', subcategory: 'Post', format: 'action', actionType: 'post_engagement' },
  { key: 'cost_per_engagement', label: 'Cost per Post Engagement', category: 'Engagement', subcategory: 'Post', format: 'cost_per_action', actionType: 'post_engagement' },
  { key: 'post_reactions', label: 'Post Reactions', category: 'Engagement', subcategory: 'Post', format: 'action', actionType: 'post_reaction' },
  { key: 'comments', label: 'Comments', category: 'Engagement', subcategory: 'Post', format: 'action', actionType: 'comment' },
  { key: 'shares', label: 'Post Shares', category: 'Engagement', subcategory: 'Post', format: 'action', actionType: 'post' },
  { key: 'post_saves', label: 'Post Saves', category: 'Engagement', subcategory: 'Post', format: 'action', actionType: 'onsite_conversion.post_save' },
  { key: 'photo_views', label: 'Photo Views', category: 'Engagement', subcategory: 'Post', format: 'action', actionType: 'photo_view' },
  { key: 'page_engagement', label: 'Page Engagements', category: 'Engagement', subcategory: 'Page', format: 'action', actionType: 'page_engagement' },
  { key: 'page_likes', label: 'Page Likes', category: 'Engagement', subcategory: 'Page', format: 'action', actionType: 'like' },
  { key: 'cost_per_page_like', label: 'Cost per Page Like', category: 'Engagement', subcategory: 'Page', format: 'cost_per_action', actionType: 'like' },
  { key: 'event_responses', label: 'Event Responses', category: 'Engagement', subcategory: 'Page', format: 'action', actionType: 'rsvp' },
  { key: 'checkins', label: 'Check-ins', category: 'Engagement', subcategory: 'Page', format: 'action', actionType: 'checkin' },

  // Messaging
  { key: 'msg_conversations', label: 'Messaging Conversations Started', category: 'Engagement', subcategory: 'Messaging', format: 'action', actionType: 'onsite_conversion.messaging_conversation_started_7d' },
  { key: 'cost_per_msg_conv', label: 'Cost per Messaging Conversation', category: 'Engagement', subcategory: 'Messaging', format: 'cost_per_action', actionType: 'onsite_conversion.messaging_conversation_started_7d' },
  { key: 'msg_replies', label: 'Messaging Replies (First)', category: 'Engagement', subcategory: 'Messaging', format: 'action', actionType: 'onsite_conversion.messaging_first_reply' },
  { key: 'msg_connections', label: 'New Messaging Connections', category: 'Engagement', subcategory: 'Messaging', format: 'action', actionType: 'onsite_conversion.total_messaging_connection' },
  { key: 'msg_blocks', label: 'Messaging Blocks', category: 'Engagement', subcategory: 'Messaging', format: 'action', actionType: 'onsite_conversion.messaging_block' },
  { key: 'msg_orders_created', label: 'Orders Created via Message', category: 'Engagement', subcategory: 'Messaging', format: 'action', actionType: 'onsite_conversion.messaging_order_created_v2' },

  // -------------------------------------------------------------- Video
  { key: 'video_plays', label: '3-Second Video Plays', category: 'Video Engagement', subcategory: 'Plays', format: 'number', metaRawKey: 'video_play_actions' },
  { key: 'video_thruplay', label: 'ThruPlays', category: 'Video Engagement', subcategory: 'Plays', format: 'number', metaRawKey: 'video_thruplay_watched_actions' },
  { key: 'cost_per_thruplay', label: 'Cost per ThruPlay', category: 'Video Engagement', subcategory: 'Plays', format: 'cost_per_action', actionType: 'video_view' },
  { key: 'video_continuous_2s', label: '2-Second Continuous Plays', category: 'Video Engagement', subcategory: 'Plays', format: 'number', metaRawKey: 'video_continuous_2_sec_watched_actions' },
  { key: 'video_15s', label: '15-Second Video Plays', category: 'Video Engagement', subcategory: 'Plays', format: 'number', metaRawKey: 'video_15_sec_watched_actions' },
  { key: 'video_30s', label: '30-Second Video Plays', category: 'Video Engagement', subcategory: 'Plays', format: 'number', metaRawKey: 'video_30_sec_watched_actions' },
  { key: 'video_p25', label: 'Video Plays at 25%', category: 'Video Engagement', subcategory: 'Watch %', format: 'number', metaRawKey: 'video_p25_watched_actions' },
  { key: 'video_p50', label: 'Video Plays at 50%', category: 'Video Engagement', subcategory: 'Watch %', format: 'number', metaRawKey: 'video_p50_watched_actions' },
  { key: 'video_p75', label: 'Video Plays at 75%', category: 'Video Engagement', subcategory: 'Watch %', format: 'number', metaRawKey: 'video_p75_watched_actions' },
  { key: 'video_p95', label: 'Video Plays at 95%', category: 'Video Engagement', subcategory: 'Watch %', format: 'number', metaRawKey: 'video_p95_watched_actions' },
  { key: 'video_p100', label: 'Video Plays at 100%', category: 'Video Engagement', subcategory: 'Watch %', format: 'number', metaRawKey: 'video_p100_watched_actions' },
  { key: 'video_avg_time', label: 'Video Avg. Play Time', category: 'Video Engagement', subcategory: 'Watch %', format: 'duration_secs', metaRawKey: 'video_avg_time_watched_actions' },

  // -------------------------------------------------------------- Creative
  { key: 'creative_score', label: 'Creative Score', category: 'Creative', subcategory: 'Score', format: 'score', width: 110 },
  { key: 'hook_rate', label: 'Hook Rate (3s / Impr.)', category: 'Creative', subcategory: 'Video', format: 'percent' },
  { key: 'hold_rate', label: 'Hold Rate (ThruPlay / 3s)', category: 'Creative', subcategory: 'Video', format: 'percent' },
  { key: 'purchase_rate_lpv', label: 'Purchase Rate / LPV', category: 'Creative', subcategory: 'Funnel', format: 'percent' },


  // -------------------------------------------------------------- Awareness
  { key: 'aw_reach', label: 'Reach', category: 'Awareness', subcategory: 'Reach & Frequency', format: 'number', metaRawKey: 'reach' },
  { key: 'aw_impressions', label: 'Impressions', category: 'Awareness', subcategory: 'Reach & Frequency', format: 'number', rowKey: 'impressions' },
  { key: 'aw_frequency', label: 'Frequency', category: 'Awareness', subcategory: 'Reach & Frequency', format: 'number', metaRawKey: 'frequency' },
  { key: 'aw_cpm', label: 'CPM', category: 'Awareness', subcategory: 'Reach & Frequency', format: 'currency', metaRawKey: 'cpm' },

  // -------------------------------------------------------------- Conversions
  ...conversionColumns,
  // ROAS group
  { key: 'website_purchase_roas', label: 'Website Purchase ROAS', category: 'Conversions', subcategory: 'ROAS', format: 'roas' },
  { key: 'mobile_app_purchase_roas', label: 'Mobile App Purchase ROAS', category: 'Conversions', subcategory: 'ROAS', format: 'roas' },
  // Leads & messaging shortcuts grouped under Conversions too
  { key: 'meta_form_leads', label: 'On-Facebook Leads', category: 'Conversions', subcategory: 'Leads & Messaging', format: 'action', actionType: 'leadgen_grouped' },
  { key: 'cost_per_form_lead', label: 'Cost per On-Facebook Lead', category: 'Conversions', subcategory: 'Leads & Messaging', format: 'cost_per_action', actionType: 'leadgen_grouped' },
  { key: 'whatsapp_leads', label: 'WhatsApp Leads', category: 'Conversions', subcategory: 'Leads & Messaging', format: 'action', actionType: 'onsite_conversion.messaging_conversation_started_7d' },
  { key: 'cost_per_wa_lead', label: 'Cost per WhatsApp Lead', category: 'Conversions', subcategory: 'Leads & Messaging', format: 'cost_per_action', actionType: 'onsite_conversion.messaging_conversation_started_7d' },

  // -------------------------------------------------------------- Settings
  { key: 'objective', label: 'Objective', category: 'Settings', subcategory: 'Strategy', format: 'text', rowKey: 'objective' },
  { key: 'buying_type', label: 'Buying Type', category: 'Settings', subcategory: 'Strategy', format: 'text', rowKey: 'buying_type' },
  { key: 'bid_strategy', label: 'Bid Strategy', category: 'Settings', subcategory: 'Strategy', format: 'text', rowKey: 'bid_strategy' },
  { key: 'daily_budget', label: 'Daily Budget', category: 'Settings', subcategory: 'Budget', format: 'currency', rowKey: 'daily_budget' },
  { key: 'lifetime_budget', label: 'Lifetime Budget', category: 'Settings', subcategory: 'Budget', format: 'currency', rowKey: 'lifetime_budget' },
  { key: 'effective_status', label: 'Delivery Status', category: 'Settings', subcategory: 'Strategy', format: 'text', rowKey: 'effective_status' },
  { key: 'start_time', label: 'Start Date', category: 'Settings', subcategory: 'Schedule', format: 'datetime', rowKey: 'start_time' },
  { key: 'stop_time', label: 'End Date', category: 'Settings', subcategory: 'Schedule', format: 'datetime', rowKey: 'stop_time' },
];

export const DEFAULT_COLUMN_KEYS = [
  'toggle', 'campaign_name', 'results', 'cost_per_result',
  'orders_created', 'spend', 'roas', 'ctr', 'lpv_rate',
];

export const COLUMN_PRESETS: Record<string, { label: string; keys: string[] }> = {
  default: { label: 'Default', keys: DEFAULT_COLUMN_KEYS },
  performance: {
    label: 'Performance',
    keys: ['toggle', 'campaign_name', 'results', 'cost_per_result', 'reach', 'impressions', 'frequency', 'spend', 'quality_ranking', 'engagement_rate_ranking', 'conversion_rate_ranking'],
  },
  engagement: {
    label: 'Engagement',
    keys: ['toggle', 'campaign_name', 'spend', 'post_engagement', 'cost_per_engagement', 'post_reactions', 'comments', 'shares', 'page_likes'],
  },
  video: {
    label: 'Video Engagement',
    keys: ['toggle', 'campaign_name', 'spend', 'video_plays', 'video_thruplay', 'video_p25', 'video_p50', 'video_p75', 'video_p100', 'video_avg_time'],
  },
  clicks: {
    label: 'Clicks',
    keys: ['toggle', 'campaign_name', 'spend', 'clicks', 'ctr_all', 'cpc_all', 'inline_link_clicks', 'inline_link_click_ctr', 'cost_per_inline_link_click', 'outbound_clicks', 'outbound_clicks_ctr'],
  },
  conversions: {
    label: 'Conversions',
    keys: ['toggle', 'campaign_name', 'spend', 'conv_purchase', 'conv_purchase_cost', 'conv_purchase_value', 'website_purchase_roas', 'conv_add_to_cart', 'conv_initiate_checkout', 'conv_lead'],
  },
  settings: {
    label: 'Settings',
    keys: ['toggle', 'campaign_name', 'effective_status', 'objective', 'buying_type', 'bid_strategy', 'daily_budget', 'lifetime_budget', 'start_time', 'stop_time'],
  },
};

// Runtime-registered custom metrics (user-defined via the Column Customizer)
let CUSTOM_METRICS: AdColumnDef[] = [];
export function setCustomMetrics(list: AdColumnDef[]) {
  CUSTOM_METRICS = list.map(c => ({ ...c, isCustom: true, category: 'Custom Metrics' }));
}
export function getAllColumns(): AdColumnDef[] {
  return [...ALL_COLUMNS, ...CUSTOM_METRICS];
}

export function getColumnDef(key: string): AdColumnDef | undefined {
  return ALL_COLUMNS.find(c => c.key === key) || CUSTOM_METRICS.find(c => c.key === key);
}

export function getCategories(): string[] {
  const cats = new Set<string>();
  getAllColumns().forEach(c => { if (c.category !== 'default') cats.add(c.category); });
  return Array.from(cats);
}

// Ordered category list to match Meta's sidebar.
export const CATEGORY_ORDER = [
  'Creative', 'Performance', 'Clicks', 'Engagement', 'Video Engagement',
  'Awareness', 'Conversions', 'Settings',
];

// Helpers to extract data from meta_raw -------------------------------------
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

// -------------------------------------------------------------- Breakdowns
export interface BreakdownOption {
  key: string;              // value sent to Meta API
  label: string;            // shown in dropdown
  category: string;         // grouping in dropdown
  timeIncrement?: number;   // if set, sent as time_increment instead of breakdowns
}

export const BREAKDOWN_OPTIONS: BreakdownOption[] = [
  // Time
  { key: 'day', label: 'Day', category: 'Time', timeIncrement: 1 },
  { key: 'week', label: 'Week', category: 'Time', timeIncrement: 7 },
  { key: 'monthly', label: 'Month', category: 'Time', timeIncrement: 30 },
  // Demographics
  { key: 'age', label: 'Age', category: 'Demographics' },
  { key: 'gender', label: 'Gender', category: 'Demographics' },
  { key: 'age,gender', label: 'Age & Gender', category: 'Demographics' },
  // Geography
  { key: 'country', label: 'Country', category: 'Geography' },
  { key: 'region', label: 'Region', category: 'Geography' },
  { key: 'dma', label: 'DMA (US)', category: 'Geography' },
  // Delivery
  { key: 'publisher_platform', label: 'Publisher Platform', category: 'Delivery' },
  { key: 'platform_position', label: 'Platform Position', category: 'Delivery' },
  { key: 'impression_device', label: 'Impression Device', category: 'Delivery' },
  { key: 'device_platform', label: 'Device Platform', category: 'Delivery' },
  // Actions
  { key: 'action_type', label: 'Action Type', category: 'Action' },
  { key: 'action_device', label: 'Action Device', category: 'Action' },
  { key: 'action_destination', label: 'Action Destination', category: 'Action' },
];
