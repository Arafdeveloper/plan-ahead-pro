import { addMonths, eachDayOfInterval, endOfMonth, format, isBefore, parseISO, startOfMonth } from "date-fns";

export type PnlOrder = {
  id: string;
  courier: string;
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
  is_recurring: boolean;
  quantity?: number | string | null;
  unit_cost?: number | string | null;
  note?: string | null;
};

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
  revenue: number;
  adSpend: number;
  delivery: number;
  returns: number;
  codFees: number;
  manualCosts: number;
  totalCost: number;
  netProfit: number;
};

export type PnlTotals = {
  totalOrders: number;
  deliveredOrders: number;
  returnedOrders: number;
  cancelledOrders: number;
  revenue: number;
  adSpend: number;
  totalCost: number;
  netProfit: number;
  marginPct: number;
  roiPct: number;
  costPerOrder: number;
  breakEvenRevenue: number;
  returnRatePct: number;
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
  usdToBdtByDay: Record<string, number>;
  adCostExtraPct?: number;
}): PnlTotals {
  const { from, to, orders, costs, adSpend, usdToBdtByDay } = input;
  const extraFactor = 1 + Math.max(0, amount(input.adCostExtraPct)) / 100;
  const days = eachDayOfInterval({ start: from, end: to }).map((day) => ({
    date: format(day, "yyyy-MM-dd"),
    orders: 0,
    delivered: 0,
    returned: 0,
    cancelled: 0,
    revenue: 0,
    adSpend: 0,
    delivery: 0,
    returns: 0,
    codFees: 0,
    manualCosts: 0,
    totalCost: 0,
    netProfit: 0,
  } satisfies DailyPnl));
  const byDay = new Map(days.map((day) => [day.date, day]));
  const missingRateDays = new Set<string>();

  for (const order of orders) {
    const date = order.order_date;
    const day = date ? byDay.get(date) : undefined;
    if (!day) continue;
    day.orders += 1;
    if (statusIs(order.status, "delivered")) {
      day.delivered += 1;
      day.revenue += amount(order.cod_amount);
    } else if (statusIs(order.status, "returned")) {
      day.returned += 1;
    } else if (statusIs(order.status, "cancelled") || statusIs(order.status, "canceled")) {
      day.cancelled += 1;
    }
    day.delivery += amount(order.delivery_charge);
    day.returns += amount(order.return_charge);
    day.codFees += amount(order.cod_fee);
  }

  for (const row of adSpend) {
    const day = byDay.get(row.date);
    if (!day) continue;
    const rate = amount(usdToBdtByDay[row.date]);
    if (rate <= 0) {
      missingRateDays.add(row.date);
      continue;
    }
    day.adSpend += amount(row.spend) * rate * extraFactor;
  }

  const costsByDay = new Map<string, number>();
  const categories = new Map<string, number>();
  for (const cost of costs) {
    for (const date of occurrenceDates(cost, from, to)) {
      const value = amount(cost.amount_bdt);
      costsByDay.set(date, (costsByDay.get(date) ?? 0) + value);
      categories.set(cost.category, (categories.get(cost.category) ?? 0) + value);
    }
  }

  let totalOrders = 0;
  let deliveredOrders = 0;
  let returnedOrders = 0;
  let cancelledOrders = 0;
  let revenue = 0;
  let totalAdSpend = 0;
  let courierDelivery = 0;
  let courierReturns = 0;
  let courierCodFees = 0;
  let manualCostTotal = 0;

  for (const day of days) {
    day.manualCosts = costsByDay.get(day.date) ?? 0;
    day.totalCost = day.adSpend + day.delivery + day.returns + day.codFees + day.manualCosts;
    day.netProfit = day.revenue - day.totalCost;
    totalOrders += day.orders;
    deliveredOrders += day.delivered;
    returnedOrders += day.returned;
    cancelledOrders += day.cancelled;
    revenue += day.revenue;
    totalAdSpend += day.adSpend;
    courierDelivery += day.delivery;
    courierReturns += day.returns;
    courierCodFees += day.codFees;
    manualCostTotal += day.manualCosts;
  }

  const totalCost = totalAdSpend + courierDelivery + courierReturns + courierCodFees + manualCostTotal;
  categories.set("Ad spend", (categories.get("Ad spend") ?? 0) + totalAdSpend);
  if (courierDelivery) categories.set("Delivery", (categories.get("Delivery") ?? 0) + courierDelivery);
  if (courierReturns) categories.set("Return charges", (categories.get("Return charges") ?? 0) + courierReturns);
  if (courierCodFees) categories.set("COD fees", (categories.get("COD fees") ?? 0) + courierCodFees);

  return {
    totalOrders,
    deliveredOrders,
    returnedOrders,
    cancelledOrders,
    revenue,
    adSpend: totalAdSpend,
    totalCost,
    netProfit: revenue - totalCost,
    marginPct: revenue > 0 ? ((revenue - totalCost) / revenue) * 100 : 0,
    roiPct: totalCost > 0 ? ((revenue - totalCost) / totalCost) * 100 : 0,
    costPerOrder: deliveredOrders > 0 ? totalCost / deliveredOrders : 0,
    breakEvenRevenue: totalCost,
    returnRatePct: totalOrders > 0 ? (returnedOrders / totalOrders) * 100 : 0,
    costsByCategory: [...categories.entries()].map(([category, value]) => ({ category, value })),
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