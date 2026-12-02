import Papa from "papaparse";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { convertBdt, type PnlTotals } from "@/lib/profit-loss";

export function exportPnlCsv(totals: PnlTotals, currency: "BDT" | "USD", rate: number, fromStr: string, toStr: string) {
  const rows = totals.days.map((d) => ({
    Date: d.date,
    Orders: d.orders,
    Delivered: d.delivered,
    Returned: d.returned,
    Cancelled: d.cancelled,
    [`Revenue (${currency})`]: convertBdt(d.revenue, currency, rate).toFixed(2),
    [`Ad Spend (${currency})`]: convertBdt(d.adSpend, currency, rate).toFixed(2),
    [`Delivery (${currency})`]: convertBdt(d.delivery, currency, rate).toFixed(2),
    [`Return Charges (${currency})`]: convertBdt(d.returns, currency, rate).toFixed(2),
    [`COD Fees (${currency})`]: convertBdt(d.codFees, currency, rate).toFixed(2),
    [`Manual & Product Costs (${currency})`]: convertBdt(d.manualCosts + d.autoProductCost, currency, rate).toFixed(2),
    [`Total Cost (${currency})`]: convertBdt(d.totalCost, currency, rate).toFixed(2),
    [`Net Profit (${currency})`]: convertBdt(d.netProfit, currency, rate).toFixed(2),
  }));

  const csv = Papa.unparse(rows);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `adliq-pnl-${fromStr}-to-${toStr}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportPnlPdf(totals: PnlTotals, currency: "BDT" | "USD", rate: number, fromStr: string, toStr: string) {
  const doc = new jsPDF({ orientation: "landscape" });
  const fmt = (bdt: number) =>
    `${currency} ${convertBdt(bdt, currency, rate).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

  doc.setFontSize(16);
  doc.text("Adliq Profit & Loss Report", 14, 16);
  doc.setFontSize(10);
  doc.text(`Period: ${fromStr} to ${toStr}   |   Display Currency: ${currency} (1 USD = ${rate} BDT)`, 14, 23);

  doc.text(
    `Orders: ${totals.totalOrders} (Delivered: ${totals.deliveredOrders}, Returned: ${totals.returnedOrders}, Cancelled: ${totals.cancelledOrders})`,
    14,
    30,
  );
  doc.text(
    `Revenue: ${fmt(totals.revenue)}   |   Total Cost: ${fmt(totals.totalCost)}   |   Net Profit: ${fmt(totals.netProfit)}   |   ROI: ${totals.roiPct.toFixed(1)}%`,
    14,
    36,
  );

  autoTable(doc, {
    startY: 42,
    head: [["Date", "Orders", "Delivered", "Returned", `Revenue (${currency})`, `Ad Spend`, `Courier`, `Manual/Product`, `Total Cost`, `Net Profit`]],
    body: totals.days.map((d) => [
      d.date,
      d.orders,
      d.delivered,
      d.returned,
      convertBdt(d.revenue, currency, rate).toFixed(2),
      convertBdt(d.adSpend, currency, rate).toFixed(2),
      convertBdt(d.delivery + d.returns + d.codFees, currency, rate).toFixed(2),
      convertBdt(d.manualCosts + d.autoProductCost, currency, rate).toFixed(2),
      convertBdt(d.totalCost, currency, rate).toFixed(2),
      convertBdt(d.netProfit, currency, rate).toFixed(2),
    ]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [124, 58, 237] },
  });

  doc.save(`adliq-pnl-${fromStr}-to-${toStr}.pdf`);
}
