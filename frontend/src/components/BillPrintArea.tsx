import { createPortal } from "react-dom";
import { BillReceipt } from "./BillReceipt";
import type { Bill } from "../types";

/**
 * Renders the bill into a #print-area element attached directly to <body>.
 * This keeps it OUT of the modal (which is display:none while printing), so
 * window.print() has something to show. On screen it is hidden via CSS
 * (@media screen { #print-area { display:none } } in index.css).
 */
export function BillPrintArea({ bill }: { bill: Bill | null }) {
  if (!bill) return null;
  return createPortal(
    <div id="print-area">
      <BillReceipt bill={bill} />
    </div>,
    document.body
  );
}
