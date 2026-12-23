import { jsPDF } from "jspdf";
import type { Bill } from "../types";
import { formatDateTime } from "./format";

const amt = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** PDF-safe currency ("Rs." — the standard PDF fonts cannot render the ₹ glyph). */
function money(n: number | string): string {
  const v = typeof n === "string" ? parseFloat(n) : n;
  return `Rs. ${amt.format(Number.isFinite(v) ? v : 0)}`;
}

const CRUST: [number, number, number] = [180, 83, 9];
const CRUST_DARK: [number, number, number] = [146, 64, 14];
const CRUST_LIGHT: [number, number, number] = [250, 240, 230];
const INK: [number, number, number] = [58, 42, 26];
const MUTE: [number, number, number] = [140, 130, 120];

/** Build and download a clean A4 invoice PDF for a bill. */
export function downloadBillPdf(bill: Bill): void {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageW = 210;
  const pageH = 297;
  const left = 18;
  const right = pageW - 18; // 192

  // --- Header band ---
  doc.setFillColor(...CRUST);
  doc.rect(0, 0, pageW, 34, "F");

  // Logo square
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(left, 9, 14, 14, 2.5, 2.5, "F");
  doc.setTextColor(...CRUST);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("M", left + 7, 19, { align: "center" });

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(19);
  doc.text("Mecandria Bakery", left + 20, 16);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text("Freshly baked, every day", left + 20, 23);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("INVOICE", right, 20, { align: "right" });

  // --- Bill meta ---
  let y = 48;
  doc.setTextColor(...MUTE);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("BILL TO", left, y);

  doc.setTextColor(...INK);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(bill.customer_name, left, y + 7);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(...MUTE);
  doc.text(bill.customer_contact, left, y + 13);

  // Right-aligned meta
  const metaRows: [string, string][] = [
    ["Bill No.", bill.bill_number],
    ["Date", formatDateTime(bill.created_at)],
  ];
  if (bill.created_by_name) metaRows.push(["Billed by", bill.created_by_name]);

  let my = y;
  doc.setFontSize(10);
  for (const [label, value] of metaRows) {
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...MUTE);
    doc.text(label, right - 55, my, { align: "left" });
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...INK);
    doc.text(value, right, my, { align: "right" });
    my += 6;
  }

  // --- Items table ---
  y = Math.max(y + 22, my + 4);
  const qtyX = 128;
  const rateRight = 162;
  const amountRight = right;

  const drawTableHeader = (ty: number) => {
    doc.setFillColor(...CRUST_LIGHT);
    doc.rect(left, ty - 5, right - left, 8, "F");
    doc.setTextColor(...CRUST_DARK);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text("ITEM", left + 2, ty);
    doc.text("QTY", qtyX, ty, { align: "center" });
    doc.text("RATE", rateRight, ty, { align: "right" });
    doc.text("AMOUNT", amountRight - 2, ty, { align: "right" });
    return ty + 7;
  };

  y = drawTableHeader(y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  for (const it of bill.items) {
    const nameLines = doc.splitTextToSize(it.product_name, qtyX - left - 8) as string[];
    const rowH = Math.max(7, nameLines.length * 5 + 2);

    if (y + rowH > pageH - 40) {
      doc.addPage();
      y = 24;
      y = drawTableHeader(y);
    }

    doc.setTextColor(...INK);
    doc.text(nameLines, left + 2, y);
    doc.setTextColor(...MUTE);
    doc.text(String(it.quantity), qtyX, y, { align: "center" });
    doc.text(money(it.unit_price), rateRight, y, { align: "right" });
    doc.setTextColor(...INK);
    doc.setFont("helvetica", "bold");
    doc.text(money(it.line_total), amountRight - 2, y, { align: "right" });
    doc.setFont("helvetica", "normal");

    y += rowH;
    doc.setDrawColor(235, 228, 220);
    doc.line(left, y - 3, right, y - 3);
  }

  // --- Total box ---
  y += 4;
  const boxX = right - 80;
  doc.setFillColor(...CRUST_LIGHT);
  doc.roundedRect(boxX, y, 80, 14, 2.5, 2.5, "F");
  doc.setTextColor(...INK);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Grand Total", boxX + 4, y + 9);
  doc.setTextColor(...CRUST_DARK);
  doc.setFontSize(14);
  doc.text(money(bill.total_amount), amountRight - 3, y + 9, { align: "right" });

  // --- Footer ---
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...MUTE);
  doc.text(
    "Thank you for shopping with us! Please visit again.",
    pageW / 2,
    pageH - 22,
    { align: "center" }
  );
  doc.text("This is a computer-generated invoice.", pageW / 2, pageH - 17, {
    align: "center",
  });

  doc.save(`Mecandria-${bill.bill_number}.pdf`);
}
