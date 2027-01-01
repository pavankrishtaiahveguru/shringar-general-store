const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL?.trim() ||
  (process.env.NODE_ENV === "production"
    ? "https://sgs-backend-ebon.vercel.app/api"
    : "http://localhost:5050/api")
).replace(/\/+$/, "");
export const API_ORIGIN = (() => {
  try {
    return new URL(API_BASE_URL).origin;
  } catch {
    return null;
  }
})();
const MEDIA_FIELDS = new Set([
  "image",
  "image_url",
  "image_urls",
  "product_image",
  "desktop_image",
  "mobile_image",
  "thumbnail",
  "video_url",
]);

if (!API_BASE_URL) {
  throw new Error("NEXT_PUBLIC_API_URL is not configured in the frontend environment.");
}

export class ApiError extends Error {
  constructor(message, status = 0, errors = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

function mapMediaFields(value, mapValue) {
  if (Array.isArray(value)) {
    return value.map((item) => mapMediaFields(item, mapValue));
  }
  if (!value || typeof value !== "object") return value;

  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      mapMediaValue(key, item, mapValue),
    ]),
  );
}

function mapMediaValue(key, item, mapValue) {
  if (!MEDIA_FIELDS.has(key)) return mapMediaFields(item, mapValue);
  if (typeof item === "string") return mapValue(item);
  // Lists of paths, such as a variant's image gallery.
  if (Array.isArray(item)) {
    return item.map((entry) =>
      typeof entry === "string" ? mapValue(entry) : mapMediaFields(entry, mapValue),
    );
  }
  return mapMediaFields(item, mapValue);
}

function resolveUploadedImageUrl(value) {
  if (!API_ORIGIN || !value.startsWith("/uploads/")) return value;
  return new URL(value, API_ORIGIN).toString();
}

export function storeUploadedImagePath(value) {
  if (!API_ORIGIN || !/^https?:\/\//i.test(value)) return value;
  try {
    const imageUrl = new URL(value);
    return imageUrl.origin === API_ORIGIN && imageUrl.pathname.startsWith("/uploads/")
      ? imageUrl.pathname
      : value;
  } catch {
    return value;
  }
}

function normalizeFormData(formData) {
  const normalizedFormData = new FormData();
  for (const [key, value] of formData.entries()) {
    normalizedFormData.append(
      key,
      MEDIA_FIELDS.has(key) && typeof value === "string"
        ? storeUploadedImagePath(value)
        : value,
    );
  }
  return normalizedFormData;
}

function normalizeApiPath(path) {
  let normalizedPath = path.replace(/^\/+/, "");
  if (/\/api$/i.test(API_BASE_URL) && normalizedPath.toLowerCase().startsWith("api/")) {
    while (normalizedPath.toLowerCase().startsWith("api/")) {
      normalizedPath = normalizedPath.slice(4);
    }
  }
  return normalizedPath;
}

function buildApiUrl(path) {
  return `${API_BASE_URL}/${normalizeApiPath(path)}`;
}

export async function apiRequest(path, options = {}) {
  const { body, headers, ...requestOptions } = options;
  const normalizedPath = normalizeApiPath(path);
  const isFormData =
    body !== undefined &&
    typeof FormData !== "undefined" &&
    body instanceof FormData;
  const requestBody =
    body === undefined || typeof body === "string"
      ? body
      : isFormData
        ? normalizeFormData(body)
        : mapMediaFields(body, storeUploadedImagePath);
  let response;

  try {
    response = await fetch(
      buildApiUrl(path),
      {
        ...requestOptions,
        credentials: "include",
        headers: {
          ...(body === undefined || isFormData
            ? {}
            : { "Content-Type": "application/json" }),
          ...headers,
        },
        ...(body === undefined
          ? {}
          : {
              body:
                isFormData || typeof requestBody === "string"
                  ? requestBody
                  : JSON.stringify(requestBody),
            }),
      },
    );
  } catch {
    throw new ApiError("The API could not be reached.");
  }

  let result;
  try {
    result = await response.json();
  } catch {
    result = null;
  }
  if (result) {
    result = mapMediaFields(result, resolveUploadedImageUrl);
  }

  if (!response.ok || result?.success === false) {
    throw new ApiError(
      result?.message || "The request could not be completed.",
      response.status,
      result?.errors || [],
    );
  }

  const method = (requestOptions.method || "GET").toUpperCase();
  if (
    typeof window !== "undefined" &&
    method !== "GET" &&
    method !== "HEAD" &&
    /^admin\/categories(?:\/|$)/i.test(normalizedPath.split("?")[0])
  ) {
    window.dispatchEvent(new Event("sgs:categories-updated"));
  }
  if (typeof window !== "undefined" && method !== "GET" && method !== "HEAD") {
    const resourcePath = normalizedPath.split("?")[0];
    if (/^admin\/products(?:\/|$)/i.test(resourcePath)) {
      window.dispatchEvent(new Event("sgs-products-updated"));
    } else if (/^admin\/inventory(?:\/|$)/i.test(resourcePath)) {
      window.dispatchEvent(new Event("sgs-inventory-updated"));
    }
    if (
      /^admin\/orders(?:\/|$)/i.test(resourcePath) ||
      /^customer\/orders(?:\/|$)/i.test(resourcePath) ||
      /^guest\/orders(?:\/|$)/i.test(resourcePath) ||
      /^(?:guest\/)?payments\/razorpay\/verify$/i.test(resourcePath)
    ) {
      window.dispatchEvent(new Event("sgs-orders-updated"));
      window.dispatchEvent(new Event("sgs-inventory-updated"));
    }
  }

  return result;
}

export async function downloadDtdcCustomerLabel({ orderId, orderNumber }) {
  return downloadDtdcPdf({
    path: `customer/orders/${encodeURIComponent(orderId)}/dtdc/label`,
    orderNumber,
  });
}

export async function downloadDtdcLabel({ orderId, orderNumber }) {
  return downloadDtdcPdf({
    path: `admin/orders/${encodeURIComponent(orderId)}/dtdc/label/download`,
    orderNumber,
  });
}

export async function downloadDelhiveryLabel({ orderId, orderNumber }) {
  return downloadDtdcPdf({
    path: `admin/orders/${encodeURIComponent(orderId)}/shipping/label/download`,
    orderNumber,
    carrierName: "Delhivery",
  });
}

async function downloadDtdcPdf({ path, orderNumber, carrierName = "DTDC" }) {
  if (!path) throw new ApiError(`The ${carrierName} label path is unavailable.`);
  let response;
  try {
    response = await fetch(
      buildApiUrl(path),
      {
        method: "GET",
        credentials: "include",
        headers: { Accept: "application/pdf" },
      },
    );
  } catch {
    throw new ApiError("The API could not be reached.");
  }
  if (!response.ok) {
    let result = null;
    try {
      result = await response.json();
    } catch {
      result = null;
    }
    throw new ApiError(
      result?.message || `The ${carrierName} label could not be downloaded.`,
      response.status,
      result?.errors || [],
    );
  }
  const contentType = response.headers.get("content-type")?.split(";")[0].trim();
  if (contentType !== "application/pdf") {
    throw new ApiError(`The server returned an invalid ${carrierName} label.`, response.status);
  }
  const blob = await response.blob();
  if (!blob.size) throw new ApiError(`The ${carrierName} label is empty.`, response.status);
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = `${carrierName}-${orderNumber || "shipment"}-label.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
  return true;
}

export async function downloadOrderInvoice({
  orderId,
  orderNumber,
  accountType,
  guestToken,
}) {
  if (!orderId) throw new ApiError("The order ID is unavailable.");
  const encodedOrderId = encodeURIComponent(orderId);
  const invoicePaths = {
    admin: `admin/orders/${encodedOrderId}/invoice`,
    customer: `customer/orders/${encodedOrderId}/invoice`,
    guest: `guest/orders/${encodedOrderId}/invoice`,
  };
  const path = invoicePaths[accountType];
  if (!path) throw new ApiError("Invoice access is unavailable for this account.");
  if (accountType === "guest" && !guestToken) {
    throw new ApiError("Verified guest order access is required.", 401);
  }

  let response;
  try {
    response = await fetch(buildApiUrl(path), {
      method: "GET",
      credentials: "include",
      headers: {
        Accept: "application/pdf",
        ...(accountType === "guest"
          ? { "x-guest-order-token": guestToken }
          : {}),
      },
    });
  } catch {
    throw new ApiError("The API could not be reached.");
  }

  if (!response.ok) {
    let result = null;
    try {
      result = await response.json();
    } catch {
      result = null;
    }
    throw new ApiError(
      result?.message || "The invoice could not be downloaded.",
      response.status,
      result?.errors || [],
    );
  }

  const contentType = response.headers.get("content-type")?.split(";")[0].trim();
  if (contentType !== "application/pdf") {
    throw new ApiError("The server returned an invalid invoice file.", response.status);
  }
  const blob = await response.blob();
  if (!blob.size) throw new ApiError("The invoice file is empty.", response.status);

  const dispositionFilename = response.headers
    .get("content-disposition")
    ?.match(/filename="?([^";]+)"?/i)?.[1];
  const suggestedFilename =
    dispositionFilename || `INV-${orderNumber || "order"}.pdf`;
  const filename = suggestedFilename
    .replace(/[^a-z0-9._-]/gi, "-")
    .slice(0, 124);
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename.toLowerCase().endsWith(".pdf")
    ? filename
    : `${filename}.pdf`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  return filename;
}
