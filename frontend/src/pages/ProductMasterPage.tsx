import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  Plus,
  Search,
  Pencil,
  Croissant,
  ImageUp,
  Loader2,
} from "lucide-react";
import { api, errorMessage } from "../api/client";
import { formatCurrency } from "../lib/format";
import type { Product } from "../types";
import { Button, Field, Input, Textarea, Spinner, Badge, EmptyState } from "../components/ui";
import { Modal } from "../components/Modal";
import { ProductImage } from "../components/ProductImage";
import { useToast } from "../components/Toast";

type FilterStatus = "all" | "active" | "inactive";

interface FormState {
  name: string;
  description: string;
  price: string;
  image_url: string;
  is_active: boolean;
}

const emptyForm: FormState = {
  name: "",
  description: "",
  price: "",
  image_url: "",
  is_active: true,
};

export function ProductMasterPage() {
  const { notify } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<FilterStatus>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function load() {
    setLoading(true);
    api
      .get<Product[]>("/api/products")
      .then((res) => setProducts(res.data))
      .catch((err) => notify(errorMessage(err), "error"))
      .finally(() => setLoading(false));
  }

  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter === "active" && !p.is_active) return false;
      if (statusFilter === "inactive" && p.is_active) return false;
      if (q && !p.name.toLowerCase().includes(q) && !(p.description ?? "").toLowerCase().includes(q))
        return false;
      return true;
    });
  }, [products, search, statusFilter]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setErrors({});
    setModalOpen(true);
  }

  function openEdit(p: Product) {
    setEditing(p);
    setForm({
      name: p.name,
      description: p.description ?? "",
      price: String(p.price),
      image_url: p.image_url ?? "",
      is_active: p.is_active,
    });
    setErrors({});
    setModalOpen(true);
  }

  async function onPickImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await api.post<{ image_url: string }>("/api/products/upload-image", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setForm((f) => ({ ...f, image_url: res.data.image_url }));
      notify("Image uploaded.", "success");
    } catch (err) {
      notify(errorMessage(err, "Image upload failed."), "error");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = "Product name is required.";
    const price = parseFloat(form.price);
    if (!form.price || Number.isNaN(price) || price <= 0) e.price = "Enter a valid price greater than 0.";
    if (!form.image_url.trim()) e.image = "A product image is required.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    if (!validate()) return;
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      price: parseFloat(form.price),
      image_url: form.image_url.trim(),
      is_active: form.is_active,
    };
    try {
      if (editing) {
        await api.put(`/api/products/${editing.id}`, payload);
        notify("Product updated.", "success");
      } else {
        await api.post("/api/products", payload);
        notify("Product added.", "success");
      }
      setModalOpen(false);
      load();
    } catch (err) {
      notify(errorMessage(err, "Could not save the product."), "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-stone-800">Product Master</h1>
          <p className="mt-1 text-sm text-stone-500">
            Manage your bakery catalogue. Only active products appear on the billing screen.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-5 w-5" /> Add Product
        </Button>
      </div>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <Input
            placeholder="Search products…"
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-1 rounded-xl border border-stone-200 bg-white p-1">
          {(["all", "active", "inactive"] as FilterStatus[]).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium capitalize transition ${
                statusFilter === s
                  ? "bg-crust-600 text-white"
                  : "text-stone-500 hover:bg-stone-100"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <Spinner label="Loading products…" />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Croissant className="h-12 w-12" />}
          title={products.length === 0 ? "No products yet" : "No matching products"}
          description={
            products.length === 0
              ? "Add your first bakery product to get started."
              : "Try a different search or filter."
          }
          action={
            products.length === 0 ? (
              <Button onClick={openCreate} className="mt-2">
                <Plus className="h-5 w-5" /> Add Product
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <div
              key={p.id}
              className="flex overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:shadow-md"
            >
              <ProductImage
                src={p.image_url}
                name={p.name}
                className="h-auto w-28 shrink-0 object-cover"
              />
              <div className="flex min-w-0 flex-1 flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="truncate font-semibold text-stone-800">{p.name}</h3>
                  {p.is_active ? (
                    <Badge tone="green">Active</Badge>
                  ) : (
                    <Badge tone="red">Inactive</Badge>
                  )}
                </div>
                {p.description && (
                  <p className="mt-1 line-clamp-2 text-xs text-stone-500">{p.description}</p>
                )}
                <div className="mt-auto flex items-center justify-between pt-3">
                  <span className="font-display text-lg font-bold text-crust-700">
                    {formatCurrency(p.price)}
                  </span>
                  <Button size="sm" variant="outline" onClick={() => openEdit(p)}>
                    <Pencil className="h-4 w-4" /> Edit
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / edit modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Product" : "Add Product"}
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="product-form" loading={saving}>
              {editing ? "Save changes" : "Add product"}
            </Button>
          </>
        }
      >
        <form id="product-form" onSubmit={onSubmit} className="space-y-4">
          <div className="flex gap-4">
            <div className="shrink-0">
              <div className="h-28 w-28 overflow-hidden rounded-xl border border-stone-200 bg-crust-100">
                <ProductImage src={form.image_url} name={form.name || "Product"} className="h-full w-full object-cover" />
              </div>
            </div>
            <div className="flex flex-1 flex-col justify-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={onPickImage}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImageUp className="h-4 w-4" />}
                {uploading ? "Uploading…" : "Upload image"}
              </Button>
              <Input
                placeholder="…or paste an image URL"
                value={form.image_url}
                invalid={!!errors.image}
                onChange={(e) => setForm((f) => ({ ...f, image_url: e.target.value }))}
              />
              {errors.image && <p className="text-xs font-medium text-red-600">{errors.image}</p>}
            </div>
          </div>

          <Field label="Product Name" htmlFor="p-name" required error={errors.name}>
            <Input
              id="p-name"
              value={form.name}
              invalid={!!errors.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Butter Croissant"
            />
          </Field>

          <Field label="Description" htmlFor="p-desc" hint="Optional short description.">
            <Textarea
              id="p-desc"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="A short, tasty description…"
            />
          </Field>

          <Field label="Selling Price (₹)" htmlFor="p-price" required error={errors.price}>
            <Input
              id="p-price"
              type="number"
              min="0"
              step="0.01"
              value={form.price}
              invalid={!!errors.price}
              onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
              placeholder="0.00"
            />
          </Field>

          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-stone-200 p-3">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
              className="h-4 w-4 accent-crust-600"
            />
            <div>
              <p className="text-sm font-medium text-stone-700">Active</p>
              <p className="text-xs text-stone-400">Only active products appear on the POS grid.</p>
            </div>
          </label>
        </form>
      </Modal>
    </div>
  );
}
