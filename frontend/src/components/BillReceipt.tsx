import { formatCurrency, formatDateTime } from "../lib/format";
import type { Bill } from "../types";

/**
 * A clean, presentational bill/receipt. Used both for the on-screen preview and,
 * via <BillPrintArea>, for printing. It carries NO id so it can be rendered more
 * than once without duplicate ids.
 */
export function BillReceipt({ bill }: { bill: Bill }) {
  return (
    <div className="mx-auto w-full max-w-sm bg-white text-stone-800">
      {/* Header band */}
      <div
        className="rounded-t-2xl px-6 pb-5 pt-6 text-center text-white"
        style={{ background: "linear-gradient(135deg,#b45309,#92400e)", printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}
      >
        <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 font-display text-2xl font-bold backdrop-blur">
          M
        </div>
        <h2 className="font-display text-xl font-bold leading-tight">Mecandria Bakery</h2>
        <p className="text-xs text-crust-100">Freshly baked, every day</p>
      </div>

      <div className="px-6 pb-6 pt-5">
        <div className="mb-4 flex items-center justify-center">
          <span className="rounded-full bg-crust-100 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-crust-700">
            Tax Invoice
          </span>
        </div>

        {/* Meta */}
        <div className="grid grid-cols-2 gap-y-2 text-sm">
          <span className="text-stone-400">Bill No.</span>
          <span className="text-right font-semibold text-stone-800">{bill.bill_number}</span>

          <span className="text-stone-400">Date</span>
          <span className="text-right text-stone-700">{formatDateTime(bill.created_at)}</span>

          <span className="text-stone-400">Customer</span>
          <span className="text-right font-medium text-stone-800">{bill.customer_name}</span>

          <span className="text-stone-400">Contact</span>
          <span className="text-right text-stone-700">{bill.customer_contact}</span>

          {bill.created_by_name && (
            <>
              <span className="text-stone-400">Billed by</span>
              <span className="text-right text-stone-700">{bill.created_by_name}</span>
            </>
          )}
        </div>

        <div className="my-4 border-t border-dashed border-stone-300" />

        {/* Items */}
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-stone-200 text-left text-[11px] uppercase tracking-wide text-stone-400">
              <th className="pb-2 font-semibold">Item</th>
              <th className="pb-2 text-center font-semibold">Qty</th>
              <th className="pb-2 text-right font-semibold">Rate</th>
              <th className="pb-2 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {bill.items.map((it) => (
              <tr key={it.id} className="align-top">
                <td className="py-2 pr-2 font-medium text-stone-700">{it.product_name}</td>
                <td className="py-2 text-center text-stone-600">{it.quantity}</td>
                <td className="py-2 text-right text-stone-600">{formatCurrency(it.unit_price)}</td>
                <td className="py-2 text-right font-semibold text-stone-800">
                  {formatCurrency(it.line_total)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Total */}
        <div
          className="mt-4 flex items-center justify-between rounded-xl bg-crust-50 px-4 py-3"
          style={{ printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}
        >
          <span className="font-display text-base font-bold text-stone-700">Grand Total</span>
          <span className="font-display text-xl font-bold text-crust-700">
            {formatCurrency(bill.total_amount)}
          </span>
        </div>

        <div className="my-4 border-t border-dashed border-stone-300" />

        <p className="text-center text-xs leading-relaxed text-stone-500">
          Thank you for shopping with us! <br />
          Please visit again. · This is a computer-generated invoice.
        </p>
      </div>
    </div>
  );
}
