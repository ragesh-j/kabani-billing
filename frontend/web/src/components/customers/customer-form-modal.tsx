"use client";

import { FormEvent, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { Customer } from "@/lib/types";
import { Modal } from "@/components/ui/modal";
import { FormField } from "@/components/ui/form-field";

type Props = {
  customer?: Customer; // present = edit mode
  onClose: () => void;
  onSaved: (customer: Customer) => void;
};

type Errors = Partial<Record<"name" | "email" | "phone", string>>;

// Quick checks for instant feedback. The backend is still the source of truth.
function validate(v: { name: string; email: string; phone: string }): Errors {
  const errors: Errors = {};
  if (v.name.trim().length < 2) errors.name = "Name must be at least 2 characters";
  if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) errors.email = "Enter a valid email address";
  if (v.phone.trim().length > 20) errors.phone = "Phone must be 20 characters or fewer";
  return errors;
}

export function CustomerFormModal({ customer, onClose, onSaved }: Props) {
  const [values, setValues] = useState({
    name: customer?.name ?? "",
    email: customer?.email ?? "",
    phone: customer?.phone ?? "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const set = (key: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError("");

    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      const saved = await api<Customer>(customer ? `/api/customers/${customer.id}` : "/api/customers", {
        method: customer ? "PUT" : "POST",
        body: JSON.stringify(values),
      });
      toast.success(customer ? "Customer updated" : "Customer added");
      onSaved(saved);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setErrors({ email: "A customer with this email already exists" });
      } else if (err instanceof ApiError && err.details) {
        setErrors(
          Object.fromEntries(Object.entries(err.details).map(([k, msgs]) => [k, msgs[0]]))
        );
      } else {
        setFormError(err instanceof ApiError ? err.message : "Something went wrong");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={customer ? "Edit customer" : "Add customer"} onClose={onClose}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError && (
          <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {formError}
          </div>
        )}
        <FormField id="name" label="Name" required autoFocus value={values.name} onChange={set("name")} error={errors.name} />
        <FormField id="email" label="Email" type="email" required autoComplete="off" value={values.email} onChange={set("email")} error={errors.email} />
        <FormField id="phone" label="Phone" type="tel" value={values.phone} onChange={set("phone")} error={errors.phone} hint="Optional" />

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving && <Loader2 size={16} className="animate-spin" aria-hidden />}
            {saving ? "Saving..." : customer ? "Save changes" : "Add customer"}
          </button>
        </div>
      </form>
    </Modal>
  );
}