import { useCallback, useEffect, useState } from "react";
import { Search, ReceiptText, Printer, Eye, Download } from "lucide-react";
import { api, errorMessage } from "../api/client";
import { formatCurrency, formatDateTime } from "../lib/format";
import type { Bill, BillListItem } from "../types";
import { Button, Input, Spinner, EmptyState, Badge } from "../components/ui";
import { Modal } from "../components/Modal";
import { BillReceipt } from "../components/BillReceipt";
import { BillPrintArea } from "../components/BillPrintArea";
import { downloadBillPdf } from "../lib/billPdf";
import { useToast } from "../components/Toast";

export function BillingHistoryPage() {
  const { notify } = useToast();
  const [bills, setBills] = useState<BillListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selected, setSelected] = useState<Bill | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    const params: Record<string, string> = {};
    if (search.trim()) params.search = search.trim();
    if (dateFrom) params.date_from = dateFrom;
    if (dateTo) params.date_to = dateTo;
    api
      .get<BillListItem[]>("/api/bills", { params })
      .then((res) => setBills(res.data))
      .catch((err) => notify(errorMessage(err), "error"))
      .finally(() => setLoading(false));
  }, [search, dateFrom, dateTo, notify]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  async function openBill(id: number) {
    setLoadingDetail(true);
    try {
      const res = await api.get<Bill>(`/api/bills/${id}`);
      setSelected(res.data);
    } catch (err) {
      notify(errorMessage(err), "error");
    } finally {
      setLoadingDetail(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-8">
      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold text-stone-800">Billing History</h1>
        <p className="mt-1 text-sm text-stone-500">
          View and reprint any previously completed bill.
        </p>
      </div>

      {/* Filters */}
      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:flex-row sm:items-end">
        <div className="flex-1">
          <label className="mb-1 block text-xs font-medium text-stone-500">Search</label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <Input
              placeholder="Bill no., customer name or contact…"
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-stone-500">From</label>
          <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-stone-500">To</label>
          <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        </div>
        {(search || dateFrom || dateTo) && (
          <Button
            variant="ghost"
            onClick={() => {
              setSearch("");
              setDateFrom("");
              setDateTo("");
            }}
          >
            Reset
          </Button>
        )}
      </div>

      {loading ? (
        <Spinner label="Loading bills…" />
      ) : bills.length === 0 ? (
        <EmptyState
          icon={<ReceiptText className="h-12 w-12" />}
          title="No bills found"
          description="Completed bills from the Point of Sale will appear here."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          {/* Table (desktop) */}
          <table className="hidden w-full text-sm md:table">
            <thead className="bg-stone-50 text-left text-xs uppercase tracking-wide text-stone-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Bill No.</th>
                <th className="px-5 py-3 font-semibold">Date & Time</th>
                <th className="px-5 py-3 font-semibold">Customer</th>
                <th className="px-5 py-3 font-semibold">Billed By</th>
                <th className="px-5 py-3 text-center font-semibold">Items</th>
                <th className="px-5 py-3 text-right font-semibold">Total</th>
                <th className="px-5 py-3 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {bills.map((b) => (
                <tr key={b.id} className="transition hover:bg-crust-50/50">
                  <td className="px-5 py-3 font-semibold text-crust-700">{b.bill_number}</td>
                  <td className="px-5 py-3 text-stone-600">{formatDateTime(b.created_at)}</td>
                  <td className="px-5 py-3">
                    <div className="font-medium text-stone-800">{b.customer_name}</div>
                    <div className="text-xs text-stone-400">{b.customer_contact}</div>
                  </td>
                  <td className="px-5 py-3 text-stone-600">{b.created_by_name ?? "—"}</td>
                  <td className="px-5 py-3 text-center">
                    <Badge tone="neutral">{b.item_count}</Badge>
                  </td>
                  <td className="px-5 py-3 text-right font-semibold text-stone-800">
                    {formatCurrency(b.total_amount)}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <Button size="sm" variant="outline" onClick={() => openBill(b.id)}>
                      <Eye className="h-4 w-4" /> View
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Cards (mobile) */}
          <ul className="divide-y divide-stone-100 md:hidden">
            {bills.map((b) => (
              <li key={b.id} className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold text-crust-700">{b.bill_number}</p>
                    <p className="text-xs text-stone-400">{formatDateTime(b.created_at)}</p>
                  </div>
                  <p className="font-semibold text-stone-800">{formatCurrency(b.total_amount)}</p>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <div className="text-sm">
                    <span className="font-medium text-stone-700">{b.customer_name}</span>
                    <span className="text-stone-400"> · {b.item_count} items</span>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => openBill(b.id)}>
                    <Eye className="h-4 w-4" /> View
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {loadingDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/30">
          <Spinner />
        </div>
      )}

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? `Bill ${selected.bill_number}` : "Bill"}
        footer={
          <>
            <Button variant="ghost" onClick={() => setSelected(null)}>
              Close
            </Button>
            {selected && (
              <Button variant="secondary" onClick={() => downloadBillPdf(selected)}>
                <Download className="h-5 w-5" /> Download
              </Button>
            )}
            <Button onClick={() => window.print()}>
              <Printer className="h-5 w-5" /> Print
            </Button>
          </>
        }
      >
        {selected && (
          <div className="overflow-hidden rounded-2xl border border-stone-200">
            <BillReceipt bill={selected} />
          </div>
        )}
      </Modal>

      {/* Printable receipt mounted at <body> level so printing is not blocked by the modal */}
      <BillPrintArea bill={selected} />
    </div>
  );
}
