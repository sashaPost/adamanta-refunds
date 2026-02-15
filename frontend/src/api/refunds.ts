import { http, httpOptions } from "./http";
import type {
  IbanValidateOut,
  RefundCreateIn,
  RefundCreateOut,
  RefundDetail,
  RefundListItem,
  RefundStatusUpdateIn,
  RefundStatusUpdateOut,
} from "./types";

const API_BASE = "/api/v1";

export type RefundListParams = {
  status?: string;
  country?: string;
  created_from?: string;
  created_to?: string;
};

function qs(params: RefundListParams): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === "") continue;
    sp.set(k, v);
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

export function listRefunds(params: RefundListParams): Promise<RefundListItem[]> {
  return http<RefundListItem[]>(`${API_BASE}/refunds/${qs(params)}`);
}

export function getRefund(id: number): Promise<RefundDetail> {
  return http<RefundDetail>(`${API_BASE}/refunds/${id}/`);
}

export function createRefund(payload: RefundCreateIn): Promise<RefundCreateOut> {
  return http<RefundCreateOut>(`${API_BASE}/refunds/`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateRefundStatus(
  id: number,
  payload: RefundStatusUpdateIn
): Promise<RefundStatusUpdateOut> {
  return http<RefundStatusUpdateOut>(`${API_BASE}/refunds/${id}/status/`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function canUpdateRefundStatus(id: number): Promise<boolean> {
  const res = await httpOptions(`${API_BASE}/refunds/${id}/status/`);
  // DRF will typically return 200 for OPTIONS if allowed, 403/401 otherwise.
  return res.ok;
}

export function validateIban(iban: string): Promise<IbanValidateOut> {
  return http<IbanValidateOut>(`${API_BASE}/iban/validate/`, {
    method: "POST",
    body: JSON.stringify({ iban }),
  });
}
