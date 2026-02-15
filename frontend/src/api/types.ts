export type RefundStatus = "pending" | "approved" | "rejected";

export type RefundListItem = {
  id: number;
  status: RefundStatus;
  country: string;
  created_at: string;
  updated_at: string;
};

export type RefundItem = {
  sku: string;
  name: string;
  quantity: number;
  price: string | null;
};

export type StatusHistoryEntry = {
  from_status: RefundStatus;
  to_status: RefundStatus;
  changed_at: string;
  changed_by: { id: number; username: string | null };
};

export type RefundDetail = {
  id: number;
  iban: string;
  country: string;
  status: RefundStatus;
  created_at: string;
  updated_at: string;
  items: RefundItem[];
  status_history: StatusHistoryEntry[];
};

export type RefundCreateIn = {
  iban: string;
  items: Array<{
    sku: string;
    name: string;
    quantity: number;
    price?: string | null;
  }>;
};

export type RefundCreateOut = { id: number };

export type RefundStatusUpdateIn = { status: RefundStatus };
export type RefundStatusUpdateOut = { status: RefundStatus };

export type IbanValidateOut = { valid: boolean };

export type ApiProblem =
  | { detail: string }
  | Record<string, unknown>;
