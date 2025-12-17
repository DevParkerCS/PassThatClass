export type BillingErrorCode =
  | "NOT_SIGNED_IN"
  | "EXISTING_PRO_PLAN"
  | "ERROR_CREATING_SESSION";

export class BillingError extends Error {
  code: BillingErrorCode;
  status?: number;

  constructor(code: BillingErrorCode, message?: string, status?: number) {
    super(message ?? code);
    this.code = code;
    this.status = status;
  }
}
