import { describe, expect, it } from "vitest";
import { calculateCampaignPnl, calculatePnl, convertBdt, generatePnlInsights, periodChange } from "./profit-loss";

describe("calculatePnl", () => {
  it("counts delivered COD as revenue and keeps returned/cancelled orders at zero revenue", () => {
    const result = calculatePnl({
      from: new Date("2026-10-01T00:00:00"),
      to: new Date("2026-10-01T23:59:59"),
      orders: [
        { id: "1", courier: "redx", status: "delivered", cod_amount: 1000, delivery_charge: 40, return_charge: 0, cod_fee: 10, order_date: "2026-10-01" },
        { id: "2", courier: "redx", status: "delivered", cod_amount: 500, delivery_charge: 35, return_charge: 0, cod_fee: 5, order_date: "2026-10-01" },
        { id: "3", courier: "redx", status: "returned", cod_amount: 300, delivery_charge: 0, return_charge: 25, cod_fee: 0, order_date: "2026-10-01" },
        { id: "4", courier: "redx", status: "cancelled", cod_amount: 200, delivery_charge: 0, return_charge: 0, cod_fee: 0, order_date: "2026-10-01" },
      ],
      costs: [{ id: "c1", cost_date: "2026-10-01", category: "Product cost", amount_bdt: 200, is_recurring: false }],
      adSpend: [{ date: "2026-10-01", spend: 5 }],
      usdToBdtByDay: { "2026-10-01": 100 },
      adCostExtraPct: 15,
    });

    expect(result.revenue).toBe(1500);
    expect(result.totalOrders).toBe(4);
    expect(result.deliveredOrders).toBe(2);
    expect(result.returnedOrders).toBe(1);
    expect(result.cancelledOrders).toBe(1);
    expect(result.adSpend).toBe(575);
    expect(result.totalCost).toBe(890);
    expect(result.netProfit).toBe(610);
    expect(result.marginPct).toBeCloseTo(40.6667, 3);
    expect(result.roiPct).toBeCloseTo(68.5393, 3);
    expect(result.costPerOrder).toBe(445);
    expect(result.breakEvenRevenue).toBe(890);
    expect(result.returnRatePct).toBe(25);
  });

  it("repeats monthly costs on the same day and clamps month-end dates", () => {
    const result = calculatePnl({
      from: new Date("2026-01-01T00:00:00"),
      to: new Date("2026-03-31T23:59:59"),
      orders: [],
      costs: [{ id: "rent", cost_date: "2026-01-31", category: "Office rent", amount_bdt: 1000, is_recurring: true }],
      adSpend: [],
      usdToBdtByDay: {},
    });
    expect(result.totalCost).toBe(3000);
    expect(result.days.find((day) => day.date === "2026-02-28")?.manualCosts).toBe(1000);
  });
});

describe("P&L display helpers", () => {
  it("converts BDT to USD only with an available rate", () => {
    expect(convertBdt(1200, "USD", 120)).toBe(10);
    expect(convertBdt(1200, "USD", 0)).toBe(0);
  });

  it("handles previous-period comparisons without dividing by zero", () => {
    expect(periodChange(120, 100)).toBe(20);
    expect(periodChange(50, 0)).toBeNull();
  });

  it("multiplies productCostPerUnit by delivered orders and computes campaign P&L", () => {
    const totals = calculatePnl({
      from: new Date("2026-10-01T00:00:00"),
      to: new Date("2026-10-01T23:59:59"),
      orders: [
        { id: "1", courier: "steadfast", status: "delivered", cod_amount: 1000, delivery_charge: 60, return_charge: 0, cod_fee: 10, order_date: "2026-10-01", campaign_ref: "camp_1" },
        { id: "2", courier: "steadfast", status: "returned", cod_amount: 1000, delivery_charge: 0, return_charge: 40, cod_fee: 0, order_date: "2026-10-01", campaign_ref: "camp_1" },
      ],
      costs: [],
      adSpend: [{ date: "2026-10-01", spend: 2, campaign_id: "camp_1", campaign_name: "Eid Sale" }],
      usdToBdtByDay: { "2026-10-01": 120 },
      productCostPerUnit: 300,
    });
    expect(totals.productCost).toBe(300);
    expect(totals.totalCost).toBe(650);
    expect(totals.netProfit).toBe(350);

    const campaigns = calculateCampaignPnl({
      orders: [
        { id: "1", courier: "steadfast", status: "delivered", cod_amount: 1000, delivery_charge: 60, return_charge: 0, cod_fee: 10, order_date: "2026-10-01", campaign_ref: "camp_1" },
      ],
      adSpend: [{ date: "2026-10-01", spend: 2, campaign_id: "camp_1", campaign_name: "Eid Sale" }],
      usdToBdtByDay: { "2026-10-01": 120 },
      productCostPerUnit: 300,
    });
    expect(campaigns).toHaveLength(1);
    expect(campaigns[0].campaignName).toBe("Eid Sale");
    expect(campaigns[0].netProfit).toBe(390);

    const health = generatePnlInsights(totals, null, (v) => `৳${v}`, "en");
    expect(health.status).toBe("profitable");
    expect(health.insights).toHaveLength(3);
  });
});