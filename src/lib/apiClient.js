const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "");
const API_ORIGIN = (() => {
  try {
    return new URL(API_BASE_URL).origin;
  } catch {
    return null;
  }
})();
const MEDIA_FIELDS = new Set([
  "image",
  "image_url",
  "desktop_image",
  "mobile_image",
  "thumbnail",
]);

if (!API_BASE_URL) {
  throw new Error("NEXT_PUBLIC_API_URL is not configured in the frontend environment.");
}

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = "ApiError";
    this.status = status;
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
      MEDIA_FIELDS.has(key) && typeof item === "string"
        ? mapValue(item)
        : mapMediaFields(item, mapValue),
    ]),
  );
}

function resolveUploadedImageUrl(value) {
  if (!API_ORIGIN || !value.startsWith("/uploads/")) return value;
  return new URL(value, API_ORIGIN).toString();
}

function storeUploadedImagePath(value) {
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

export async function apiRequest(path, options = {}) {
  const { body, headers, ...requestOptions } = options;
  let normalizedPath = path.replace(/^\/+/, "");
  if (/\/api$/i.test(API_BASE_URL) && normalizedPath.toLowerCase().startsWith("api/")) {
    while (normalizedPath.toLowerCase().startsWith("api/")) {
      normalizedPath = normalizedPath.slice(4);
    }
  }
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
      `${API_BASE_URL}/${normalizedPath}`,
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
