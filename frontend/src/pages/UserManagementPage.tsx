import { useEffect, useState, type FormEvent } from "react";
import { Plus, Pencil, Users, ShieldCheck, UserRound } from "lucide-react";
import { api, errorMessage } from "../api/client";
import { formatDate } from "../lib/format";
import type { Role, User } from "../types";
import { useAuth } from "../auth/AuthContext";
import { Button, Field, Input, Spinner, Badge, EmptyState } from "../components/ui";
import { Modal } from "../components/Modal";
import { useToast } from "../components/Toast";

interface FormState {
  name: string;
  email: string;
  password: string;
  role: Role;
  is_active: boolean;
}

const emptyForm: FormState = {
  name: "",
  email: "",
  password: "",
  role: "cashier",
  is_active: true,
};

export function UserManagementPage() {
  const { notify } = useToast();
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  function load() {
    setLoading(true);
    api
      .get<User[]>("/api/users")
      .then((res) => setUsers(res.data))
      .catch((err) => notify(errorMessage(err), "error"))
      .finally(() => setLoading(false));
  }

  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setErrors({});
    setModalOpen(true);
  }

  function openEdit(u: User) {
    setEditing(u);
    setForm({
      name: u.name,
      email: u.email,
      password: "",
      role: u.role,
      is_active: u.is_active,
    });
    setErrors({});
    setModalOpen(true);
  }

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = "Name is required.";
    if (!form.email.trim()) e.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = "Enter a valid email.";
    if (!editing && form.password.length < 6) e.password = "Password must be at least 6 characters.";
    if (editing && form.password && form.password.length < 6)
      e.password = "Password must be at least 6 characters.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      if (editing) {
        const payload: Record<string, unknown> = {
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          role: form.role,
          is_active: form.is_active,
        };
        if (form.password) payload.password = form.password;
        await api.put(`/api/users/${editing.id}`, payload);
        notify("User updated.", "success");
      } else {
        await api.post("/api/users", {
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          password: form.password,
          role: form.role,
          is_active: form.is_active,
        });
        notify("User created.", "success");
      }
      setModalOpen(false);
      load();
    } catch (err) {
      notify(errorMessage(err, "Could not save the user."), "error");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(u: User) {
    try {
      await api.put(`/api/users/${u.id}`, { is_active: !u.is_active });
      notify(`${u.name} ${u.is_active ? "deactivated" : "activated"}.`, "success");
      load();
    } catch (err) {
      notify(errorMessage(err), "error");
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 md:px-8 md:py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-stone-800">User Management</h1>
          <p className="mt-1 text-sm text-stone-500">
            Create cashier accounts and control who can sign in.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-5 w-5" /> Add User
        </Button>
      </div>

      {loading ? (
        <Spinner label="Loading users…" />
      ) : users.length === 0 ? (
        <EmptyState icon={<Users className="h-12 w-12" />} title="No users yet" />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 text-left text-xs uppercase tracking-wide text-stone-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Name</th>
                <th className="px-5 py-3 font-semibold">Email</th>
                <th className="px-5 py-3 font-semibold">Role</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="hidden px-5 py-3 font-semibold sm:table-cell">Created</th>
                <th className="px-5 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {users.map((u) => {
                const isSelf = u.id === currentUser?.id;
                return (
                  <tr key={u.id} className="transition hover:bg-crust-50/50">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2 font-medium text-stone-800">
                        {u.role === "super_admin" ? (
                          <ShieldCheck className="h-4 w-4 text-crust-600" />
                        ) : (
                          <UserRound className="h-4 w-4 text-stone-400" />
                        )}
                        {u.name}
                        {isSelf && <span className="text-xs font-normal text-stone-400">(you)</span>}
                      </div>
                    </td>
                    <td className="px-5 py-3 text-stone-600">{u.email}</td>
                    <td className="px-5 py-3">
                      <Badge tone={u.role === "super_admin" ? "amber" : "neutral"}>
                        {u.role === "super_admin" ? "Super Admin" : "Cashier"}
                      </Badge>
                    </td>
                    <td className="px-5 py-3">
                      {u.is_active ? <Badge tone="green">Active</Badge> : <Badge tone="red">Inactive</Badge>}
                    </td>
                    <td className="hidden px-5 py-3 text-stone-500 sm:table-cell">
                      {formatDate(u.created_at)}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="outline" onClick={() => openEdit(u)}>
                          <Pencil className="h-4 w-4" /> Edit
                        </Button>
                        <Button
                          size="sm"
                          variant={u.is_active ? "ghost" : "secondary"}
                          onClick={() => toggleActive(u)}
                          disabled={isSelf}
                          title={isSelf ? "You cannot deactivate your own account" : undefined}
                        >
                          {u.is_active ? "Deactivate" : "Activate"}
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit User" : "Add User"}
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="user-form" loading={saving}>
              {editing ? "Save changes" : "Create user"}
            </Button>
          </>
        }
      >
        <form id="user-form" onSubmit={onSubmit} className="space-y-4">
          <Field label="Name" htmlFor="u-name" required error={errors.name}>
            <Input
              id="u-name"
              value={form.name}
              invalid={!!errors.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Ravi Kumar"
            />
          </Field>

          <Field label="Login Email" htmlFor="u-email" required error={errors.email}>
            <Input
              id="u-email"
              type="email"
              value={form.email}
              invalid={!!errors.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="user@mecandria.com"
            />
          </Field>

          <Field
            label={editing ? "New Password" : "Password"}
            htmlFor="u-password"
            required={!editing}
            error={errors.password}
            hint={editing ? "Leave blank to keep the current password." : "At least 6 characters."}
          >
            <Input
              id="u-password"
              type="password"
              value={form.password}
              invalid={!!errors.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              placeholder="••••••••"
              autoComplete="new-password"
            />
          </Field>

          <Field label="Role" htmlFor="u-role" required>
            <select
              id="u-role"
              value={form.role}
              onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as Role }))}
              disabled={editing?.id === currentUser?.id}
              className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-800 focus:border-crust-500 focus:outline-none focus:ring-2 focus:ring-crust-200 disabled:bg-stone-100"
            >
              <option value="cashier">Cashier</option>
              <option value="super_admin">Super Admin</option>
            </select>
            {editing?.id === currentUser?.id && (
              <p className="text-xs text-stone-400">You cannot change your own role.</p>
            )}
          </Field>

          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-stone-200 p-3">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
              disabled={editing?.id === currentUser?.id}
              className="h-4 w-4 accent-crust-600"
            />
            <div>
              <p className="text-sm font-medium text-stone-700">Active</p>
              <p className="text-xs text-stone-400">Inactive users cannot log in.</p>
            </div>
          </label>
        </form>
      </Modal>
    </div>
  );
}
