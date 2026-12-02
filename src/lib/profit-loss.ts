import { addMonths, eachDayOfInterval, endOfMonth, format, isBefore, parseISO, startOfMonth } from "date-fns";

export type PnlOrder = {
  id: string;
  courier: string;
  consignment_id?: string | null;
  order_ref?: string | null;
  customer_name?: string | null;
  status: string;
  cod_amount: number | string | null;
  delivery_charge: number | string | null;
  return_charge: number | string | null;
  cod_fee: number | string | null;
  order_date: string | null;
  delivered_date?: string | null;
  returned_date?: string | null;
  campaign_ref?: string | null;
};

export type PnlCost = {
  id: string;
  cost_date: string;
  category: string;
  amount_bdt: number | string | null;
  currency?: string;
  amount?: number | string | null;
  is_recurring: boolean;
  quantity?: number | string | null;
  unit_cost?: number | string | null;
  note?: string | null;
  linked_order_id?: string | null;
  platform?: string | null;
};

export type StockPurchase = {
  id: string;
  purchase_date: string;
  description: string;
  quantity: number | string | null;
  amount_bdt: number | string | null;
  note?: string | null;
};

export type ManualWithdrawal = {
  id: string;
  withdraw_date: string;
  delivered_orders: number | string | null;
  delivered_pieces: number | string | null;
  buying_price_per_unit: number | string | null;
  total_buying_price: number | string | null;
  cod_received: number | string | null;
  returned_orders: number | string | null;
  note?: string | null;
};

export type OrderSourceMode = "auto" | "courier" | "manual";

export type PnlAdSpend = {
  date: string;
  spend: number | string | null;
  campaign_id?: string | null;
  campaign_name?: string | null;
};

export type DailyPnl = {
  date: string;
  orders: number;
  delivered: number;
  returned: number;
  cancelled: number;
  inTransit: number;
  revenue: number;
  adSpend: number;
  delivery: number;
  returns: number;
  codFees: number;
  manualCosts: number;
  autoProductCost: number;
  totalCost: number;
  netProfit: number;
  returnRatePct: number;
  roas: number;
};

export type PnlTotals = {
  totalOrders: number;
  deliveredOrders: number;
  returnedOrders: number;
  cancelledOrders: number;
  inTransitOrders: number;
  revenue: number;
  adSpend: number;
  deliveryCost: number;
  returnCost: number;
  codFeeCost: number;
  productCost: number;
  packagingCost: number;
  officeCost: number;
  employeeCost: number;
  damageCost: number;
  otherCost: number;
  totalPurchases: number;
  totalInvestment: number;
  soldBuyingPrice: number;
  remainingInvestment: number;
  unsoldStockValue: number;
  adSpendByPlatform: { platform: string; value: number }[];
  totalCost: number;
  netProfit: number;
  marginPct: number;
  roiPct: number;
  costPerOrder: number;
  breakEvenRevenue: number;
  returnRatePct: number;
  roas: number;
  costsByCategory: { category: string; value: number }[];
  missingRateDays: string[];
  days: DailyPnl[];
};

const amount = (value: number | string | null | undefined) => Number(value ?? 0) || 0;
const statusIs = (value: string, word: string) => value.trim().toLowerCase() === word;

function occurrenceDates(cost: PnlCost, from: Date, to: Date): string[] {
  const first = parseISO(cost.cost_date);
  if (!cost.is_recurring) {
    return first >= from && first <= to ? [format(first, "yyyy-MM-dd")] : [];
  }

  const dates: string[] = [];
  const requestedMonth = startOfMonth(from > first ? from : first);
  const endMonth = startOfMonth(to);
  const day = first.getDate();
  for (let month = requestedMonth; month <= endMonth; month = addMonths(month, 1)) {
    const occurrence = new Date(month.getFullYear(), month.getMonth(), Math.min(day, endOfMonth(month).getDate()));
    if (!isBefore(occurrence, first) && occurrence >= from && occurrence <= to) {
      dates.push(format(occurrence, "yyyy-MM-dd"));
    }
  }
  return dates;
}

export function calculatePnl(input: {
  from: Date;
  to: Date;
  orders: PnlOrder[];
  costs: PnlCost[];
  adSpend: PnlAdSpend[];
  purchases?: StockPurchase[];
  withdrawals?: ManualWithdrawal[];
  sourceMode?: OrderSourceMode;
  usdToBdtByDay: Record<string, number>;
  adCostExtraPct?: number;
  productCostPerUnit?: number;
}): PnlTotals {
  const { from, to, orders, costs, adSpend, usdToBdtByDay } = input;
  const purchases = input.purchases ?? [];
  const withdrawals = input.withdrawals ?? [];
  const sourceMode: OrderSourceMode = input.sourceMode ?? "auto";
  const extraFactor = 1 + Math.max(0, amount(input.adCostExtraPct)) / 100;
  const unitProductCost = Math.max(0, amount(input.productCostPerUnit));
  const days = eachDayOfInterval({ start: from, end: to }).map((day) => ({
    date: format(day, "yyyy-MM-dd"),
    orders: 0,
    delivered: 0,
    returned: 0,
    cancelled: 0,
    inTransit: 0,
    revenue: 0,
    adSpend: 0,
    delivery: 0,
    returns: 0,
    codFees: 0,
    manualCosts: 0,
    autoProductCost: 0,
    totalCost: 0,
    netProfit: 0,
    returnRatePct: 0,
    roas: 0,
  } satisfies DailyPnl));
  const byDay = new Map(days.map((day) => [day.date, day]));
  const missingRateDays = new Set<string>();
  const courierDates = new Set<string>();

  if (sourceMode !== "manual") {
    for (const order of orders) {
      const date = order.order_date;
      const day = date ? byDay.get(date) : undefined;
      if (!day) continue;
      courierDates.add(day.date);
      day.orders += 1;
      if (statusIs(order.status, "delivered")) {
        day.delivered += 1;
        day.revenue += amount(order.cod_amount);
        day.autoProductCost += unitProductCost;
      } else if (statusIs(order.status, "returned")) {
        day.returned += 1;
      } else if (statusIs(order.status, "cancelled") || statusIs(order.status, "canceled")) {
        day.cancelled += 1;
      } else if (statusIs(order.status, "in_transit")) {
        day.inTransit += 1;
      }
      day.delivery += amount(order.delivery_charge);
      day.returns += amount(order.return_charge);
      day.codFees += amount(order.cod_fee);
    }
  }

  let manualSoldBuyingPrice = 0;
  if (sourceMode !== "courier") {
    for (const w of withdrawals) {
      const day = byDay.get(w.withdraw_date);
      if (!day) continue;
      // In "auto" mode, skip manual entry on dates that already have synced courier orders to avoid double counting
      if (sourceMode === "auto" && courierDates.has(w.withdraw_date)) continue;
      const del = Math.max(0, Math.round(amount(w.delivered_orders)));
      const ret = Math.max(0, Math.round(amount(w.returned_orders)));
      const buyingTotal =
        amount(w.total_buying_price) > 0
          ? amount(w.total_buying_price)
          : Math.max(0, amount(w.delivered_pieces) || del) * amount(w.buying_price_per_unit);
      day.orders += del + ret;
      day.delivered += del;
      day.returned += ret;
      day.revenue += amount(w.cod_received);
      day.autoProductCost += buyingTotal;
      manualSoldBuyingPrice += buyingTotal;
    }
  }

  const platformSpend = new Map<string, number>();
  for (const row of adSpend) {
    const day = byDay.get(row.date);
    if (!day) continue;
    const rate = amount(usdToBdtByDay[row.date]);
    if (rate <= 0) {
      missingRateDays.add(row.date);
      continue;
    }
    const val = amount(row.spend) * rate * extraFactor;
    day.adSpend += val;
    platformSpend.set("Facebook", (platformSpend.get("Facebook") ?? 0) + val);
  }

  const costsByDay = new Map<string, number>();
  const categories = new Map<string, number>();
  for (const cost of costs) {
    for (const date of occurrenceDates(cost, from, to)) {
      const value = amount(cost.amount_bdt);
      if (cost.category === "Ad spend") {
        const day = byDay.get(date);
        if (day) day.adSpend += value;
        const plat = (cost.platform || "Other").trim() || "Other";
        platformSpend.set(plat, (platformSpend.get(plat) ?? 0) + value);
      } else {
        costsByDay.set(date, (costsByDay.get(date) ?? 0) + value);
        categories.set(cost.category, (categories.get(cost.category) ?? 0) + value);
      }
    }
  }

  const fromStr = format(from, "yyyy-MM-dd");
  const toStr = format(to, "yyyy-MM-dd");
  let totalPurchases = 0;
  for (const p of purchases) {
    if (p.purchase_date >= fromStr && p.purchase_date <= toStr) {
      totalPurchases += amount(p.amount_bdt);
    }
  }

  let totalOrders = 0;
  let deliveredOrders = 0;
  let returnedOrders = 0;
  let cancelledOrders = 0;
  let inTransitOrders = 0;
  let revenue = 0;
  let totalAdSpend = 0;
  let courierDelivery = 0;
  let courierReturns = 0;
  let courierCodFees = 0;
  let manualCostTotal = 0;
  let autoProductTotal = 0;

  for (const day of days) {
    day.manualCosts = costsByDay.get(day.date) ?? 0;
    day.totalCost = day.adSpend + day.delivery + day.returns + day.codFees + day.manualCosts + day.autoProductCost;
    day.netProfit = day.revenue - day.totalCost;
    day.returnRatePct = day.orders > 0 ? (day.returned / day.orders) * 100 : 0;
    day.roas = day.adSpend > 0 ? day.revenue / day.adSpend : 0;
    totalOrders += day.orders;
    deliveredOrders += day.delivered;
    returnedOrders += day.returned;
    cancelledOrders += day.cancelled;
    inTransitOrders += day.inTransit;
    revenue += day.revenue;
    totalAdSpend += day.adSpend;
    courierDelivery += day.delivery;
    courierReturns += day.returns;
    courierCodFees += day.codFees;
    manualCostTotal += day.manualCosts;
    autoProductTotal += day.autoProductCost;
  }

  const totalCost = totalAdSpend + courierDelivery + courierReturns + courierCodFees + manualCostTotal + autoProductTotal;
  if (totalAdSpend > 0) categories.set("Ad spend", (categories.get("Ad spend") ?? 0) + totalAdSpend);
  if (autoProductTotal > 0) categories.set("Product cost", (categories.get("Product cost") ?? 0) + autoProductTotal);
  if (courierDelivery > 0) categories.set("Delivery", (categories.get("Delivery") ?? 0) + courierDelivery);
  if (courierReturns > 0) categories.set("Return charges", (categories.get("Return charges") ?? 0) + courierReturns);
  if (courierCodFees > 0) categories.set("COD fees", (categories.get("COD fees") ?? 0) + courierCodFees);

  const productCost = categories.get("Product cost") ?? 0;
  const packagingCost = categories.get("Packaging") ?? 0;
  const officeCost = categories.get("Office rent") ?? 0;
  const employeeCost = (categories.get("Employee salary") ?? 0) + (categories.get("Staff salary") ?? 0);
  const damageCost = (categories.get("Damage charge") ?? 0) + (categories.get("Damage loss") ?? 0);
  const returnManual = categories.get("Courier return charge") ?? 0;
  const knownCats = new Set([
    "Ad spend",
    "Product cost",
    "Packaging",
    "Delivery",
    "Return charges",
    "Courier return charge",
    "COD fees",
    "Office rent",
    "Employee salary",
    "Staff salary",
    "Damage charge",
    "Damage loss",
  ]);
  let otherCost = 0;
  for (const [cat, val] of categories.entries()) {
    if (!knownCats.has(cat)) otherCost += val;
  }

  const totalInvestment = totalPurchases + totalAdSpend;
  const soldBuyingPrice = autoProductTotal + manualSoldBuyingPrice * 0; // autoProductTotal already includes manualSoldBuyingPrice + courierDelivered * unitProductCost
  const remainingInvestment = totalInvestment - soldBuyingPrice;
  const unsoldStockValue = totalPurchases - soldBuyingPrice;

  return {
    totalOrders,
    deliveredOrders,
    returnedOrders,
    cancelledOrders,
    inTransitOrders,
    revenue,
    adSpend: totalAdSpend,
    deliveryCost: courierDelivery,
    returnCost: courierReturns + returnManual,
    codFeeCost: courierCodFees,
    productCost,
    packagingCost,
    officeCost,
    employeeCost,
    damageCost,
    otherCost,
    totalPurchases,
    totalInvestment,
    soldBuyingPrice,
    remainingInvestment,
    unsoldStockValue,
    adSpendByPlatform: [...platformSpend.entries()].map(([platform, value]) => ({ platform, value })),
    totalCost,
    netProfit: revenue - totalCost,
    marginPct: revenue > 0 ? ((revenue - totalCost) / revenue) * 100 : 0,
    roiPct: totalCost > 0 ? ((revenue - totalCost) / totalCost) * 100 : 0,
    costPerOrder: deliveredOrders > 0 ? totalCost / deliveredOrders : 0,
    breakEvenRevenue: totalCost,
    returnRatePct: totalOrders > 0 ? (returnedOrders / totalOrders) * 100 : 0,
    roas: totalAdSpend > 0 ? revenue / totalAdSpend : 0,
    costsByCategory: [...categories.entries()].filter(([, value]) => value > 0).map(([category, value]) => ({ category, value })),
    missingRateDays: [...missingRateDays].sort(),
    days,
  };
}

export function convertBdt(value: number, currency: "BDT" | "USD", usdToBdt: number): number {
  if (currency === "BDT") return value;
  return usdToBdt > 0 ? value / usdToBdt : 0;
}

export function periodChange(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return ((current - previous) / Math.abs(previous)) * 100;
}

export type CampaignPnlRow = {
  campaignKey: string;
  campaignName: string;
  orders: number;
  delivered: number;
  returned: number;
  revenue: number;
  adSpend: number;
  courierCost: number;
  netProfit: number;
  roas: number;
};

export function calculateCampaignPnl(input: {
  orders: PnlOrder[];
  adSpend: PnlAdSpend[];
  usdToBdtByDay: Record<string, number>;
  adCostExtraPct?: number;
  productCostPerUnit?: number;
}): CampaignPnlRow[] {
  const extraFactor = 1 + Math.max(0, amount(input.adCostExtraPct)) / 100;
  const unitProductCost = Math.max(0, amount(input.productCostPerUnit));
  const map = new Map<string, CampaignPnlRow>();

  const ensure = (key: string, name: string): CampaignPnlRow => {
    const existing = map.get(key);
    if (existing) return existing;
    const row: CampaignPnlRow = {
      campaignKey: key,
      campaignName: name,
      orders: 0,
      delivered: 0,
      returned: 0,
      revenue: 0,
      adSpend: 0,
      courierCost: 0,
      netProfit: 0,
      roas: 0,
    };
    map.set(key, row);
    return row;
  };

  for (const ad of input.adSpend) {
    const key = (ad.campaign_id || ad.campaign_name || "").trim();
    if (!key) continue;
    const row = ensure(key, ad.campaign_name || key);
    const rate = amount(input.usdToBdtByDay[ad.date]);
    if (rate > 0) {
      row.adSpend += amount(ad.spend) * rate * extraFactor;
    }
  }

  for (const order of input.orders) {
    const ref = (order.campaign_ref || "").trim();
    if (!ref) continue;
    const matched = [...map.values()].find(
      (c) => c.campaignKey === ref || c.campaignName.toLowerCase() === ref.toLowerCase(),
    );
    const row = matched ?? ensure(ref, ref);
    row.orders += 1;
    if (statusIs(order.status, "delivered")) {
      row.delivered += 1;
      row.revenue += amount(order.cod_amount);
    } else if (statusIs(order.status, "returned")) {
      row.returned += 1;
    }
    row.courierCost +=
      amount(order.delivery_charge) +
      amount(order.return_charge) +
      amount(order.cod_fee) +
      (statusIs(order.status, "delivered") ? unitProductCost : 0);
  }

  return [...map.values()]
    .map((row) => ({
      ...row,
      netProfit: row.revenue - row.adSpend - row.courierCost,
      roas: row.adSpend > 0 ? row.revenue / row.adSpend : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue || b.adSpend - a.adSpend);
}

export function generatePnlInsights(
  current: PnlTotals,
  previous: PnlTotals | null,
  formatMoney: (bdt: number) => string,
  lang: "en" | "bn" = "en",
): { status: "profitable" | "break_even" | "loss"; insights: string[] } {
  const status: "profitable" | "break_even" | "loss" =
    current.revenue === 0 && current.totalCost === 0
      ? "break_even"
      : current.netProfit > Math.max(100, current.revenue * 0.02)
        ? "profitable"
        : current.netProfit >= -Math.max(100, current.revenue * 0.02)
          ? "break_even"
          : "loss";

  const insights: string[] = [];
  const returnRate = current.returnRatePct.toFixed(1);
  if (lang === "bn") {
    insights.push(
      `রিটার্ন রেট ${returnRate}%, যা এই সময়ে ${formatMoney(current.returnCost)} খরচ করেছে`,
    );
    const adShare = current.revenue > 0 ? ((current.adSpend / current.revenue) * 100).toFixed(1) : "0.0";
    insights.push(`বিজ্ঞাপন খরচ মোট আয়ের ${adShare}% (ROAS ${current.roas.toFixed(2)}x)`);
    if (previous && previous.revenue > 0) {
      const marginDiff = current.marginPct - previous.marginPct;
      const dir = marginDiff >= 0 ? "বেড়েছে" : "কমেছে";
      insights.push(`আগের সময়ের তুলনায় প্রফিট মার্জিন ${Math.abs(marginDiff).toFixed(1)}% ${dir}`);
    } else {
      insights.push(`খরচ তুলতে ব্রেক-ইভেন আয় প্রয়োজন ${formatMoney(current.breakEvenRevenue)}`);
    }
  } else {
    insights.push(
      `Return rate is ${returnRate}%, which costs ${formatMoney(current.returnCost)} in this period`,
    );
    const adShare = current.revenue > 0 ? ((current.adSpend / current.revenue) * 100).toFixed(1) : "0.0";
    insights.push(`Ad cost is ${adShare}% of revenue (real ROAS ${current.roas.toFixed(2)}x)`);
    if (previous && previous.revenue > 0) {
      const marginDiff = current.marginPct - previous.marginPct;
      const dir = marginDiff >= 0 ? "improved" : "dropped";
      insights.push(`Profit margin ${dir} ${Math.abs(marginDiff).toFixed(1)}% vs previous period`);
    } else {
      insights.push(`Break-even revenue needed to cover all costs: ${formatMoney(current.breakEvenRevenue)}`);
    }
  }

  return { status, insights };
}