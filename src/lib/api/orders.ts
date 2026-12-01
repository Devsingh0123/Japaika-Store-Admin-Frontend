import axios from "axios";
import { apiClient } from "@/lib/api/client";
import { ApiError, normalizeApiError } from "@/lib/api/error";
import type { ApiErrorResponse, ApiSuccessResponse } from "@/types/api";
import type {
  CancelOrderInput,
  OrderDetail,
  OrderInvoice,
  OrderInvoiceData,
  OrderItemData,
  OrderListData,
  OrderListQuery,
  OrderSummaryData,
  OrderSummaryQuery,
  OrderSummaryStats,
  RefundOrderInput,
  RefundOrderResultData,
  SyncOrderPaymentData,
  UpdateOrderPaymentStatusInput,
  UpdateOrderStatusInput,
  UpdateOrderTrackingInput,
} from "@/types/order";

export async function getOrderSummary(
  query: OrderSummaryQuery = {}
): Promise<OrderSummaryStats> {
  const params: Record<string, string> = {};
  if (query.country) params.country = query.country;
  if (query.dateFrom) params.dateFrom = query.dateFrom;
  if (query.dateTo) params.dateTo = query.dateTo;

  const response = await apiClient.get<ApiSuccessResponse<OrderSummaryData>>(
    "/orders/summary",
    { params }
  );
  return response.data.data.summary;
}

export async function listOrders(
  query: OrderListQuery = {}
): Promise<OrderListData> {
  const params: Record<string, string | number> = {};

  if (query.page !== undefined) params.page = query.page;
  if (query.limit !== undefined) params.limit = query.limit;
  if (query.search && query.search.trim() !== "") {
    params.search = query.search.trim();
  }
  if (query.status) params.status = query.status;
  if (query.paymentStatus) params.paymentStatus = query.paymentStatus;
  if (query.paymentMethod) params.paymentMethod = query.paymentMethod;
  if (query.country) params.country = query.country;
  if (query.userId) params.userId = query.userId;
  if (query.hasInvoice !== undefined) {
    params.hasInvoice = String(query.hasInvoice);
  }
  if (query.dateFrom) params.dateFrom = query.dateFrom;
  if (query.dateTo) params.dateTo = query.dateTo;
  if (query.sortBy) params.sortBy = query.sortBy;
  if (query.sortOrder) params.sortOrder = query.sortOrder;

  const response = await apiClient.get<ApiSuccessResponse<OrderListData>>(
    "/orders",
    { params }
  );
  return response.data.data;
}

export async function getOrderById(idOrNumber: string): Promise<OrderDetail> {
  const response = await apiClient.get<ApiSuccessResponse<OrderItemData>>(
    `/orders/${encodeURIComponent(idOrNumber)}`
  );
  return response.data.data.order;
}

export async function updateOrderStatus(
  idOrNumber: string,
  input: UpdateOrderStatusInput
): Promise<OrderDetail> {
  const response = await apiClient.patch<ApiSuccessResponse<OrderItemData>>(
    `/orders/${encodeURIComponent(idOrNumber)}/status`,
    input
  );
  return response.data.data.order;
}

export async function updateOrderTracking(
  idOrNumber: string,
  input: UpdateOrderTrackingInput
): Promise<OrderDetail> {
  const response = await apiClient.patch<ApiSuccessResponse<OrderItemData>>(
    `/orders/${encodeURIComponent(idOrNumber)}/tracking`,
    input
  );
  return response.data.data.order;
}

export async function updateOrderPaymentStatus(
  idOrNumber: string,
  input: UpdateOrderPaymentStatusInput
): Promise<OrderDetail> {
  const response = await apiClient.patch<ApiSuccessResponse<OrderItemData>>(
    `/orders/${encodeURIComponent(idOrNumber)}/payment-status`,
    input
  );
  return response.data.data.order;
}

export async function syncOrderPayment(
  idOrNumber: string
): Promise<SyncOrderPaymentData> {
  const response = await apiClient.post<
    ApiSuccessResponse<SyncOrderPaymentData>
  >(`/orders/${encodeURIComponent(idOrNumber)}/sync-payment`);
  return response.data.data;
}

export async function cancelOrder(
  idOrNumber: string,
  input: CancelOrderInput
): Promise<OrderDetail> {
  const response = await apiClient.post<ApiSuccessResponse<OrderItemData>>(
    `/orders/${encodeURIComponent(idOrNumber)}/cancel`,
    input
  );
  return response.data.data.order;
}

export async function refundOrder(
  idOrNumber: string,
  input: RefundOrderInput
): Promise<RefundOrderResultData> {
  const response = await apiClient.post<
    ApiSuccessResponse<RefundOrderResultData>
  >(`/orders/${encodeURIComponent(idOrNumber)}/refund`, input);
  return response.data.data;
}

export async function getOrderInvoice(
  idOrNumber: string
): Promise<OrderInvoice> {
  const response = await apiClient.get<ApiSuccessResponse<OrderInvoiceData>>(
    `/orders/${encodeURIComponent(idOrNumber)}/invoice`
  );
  return response.data.data.invoice;
}

function extractFilenameFromDisposition(
  headerValue: string | undefined,
  fallbackBase: string
): string {
  if (typeof headerValue === "string") {
    const match = headerValue.match(
      /filename\*?=(?:UTF-8'')?"?([^";\r\n]+)"?/i
    );
    if (match?.[1]) {
      const cleaned = match[1].trim().replace(/[^A-Za-z0-9._-]+/g, "-");
      if (cleaned) {
        return cleaned.toLowerCase().endsWith(".pdf")
          ? cleaned
          : `${cleaned}.pdf`;
      }
    }
  }
  const safeFallback =
    fallbackBase.trim().replace(/[^A-Za-z0-9._-]+/g, "-") || "invoice";
  return safeFallback.toLowerCase().endsWith(".pdf")
    ? safeFallback
    : `${safeFallback}.pdf`;
}

async function decodeBlobApiError(error: unknown): Promise<ApiError> {
  if (error instanceof ApiError) {
    const cause = error.cause;
    if (
      axios.isAxiosError(cause) &&
      typeof Blob !== "undefined" &&
      cause.response?.data instanceof Blob
    ) {
      try {
        const text = await cause.response.data.text();
        const parsed = JSON.parse(text) as Partial<ApiErrorResponse>;
        if (
          parsed.success === false &&
          parsed.error &&
          typeof parsed.error.message === "string" &&
          typeof parsed.error.code === "string"
        ) {
          return new ApiError({
            message: parsed.error.message,
            code: parsed.error.code,
            status: cause.response.status,
            details: Array.isArray(parsed.error.details)
              ? parsed.error.details
              : [],
            cause,
          });
        }
      } catch {
        // Fall through to normalized error
      }
    }
    return error;
  }
  return normalizeApiError(error);
}

export async function fetchOrderInvoicePdf(
  idOrNumber: string,
  disposition: "attachment" | "inline" = "attachment",
  fallbackFilename?: string
): Promise<{ blob: Blob; filename: string }> {
  try {
    const response = await apiClient.get<Blob>(
      `/orders/${encodeURIComponent(idOrNumber)}/invoice/pdf`,
      {
        params: { disposition },
        responseType: "blob",
        headers: {
          Accept: "application/pdf",
        },
      }
    );

    const contentDisposition =
      typeof response.headers["content-disposition"] === "string"
        ? response.headers["content-disposition"]
        : undefined;

    const filename = extractFilenameFromDisposition(
      contentDisposition,
      fallbackFilename || idOrNumber
    );

    return {
      blob: response.data,
      filename,
    };
  } catch (error: unknown) {
    throw await decodeBlobApiError(error);
  }
}

export function downloadBlobFile(blob: Blob, filename: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

export function openBlobInNewTab(blob: Blob): void {
  const objectUrl = URL.createObjectURL(blob);
  const opened = window.open(objectUrl, "_blank", "noopener,noreferrer");
  if (!opened) {
    downloadBlobFile(blob, "invoice.pdf");
    URL.revokeObjectURL(objectUrl);
    return;
  }
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
}
