import * as React from "react";
import { type InvoiceView, type InvoiceViewChange } from "../invoice-credit";
import { h, useControlled } from "./internal";
import { RawInvoiceCredit } from "./raw/invoice-credit";

export type { DocParty, InvoiceIssue, InvoiceIssueHandler, InvoiceLine, InvoiceView, InvoiceViewChange } from "../invoice-credit";
export { defaultInvoiceLines } from "../invoice-credit";

type RawProps = React.ComponentProps<typeof RawInvoiceCredit>;
type Owned = "view" | "onTcViewChange" | "children";
export type InvoiceCreditProps = Omit<RawProps, Owned> & {
  /** The sheet in front (controlled) */
  view?: InvoiceView;
  /** The sheet in front at first, when `view` isn't set – the invoice by default */
  defaultView?: InvoiceView;
  /** Called with the sheet brought forward */
  onViewChange?: (view: InvoiceView) => void;
};

export function InvoiceCredit({ view, defaultView = "invoice", onViewChange, ...props }: InvoiceCreditProps) {
  const v = useControlled<InvoiceView>(view, defaultView, onViewChange);
  return h(RawInvoiceCredit, {
    ...props,
    view: v.value,
    onTcViewChange: (e: CustomEvent<InvoiceViewChange>) => v.handler(e.detail.view, e),
  });
}
