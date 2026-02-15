import React from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";

import { ApiError } from "../api/http";
import { createRefund, validateIban } from "../api/refunds";
import type { RefundCreateIn } from "../api/types";
import { FieldError } from "../components/field-error";

type FormValues = {
  iban: string;
  // Backend derives country from IBAN validation; we show it as a UX hint only.
  country_hint: string;
  items: Array<{
    sku: string;
    name: string;
    quantity: number;
    price?: string;
  }>;
};

function normalizeIban(raw: string): string {
  return (raw || "").replace(/\s+/g, "").toUpperCase();
}

export function RefundCreatePage(): JSX.Element {
  const nav = useNavigate();

  const {
    register,
    control,
    handleSubmit,
    setError,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    defaultValues: {
      iban: "",
      country_hint: "",
      items: [{ sku: "", name: "", quantity: 1, price: "" }],
    },
    mode: "onBlur",
  });

  const { fields, append, remove } = useFieldArray({ control, name: "items" });

  const create = useMutation({
    mutationFn: (payload: RefundCreateIn) => createRefund(payload),
    onSuccess: (out) => {
      nav(`/refunds/${out.id}`);
    },
    onError: (err: unknown) => {
      if (!(err instanceof ApiError)) return;

      // Backend can return {detail: "..."} or DRF field errors.
      const p = err.problem;
      if (p && typeof p === "object" && "detail" in p) {
        setError("iban", { type: "server", message: String((p as any).detail) });
        return;
      }

      if (p && typeof p === "object") {
        // Basic mapping for serializer-style errors.
        if ("iban" in p) {
          const msg = Array.isArray((p as any).iban)
            ? String((p as any).iban[0])
            : String((p as any).iban);
          setError("iban", { type: "server", message: msg });
        }
        if ("items" in p && Array.isArray((p as any).items)) {
          const items = (p as any).items as Array<Record<string, unknown>>;
          items.forEach((itemErr, idx) => {
            if (!itemErr || typeof itemErr !== "object") return;
            for (const key of ["sku", "name", "quantity", "price"]) {
              if (key in itemErr) {
                const msg = Array.isArray((itemErr as any)[key])
                  ? String((itemErr as any)[key][0])
                  : String((itemErr as any)[key]);
                setError(`items.${idx}.${key}` as any, {
                  type: "server",
                  message: msg,
                });
              }
            }
          });
        }
      }
    },
  });

  const ibanRaw = watch("iban");
  const ibanNormalized = normalizeIban(ibanRaw);

  const ibanCheck = useMutation({
    mutationFn: (iban: string) => validateIban(iban),
    onSuccess: () => {
      // Backend does not return country_code; show only that it's valid.
      setValue("country_hint", "Detected from IBAN on the server (not shown here).", {
        shouldDirty: false,
        shouldTouch: true,
      });
    },
    onError: (err: unknown) => {
      if (err instanceof ApiError) {
        setValue("country_hint", "", { shouldDirty: false, shouldTouch: true });
        setError("iban", { type: "server", message: err.message });
      }
    },
  });

  const onSubmit = (v: FormValues) => {
    const payload: RefundCreateIn = {
      iban: normalizeIban(v.iban),
      items: v.items.map((it) => ({
        sku: it.sku.trim(),
        name: it.name.trim(),
        quantity: Number(it.quantity),
        ...(it.price && it.price.trim() ? { price: it.price.trim() } : {}),
      })),
    };
    return create.mutateAsync(payload);
  };

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <header>
        <h1 style={{ margin: 0 }}>Create refund</h1>
        <div className="muted">POST /api/v1/refunds/</div>
      </header>

      <form className="card" onSubmit={handleSubmit(onSubmit)}>
        <div className="row">
          <div>
            <label htmlFor="iban">IBAN</label>
            <input
              id="iban"
              placeholder="DE89 3704 0044 0532 0130 00"
              {...register("iban", {
                required: "IBAN is required.",
                validate: (v) =>
                  normalizeIban(v).length >= 10 || "IBAN looks too short.",
              })}
            />
            <FieldError message={errors.iban?.message} />
            <div className="help" style={{ marginTop: 6 }}>
              The server validates IBAN and derives the country code from it.
            </div>
          </div>

          <div>
            <label htmlFor="country">Country</label>
            <input
              id="country"
              disabled
              placeholder="Derived from IBAN"
              {...register("country_hint")}
            />
            <div className="help" style={{ marginTop: 6 }}>
              {ibanCheck.isPending ? "Validating IBAN…" : watch("country_hint") || ""}
            </div>
            <div className="actions" style={{ marginTop: 10 }}>
              <button
                type="button"
                onClick={() => ibanCheck.mutate(ibanNormalized)}
                disabled={ibanCheck.isPending || ibanNormalized.length < 10}
              >
                Validate IBAN
              </button>
            </div>
          </div>
        </div>

        <hr />

        <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 16 }}>Items</h2>
          <span className="muted">At least one item is required.</span>
          <div style={{ marginLeft: "auto" }}>
            <button
              type="button"
              onClick={() => append({ sku: "", name: "", quantity: 1, price: "" })}
            >
              Add item
            </button>
          </div>
        </div>

        <div style={{ display: "grid", gap: 12, marginTop: 12 }}>
          {fields.map((f, idx) => (
            <div key={f.id} className="card" style={{ padding: 12 }}>
              <div className="row">
                <div>
                  <label htmlFor={`items.${idx}.sku`}>SKU</label>
                  <input
                    id={`items.${idx}.sku`}
                    {...register(`items.${idx}.sku`, {
                      required: "SKU is required.",
                      maxLength: { value: 64, message: "Max 64 characters." },
                    })}
                  />
                  <FieldError message={errors.items?.[idx]?.sku?.message} />
                </div>
                <div>
                  <label htmlFor={`items.${idx}.name`}>Name</label>
                  <input
                    id={`items.${idx}.name`}
                    {...register(`items.${idx}.name`, {
                      required: "Name is required.",
                      maxLength: { value: 256, message: "Max 256 characters." },
                    })}
                  />
                  <FieldError message={errors.items?.[idx]?.name?.message} />
                </div>
              </div>

              <div className="row" style={{ marginTop: 10 }}>
                <div>
                  <label htmlFor={`items.${idx}.quantity`}>Qty</label>
                  <input
                    id={`items.${idx}.quantity`}
                    type="number"
                    min={1}
                    {...register(`items.${idx}.quantity`, {
                      required: "Quantity is required.",
                      valueAsNumber: true,
                      min: { value: 1, message: "Must be >= 1." },
                    })}
                  />
                  <FieldError message={errors.items?.[idx]?.quantity?.message} />
                </div>
                <div>
                  <label htmlFor={`items.${idx}.price`}>Price (optional)</label>
                  <input
                    id={`items.${idx}.price`}
                    inputMode="decimal"
                    placeholder="12.99"
                    {...register(`items.${idx}.price`, {
                      validate: (v) => {
                        if (!v || !v.trim()) return true;
                        return /^\d+(?:\.\d{1,2})?$/.test(v.trim())
                          ? true
                          : "Use a decimal with up to 2 digits.";
                      },
                    })}
                  />
                  <FieldError message={errors.items?.[idx]?.price?.message} />
                </div>
              </div>

              <div className="actions" style={{ marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => remove(idx)}
                  disabled={fields.length <= 1}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>

        {create.isError ? (
          <div className="error" style={{ marginTop: 12 }}>
            {create.error instanceof ApiError
              ? create.error.message
              : "Failed to create refund."}
          </div>
        ) : null}

        <div className="actions" style={{ marginTop: 14 }}>
          <button type="submit" disabled={isSubmitting || create.isPending}>
            {create.isPending ? "Creating…" : "Create"}
          </button>
        </div>
      </form>
    </div>
  );
}
