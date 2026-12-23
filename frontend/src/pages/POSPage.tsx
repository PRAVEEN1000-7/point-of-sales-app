import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  X,
  Printer,
  Download,
  CheckCircle2,
  User,
  Phone,
  PackageX,
} from "lucide-react";
import { api, errorMessage } from "../api/client";
import { formatCurrency } from "../lib/format";
import type { Bill, CartLine, Product } from "../types";
import { Button, Field, Input, Spinner, EmptyState } from "../components/ui";
import { ProductImage } from "../components/ProductImage";
import { Modal } from "../components/Modal";
import { BillReceipt } from "../components/BillReceipt";
import { BillPrintArea } from "../components/BillPrintArea";
import { downloadBillPdf } from "../lib/billPdf";
import { useToast } from "../components/Toast";

function newIdemKey(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function POSPage() {
  const { notify } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerContact, setCustomerContact] = useState("");
  const [cartOpen, setCartOpen] = useState(false); // mobile drawer
  const [submitting, setSubmitting] = useState(false);
  const [completedBill, setCompletedBill] = useState<Bill | null>(null);
  const [errors, setErrors] = useState<{ name?: string; contact?: string }>({});
  const idemKey = useRef<string>(newIdemKey());

  useEffect(() => {
    api
      .get<Product[]>("/api/products", { params: { active_only: true } })
      .then((res) => setProducts(res.data))
      .catch((err) => notify(errorMessage(err), "error"))
      .finally(() => setLoading(false));
  }, [notify]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.description ?? "").toLowerCase().includes(q)
    );
  }, [products, search]);

  const total = useMemo(
    () => cart.reduce((sum, l) => sum + Number(l.product.price) * l.quantity, 0),
    [cart]
  );
  const itemCount = useMemo(() => cart.reduce((n, l) => n + l.quantity, 0), [cart]);

  function addToCart(product: Product) {
    setCart((prev) => {
      const existing = prev.find((l) => l.product.id === product.id);
      if (existing) {
        return prev.map((l) =>
          l.product.id === product.id ? { ...l, quantity: l.quantity + 1 } : l
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  }

  function setQuantity(productId: number, qty: number) {
    if (qty <= 0) {
      setCart((prev) => prev.filter((l) => l.product.id !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((l) => (l.product.id === productId ? { ...l, quantity: Math.min(qty, 1000) } : l))
    );
  }

  function removeLine(productId: number) {
    setCart((prev) => prev.filter((l) => l.product.id !== productId));
  }

  function resetSale() {
    setCart([]);
    setCustomerName("");
    setCustomerContact("");
    setErrors({});
    idemKey.current = newIdemKey();
  }

  function validate(): boolean {
    const e: { name?: string; contact?: string } = {};
    if (!customerName.trim()) e.name = "Customer name is required.";
    const contact = customerContact.trim();
    if (!contact) e.contact = "Contact number is required.";
    else if (!/^[0-9+\-\s()]{7,20}$/.test(contact)) e.contact = "Enter a valid contact number.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function finalize() {
    if (cart.length === 0) {
      notify("Add at least one product to the cart.", "error");
      return;
    }
    if (!validate()) {
      setCartOpen(true);
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post<Bill>("/api/bills", {
        customer_name: customerName.trim(),
        customer_contact: customerContact.trim(),
        idempotency_key: idemKey.current,
        items: cart.map((l) => ({ product_id: l.product.id, quantity: l.quantity })),
      });
      setCompletedBill(res.data);
      setCartOpen(false);
      notify(`Bill ${res.data.bill_number} saved.`, "success");
    } catch (err) {
      notify(errorMessage(err, "Could not finalize the bill."), "error");
    } finally {
      setSubmitting(false);
    }
  }

  const CartPanel = (
    <div className="flex h-full w-full min-w-0 flex-col">
      <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4">
        <div className="flex items-center gap-2">
          <ShoppingCart className="h-5 w-5 text-crust-600" />
          <h2 className="font-semibold text-stone-800">Current Order</h2>
          {itemCount > 0 && (
            <span className="rounded-full bg-crust-600 px-2 py-0.5 text-xs font-bold text-white">
              {itemCount}
            </span>
          )}
        </div>
        <button
          className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 lg:hidden"
          onClick={() => setCartOpen(false)}
          aria-label="Close cart"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-3">
        {cart.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 py-10 text-center text-stone-400">
            <ShoppingCart className="h-10 w-10 text-stone-300" />
            <p className="text-sm">Your cart is empty.</p>
            <p className="text-xs">Tap a product to add it.</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {cart.map((line) => (
              <li
                key={line.product.id}
                className="flex items-center gap-3 rounded-xl border border-stone-100 p-2"
              >
                <ProductImage
                  src={line.product.image_url}
                  name={line.product.name}
                  className="h-12 w-12 shrink-0 rounded-lg object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-stone-800">
                    {line.product.name}
                  </p>
                  <p className="text-xs text-stone-500">
                    {formatCurrency(line.product.price)} ·{" "}
                    <span className="font-medium text-crust-700">
                      {formatCurrency(Number(line.product.price) * line.quantity)}
                    </span>
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    onClick={() => setQuantity(line.product.id, line.quantity - 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-stone-100 text-stone-600 hover:bg-stone-200"
                    aria-label="Decrease"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <input
                    value={line.quantity}
                    onChange={(e) => {
                      const v = parseInt(e.target.value.replace(/\D/g, ""), 10);
                      setQuantity(line.product.id, Number.isNaN(v) ? 0 : v);
                    }}
                    className="h-7 w-9 rounded-lg border border-stone-200 text-center text-sm font-semibold"
                    inputMode="numeric"
                    aria-label="Quantity"
                  />
                  <button
                    onClick={() => setQuantity(line.product.id, line.quantity + 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-stone-100 text-stone-600 hover:bg-stone-200"
                    aria-label="Increase"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => removeLine(line.product.id)}
                    className="ml-1 flex h-7 w-7 items-center justify-center rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-600"
                    aria-label="Remove"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-3 border-t border-stone-100 bg-stone-50 px-5 py-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Customer Name" htmlFor="cust-name" required error={errors.name}>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <Input
                id="cust-name"
                className="pl-9"
                placeholder="e.g. Priya Sharma"
                value={customerName}
                invalid={!!errors.name}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </div>
          </Field>
          <Field label="Contact" htmlFor="cust-contact" required error={errors.contact}>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <Input
                id="cust-contact"
                className="pl-9"
                placeholder="e.g. 98765 43210"
                value={customerContact}
                invalid={!!errors.contact}
                onChange={(e) => setCustomerContact(e.target.value)}
              />
            </div>
          </Field>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-white px-4 py-3 shadow-sm">
          <span className="text-sm font-medium text-stone-500">Total</span>
          <span className="font-display text-2xl font-bold text-crust-700">
            {formatCurrency(total)}
          </span>
        </div>

        <div className="flex gap-2">
          <Button
            variant="ghost"
            onClick={resetSale}
            disabled={cart.length === 0 || submitting}
          >
            Clear
          </Button>
          <Button
            fullWidth
            size="lg"
            onClick={finalize}
            loading={submitting}
            disabled={cart.length === 0}
          >
            <CheckCircle2 className="h-5 w-5" />
            Finalize & Print
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative flex h-[calc(100vh-0px)] md:h-screen">
      {/* Products */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="sticky top-0 z-10 border-b border-stone-200 bg-crust-50/95 px-4 py-4 backdrop-blur md:px-8">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-bold text-stone-800">Point of Sale</h1>
              <p className="text-sm text-stone-500">Tap a product to add it to the order.</p>
            </div>
          </div>
          <div className="relative mt-4 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <Input
              placeholder="Search products…"
              className="pl-10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-5 pb-28 md:px-8 lg:pb-5">
          {loading ? (
            <Spinner label="Loading products…" />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<PackageX className="h-12 w-12" />}
              title={products.length === 0 ? "No active products" : "No matching products"}
              description={
                products.length === 0
                  ? "Ask a Super Admin to add products in Product Master."
                  : "Try a different search term."
              }
            />
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
              {filtered.map((p) => {
                const inCart = cart.find((l) => l.product.id === p.id);
                return (
                  <button
                    key={p.id}
                    onClick={() => addToCart(p)}
                    className="group relative flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-crust-400"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-crust-100">
                      <ProductImage
                        src={p.image_url}
                        name={p.name}
                        className="h-full w-full object-cover transition group-hover:scale-105"
                      />
                      {inCart && (
                        <span className="absolute right-2 top-2 flex h-7 min-w-7 items-center justify-center rounded-full bg-crust-600 px-2 text-xs font-bold text-white shadow">
                          {inCart.quantity}
                        </span>
                      )}
                      <span className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-crust-700 opacity-0 shadow transition group-hover:opacity-100">
                        <Plus className="h-5 w-5" />
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-3">
                      <p className="line-clamp-2 text-sm font-semibold leading-snug text-stone-800">
                        {p.name}
                      </p>
                      <p className="mt-auto pt-2 font-display text-lg font-bold text-crust-700">
                        {formatCurrency(p.price)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Desktop cart */}
      <aside className="hidden w-[380px] shrink-0 overflow-hidden border-l border-stone-200 bg-white lg:flex no-print">
        {CartPanel}
      </aside>

      {/* Mobile cart floating button */}
      <button
        onClick={() => setCartOpen(true)}
        className="fixed bottom-5 left-1/2 z-30 flex -translate-x-1/2 items-center gap-3 rounded-full bg-crust-600 px-6 py-3 font-semibold text-white shadow-xl lg:hidden no-print"
      >
        <ShoppingCart className="h-5 w-5" />
        {itemCount > 0 ? `${itemCount} item${itemCount > 1 ? "s" : ""}` : "Cart"}
        <span className="font-bold">{formatCurrency(total)}</span>
      </button>

      {/* Mobile cart drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-40 lg:hidden no-print">
          <div className="absolute inset-0 bg-stone-900/40" onClick={() => setCartOpen(false)} />
          <div className="animate-fade-in absolute inset-y-0 right-0 w-full max-w-md bg-white shadow-2xl">
            {CartPanel}
          </div>
        </div>
      )}

      {/* Completed bill modal */}
      <Modal
        open={!!completedBill}
        onClose={() => {
          setCompletedBill(null);
          resetSale();
        }}
        title="Bill completed"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                setCompletedBill(null);
                resetSale();
              }}
            >
              New Sale
            </Button>
            {completedBill && (
              <Button variant="secondary" onClick={() => downloadBillPdf(completedBill)}>
                <Download className="h-5 w-5" />
                Download
              </Button>
            )}
            <Button onClick={() => window.print()}>
              <Printer className="h-5 w-5" />
              Print Bill
            </Button>
          </>
        }
      >
        {completedBill && (
          <div className="overflow-hidden rounded-2xl border border-stone-200">
            <BillReceipt bill={completedBill} />
          </div>
        )}
      </Modal>

      {/* Printable receipt mounted at <body> level so printing is not blocked by the modal */}
      <BillPrintArea bill={completedBill} />
    </div>
  );
}
