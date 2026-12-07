"use client";

import {
  Building2,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  User,
  X,
} from "lucide-react";
import { CopyButton } from "@/components/common/copy-button";
import { ErrorState } from "@/components/common/error-state";
import { StatusBadge } from "@/components/common/status-badge";
import {
  PaymentMethodBadge,
  PaymentStatusBadge,
} from "@/components/orders/order-badges";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useOrderInvoicePdfMutation,
  useOrderInvoiceQuery,
} from "@/hooks/use-orders";
import { ApiError } from "@/lib/api/error";
import { formatCurrency, formatDateTime } from "@/lib/format";
import type {
  OrderInvoice,
  OrderInvoiceStatus,
  OrderInvoiceType,
} from "@/types/order";

interface InvoicePreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderId: string;
  orderNumber: string;
}

const INVOICE_TYPE_LABELS: Record<OrderInvoiceType, string> = {
  TAX_INVOICE: "Tax Invoice",
  BILL_OF_SUPPLY: "Bill of Supply",
  EXPORT_INVOICE: "Export Invoice",
};

const INVOICE_STATUS_META: Record<
  OrderInvoiceStatus,
  { label: string; tone: "success" | "destructive" | "muted" }
> = {
  issued: { label: "Issued", tone: "success" },
  cancelled: { label: "Cancelled", tone: "destructive" },
  refunded: { label: "Refunded", tone: "muted" },
};

function InvoiceSkeleton() {
  return (
    <div className="space-y-5" aria-label="Loading invoice">
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
      <Skeleton className="h-44 w-full rounded-xl" />
      <Skeleton className="h-32 w-full rounded-xl" />
    </div>
  );
}

function InvoiceDocumentBody({ invoice }: { invoice: OrderInvoice }) {
  const isIntraState = invoice.taxRegime === "gst_intra_state";
  const isInterState = invoice.taxRegime === "gst_inter_state";
  const isCountryTaxInclusive = invoice.taxRegime === "country_tax_inclusive";
  const sellerCityLine = [
    invoice.seller.city,
    invoice.seller.state,
    invoice.seller.postalCode,
  ]
    .filter(Boolean)
    .join(", ");
  const buyerCityLine = [
    invoice.buyer.city,
    invoice.buyer.district,
    invoice.buyer.state,
    invoice.buyer.postalCode,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="space-y-5 text-xs">
      {/* Meta Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/25 px-4 py-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-semibold text-foreground">
              {invoice.invoiceNumber}
            </span>
            <CopyButton
              value={invoice.invoiceNumber}
              ariaLabel={`Copy invoice number ${invoice.invoiceNumber}`}
            />
            <Badge variant="brand" className="text-[0.68rem]">
              {INVOICE_TYPE_LABELS[invoice.invoiceType]}
            </Badge>
            <StatusBadge
              label={INVOICE_STATUS_META[invoice.invoiceStatus].label}
              tone={INVOICE_STATUS_META[invoice.invoiceStatus].tone}
            />
          </div>
          <p className="tabular-nums text-muted-foreground">
            Issued: {formatDateTime(invoice.issuedAt, "—")} · Order{" "}
            <span className="font-mono text-foreground">
              {invoice.orderNumber}
            </span>{" "}
            ({formatDateTime(invoice.orderDate, "—")})
          </p>
        </div>

        <div className="space-y-0.5 text-left sm:text-right">
          <p className="text-muted-foreground">Place of supply</p>
          <p className="font-medium text-foreground">
            {invoice.placeOfSupply} ({invoice.country} · {invoice.currency})
          </p>
        </div>
      </div>

      {/* Seller & Buyer */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 rounded-xl border border-border bg-card p-4">
          <p className="flex items-center gap-1.5 text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">
            <Building2 className="size-3.5 text-brand" aria-hidden="true" />
            Sold by
          </p>
          <p className="text-sm font-semibold text-foreground">
            {invoice.seller.legalName}
          </p>
          {invoice.seller.gstin ? (
            <p className="font-mono text-[0.72rem] text-foreground/90">
              GSTIN: {invoice.seller.gstin}
            </p>
          ) : null}
          {invoice.seller.pan ? (
            <p className="font-mono text-[0.72rem] text-muted-foreground">
              PAN: {invoice.seller.pan}
            </p>
          ) : null}
          {invoice.seller.addressLine1 ? (
            <p className="text-muted-foreground">{invoice.seller.addressLine1}</p>
          ) : null}
          {invoice.seller.addressLine2 ? (
            <p className="text-muted-foreground">{invoice.seller.addressLine2}</p>
          ) : null}
          {sellerCityLine ? (
            <p className="text-muted-foreground">{sellerCityLine}</p>
          ) : null}
          {invoice.seller.email || invoice.seller.phone ? (
            <p className="pt-0.5 text-muted-foreground">
              {[invoice.seller.email, invoice.seller.phone]
                .filter(Boolean)
                .join(" · ")}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5 rounded-xl border border-border bg-card p-4">
          <p className="flex items-center gap-1.5 text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">
            <User className="size-3.5 text-brand" aria-hidden="true" />
            Bill to / Ship to
          </p>
          <p className="text-sm font-semibold text-foreground">
            {invoice.buyer.fullName || "Customer"}
          </p>
          {invoice.buyer.addressLine1 ? (
            <p className="text-muted-foreground">{invoice.buyer.addressLine1}</p>
          ) : null}
          {invoice.buyer.addressLine2 ? (
            <p className="text-muted-foreground">{invoice.buyer.addressLine2}</p>
          ) : null}
          {invoice.buyer.landmark ? (
            <p className="text-muted-foreground">
              Landmark: {invoice.buyer.landmark}
            </p>
          ) : null}
          {buyerCityLine ? (
            <p className="text-muted-foreground">{buyerCityLine}</p>
          ) : null}
          {invoice.buyer.country ? (
            <p className="font-medium text-foreground/90">
              {invoice.buyer.country}
            </p>
          ) : null}
          {invoice.buyer.email || invoice.buyer.phone ? (
            <p className="pt-0.5 text-muted-foreground">
              {[invoice.buyer.email, invoice.buyer.phone]
                .filter(Boolean)
                .join(" · ")}
            </p>
          ) : null}
        </div>
      </div>

      {/* Line Items Table */}
      <div className="overflow-hidden rounded-xl border border-border">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-muted/30 text-[0.68rem] font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="px-3 py-2.5">#</th>
                <th className="px-3 py-2.5">Item</th>
                <th className="px-3 py-2.5">HSN</th>
                <th className="px-3 py-2.5 text-right">Qty</th>
                <th className="px-3 py-2.5 text-right">Unit</th>
                <th className="px-3 py-2.5 text-right">Discount</th>
                <th className="px-3 py-2.5 text-right">Taxable</th>
                {isIntraState ? (
                  <>
                    <th className="px-3 py-2.5 text-right">CGST</th>
                    <th className="px-3 py-2.5 text-right">SGST</th>
                  </>
                ) : isInterState ? (
                  <th className="px-3 py-2.5 text-right">IGST</th>
                ) : (
                  <th className="px-3 py-2.5 text-right">
                    {invoice.taxLabel || "Tax"}
                  </th>
                )}
                <th className="px-3 py-2.5 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {invoice.items.map((item) => (
                <tr key={`${item.srNo}-${item.sku}`}>
                  <td className="px-3 py-2.5 align-top tabular-nums text-muted-foreground">
                    {item.srNo}
                  </td>
                  <td className="max-w-[210px] px-3 py-2.5 align-top">
                    <p className="font-medium text-foreground">
                      {item.productName}
                    </p>
                    <p className="mt-0.5 text-[0.68rem] text-muted-foreground">
                      {item.variantTitle ? `${item.variantTitle} · ` : ""}
                      <span className="font-mono">{item.sku}</span>
                    </p>
                  </td>
                  <td className="px-3 py-2.5 align-top font-mono text-muted-foreground">
                    {item.hsnCode || "—"}
                  </td>
                  <td className="px-3 py-2.5 align-top text-right tabular-nums">
                    {item.quantity}
                  </td>
                  <td className="px-3 py-2.5 align-top text-right tabular-nums whitespace-nowrap">
                    {formatCurrency(item.unitEffectivePrice, invoice.currency)}
                  </td>
                  <td className="px-3 py-2.5 align-top text-right tabular-nums whitespace-nowrap text-muted-foreground">
                    {Number(item.discountAmount) > 0
                      ? `−${formatCurrency(item.discountAmount, invoice.currency)}`
                      : "—"}
                  </td>
                  <td className="px-3 py-2.5 align-top text-right tabular-nums whitespace-nowrap">
                    {formatCurrency(item.taxableValue, invoice.currency)}
                  </td>
                  {isIntraState ? (
                    <>
                      <td className="px-3 py-2.5 align-top text-right tabular-nums whitespace-nowrap">
                        <div>
                          {formatCurrency(item.cgstAmount, invoice.currency)}
                        </div>
                        <div className="text-[0.65rem] text-muted-foreground">
                          {item.cgstRate}%
                        </div>
                      </td>
                      <td className="px-3 py-2.5 align-top text-right tabular-nums whitespace-nowrap">
                        <div>
                          {formatCurrency(item.sgstAmount, invoice.currency)}
                        </div>
                        <div className="text-[0.65rem] text-muted-foreground">
                          {item.sgstRate}%
                        </div>
                      </td>
                    </>
                  ) : isInterState ? (
                    <td className="px-3 py-2.5 align-top text-right tabular-nums whitespace-nowrap">
                      <div>
                        {formatCurrency(item.igstAmount, invoice.currency)}
                      </div>
                      <div className="text-[0.65rem] text-muted-foreground">
                        {item.igstRate}%
                      </div>
                    </td>
                  ) : isCountryTaxInclusive ? (
                    <td className="px-3 py-2.5 align-top text-right tabular-nums whitespace-nowrap">
                      <div>
                        {formatCurrency(item.taxAmount, invoice.currency)}
                      </div>
                      <div className="text-[0.65rem] text-muted-foreground">
                        {item.taxLabel ? `${item.taxLabel} ` : ""}
                        {item.taxRate}%
                      </div>
                    </td>
                  ) : (
                    <td className="px-3 py-2.5 align-top text-right tabular-nums whitespace-nowrap text-muted-foreground">
                      0%
                    </td>
                  )}
                  <td className="px-3 py-2.5 align-top text-right tabular-nums font-semibold whitespace-nowrap text-foreground">
                    {formatCurrency(item.netLineTotal, invoice.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* HSN Tax Summary (India GST) */}
      {invoice.hsnSummary.length > 0 ? (
        <div className="space-y-2">
          <p className="text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">
            HSN / Tax summary
          </p>
          <div className="overflow-hidden rounded-xl border border-border">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-border bg-muted/30 text-[0.68rem] font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="px-3 py-2">HSN</th>
                    <th className="px-3 py-2 text-right">GST Rate</th>
                    <th className="px-3 py-2 text-right">Taxable Value</th>
                    {isIntraState ? (
                      <>
                        <th className="px-3 py-2 text-right">CGST</th>
                        <th className="px-3 py-2 text-right">SGST</th>
                      </>
                    ) : (
                      <th className="px-3 py-2 text-right">IGST</th>
                    )}
                    <th className="px-3 py-2 text-right">Total Tax</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {invoice.hsnSummary.map((row) => (
                    <tr key={`${row.hsnCode}-${row.taxRate}`}>
                      <td className="px-3 py-2 font-mono text-foreground">
                        {row.hsnCode}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">
                        {row.taxRate}%
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {formatCurrency(row.taxableValue, invoice.currency)}
                      </td>
                      {isIntraState ? (
                        <>
                          <td className="px-3 py-2 text-right tabular-nums">
                            {formatCurrency(row.cgstAmount, invoice.currency)}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            {formatCurrency(row.sgstAmount, invoice.currency)}
                          </td>
                        </>
                      ) : (
                        <td className="px-3 py-2 text-right tabular-nums">
                          {formatCurrency(row.igstAmount, invoice.currency)}
                        </td>
                      )}
                      <td className="px-3 py-2 text-right tabular-nums font-medium text-foreground">
                        {formatCurrency(row.totalTaxAmount, invoice.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}

      {/* Payment & Totals */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 rounded-xl border border-border bg-card p-4">
          <p className="text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">
            Payment &amp; declarations
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <PaymentMethodBadge method={invoice.payment.method} />
            <PaymentStatusBadge status={invoice.payment.status} />
          </div>
          {invoice.payment.razorpayPaymentId ? (
            <p className="font-mono text-[0.7rem] text-muted-foreground">
              Payment ID: {invoice.payment.razorpayPaymentId}
            </p>
          ) : null}
          {invoice.payment.paidAt ? (
            <p className="tabular-nums text-muted-foreground">
              Paid on {formatDateTime(invoice.payment.paidAt)}
            </p>
          ) : null}
          <div className="border-t border-border pt-2">
            <p className="text-[0.68rem] font-medium text-muted-foreground">
              Amount in words
            </p>
            <p className="mt-0.5 font-medium text-foreground">
              {invoice.totals.amountInWords}
            </p>
          </div>
          {invoice.notes.length > 0 ? (
            <ul className="space-y-1 border-t border-border pt-2 text-[0.7rem] text-muted-foreground">
              {invoice.notes.map((note, idx) => (
                <li key={idx}>• {note}</li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="space-y-2 rounded-xl border border-border bg-card p-4">
          <p className="text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">
            Invoice totals
          </p>
          <div className="flex items-center justify-between text-muted-foreground">
            <span>Subtotal</span>
            <span className="tabular-nums text-foreground">
              {formatCurrency(invoice.totals.subtotalAmount, invoice.currency)}
            </span>
          </div>
          {Number(invoice.totals.discountAmount) > 0 ? (
            <div className="flex items-center justify-between text-success">
              <span>
                Discount
                {invoice.totals.couponCode
                  ? ` (${invoice.totals.couponCode})`
                  : ""}
              </span>
              <span className="tabular-nums font-medium">
                −{formatCurrency(invoice.totals.discountAmount, invoice.currency)}
              </span>
            </div>
          ) : null}
          <div className="flex items-center justify-between text-muted-foreground">
            <span>Taxable value</span>
            <span className="tabular-nums text-foreground">
              {formatCurrency(invoice.totals.taxableAmount, invoice.currency)}
            </span>
          </div>
          {isIntraState ? (
            <>
              <div className="flex items-center justify-between text-muted-foreground">
                <span>CGST</span>
                <span className="tabular-nums text-foreground">
                  {formatCurrency(invoice.totals.cgstAmount, invoice.currency)}
                </span>
              </div>
              <div className="flex items-center justify-between text-muted-foreground">
                <span>SGST</span>
                <span className="tabular-nums text-foreground">
                  {formatCurrency(invoice.totals.sgstAmount, invoice.currency)}
                </span>
              </div>
            </>
          ) : isInterState ? (
            <div className="flex items-center justify-between text-muted-foreground">
              <span>IGST</span>
              <span className="tabular-nums text-foreground">
                {formatCurrency(invoice.totals.igstAmount, invoice.currency)}
              </span>
            </div>
          ) : isCountryTaxInclusive && Number(invoice.totals.taxAmount) > 0 ? (
            <div className="flex items-center justify-between text-muted-foreground">
              <span>{invoice.taxLabel || "Tax"}</span>
              <span className="tabular-nums text-foreground">
                {formatCurrency(invoice.totals.taxAmount, invoice.currency)}
              </span>
            </div>
          ) : null}
          <div className="flex items-center justify-between text-muted-foreground">
            <span>Shipping</span>
            <span className="tabular-nums text-foreground">
              {Number(invoice.totals.shippingAmount) === 0
                ? "Free"
                : formatCurrency(
                    invoice.totals.shippingAmount,
                    invoice.currency
                  )}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-border pt-2.5 text-sm font-semibold text-foreground">
            <span>Grand total</span>
            <span className="tabular-nums">
              {formatCurrency(
                invoice.totals.grandTotalAmount,
                invoice.currency
              )}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function InvoicePreviewModal({
  open,
  onOpenChange,
  orderId,
  orderNumber,
}: InvoicePreviewModalProps) {
  const invoiceQuery = useOrderInvoiceQuery(orderId, open);
  const pdfMutation = useOrderInvoicePdfMutation();

  const invoice = invoiceQuery.data;
  const fallbackName = invoice?.invoiceNumber || orderNumber;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent variant="modal" className="max-w-4xl">
        <DialogHeader className="shrink-0">
          <div className="min-w-0 space-y-1">
            <DialogTitle className="flex items-center gap-2">
              <FileText className="size-4 text-brand" aria-hidden="true" />
              Invoice preview
            </DialogTitle>
            <DialogDescription>
              Authoritative server-generated invoice for order{" "}
              <span className="font-mono font-medium">{orderNumber}</span>.
            </DialogDescription>
          </div>
          <DialogClose
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Close modal"
              />
            }
          >
            <X className="size-4" />
          </DialogClose>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
          {invoiceQuery.isLoading ? (
            <InvoiceSkeleton />
          ) : invoiceQuery.isError || !invoice ? (
            <ErrorState
              title="Unable to load invoice"
              message={
                invoiceQuery.error instanceof ApiError
                  ? invoiceQuery.error.message
                  : "Something went wrong while loading this invoice."
              }
              onRetry={() => invoiceQuery.refetch()}
            />
          ) : (
            <InvoiceDocumentBody invoice={invoice} />
          )}
        </div>

        <DialogFooter className="shrink-0 flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
          {invoice ? (
            <>
              <Button
                type="button"
                variant="outline"
                disabled={pdfMutation.isPending}
                onClick={() =>
                  pdfMutation.mutate({
                    orderId,
                    disposition: "inline",
                    fallbackFilename: fallbackName,
                  })
                }
              >
                <ExternalLink className="size-3.5" aria-hidden="true" />
                Open PDF
              </Button>
              <Button
                type="button"
                disabled={pdfMutation.isPending}
                onClick={() =>
                  pdfMutation.mutate({
                    orderId,
                    disposition: "attachment",
                    fallbackFilename: fallbackName,
                  })
                }
              >
                {pdfMutation.isPending ? (
                  <>
                    <Loader2
                      className="size-3.5 animate-spin"
                      aria-hidden="true"
                    />
                    Preparing PDF...
                  </>
                ) : (
                  <>
                    <Download className="size-3.5" aria-hidden="true" />
                    Download PDF
                  </>
                )}
              </Button>
            </>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
