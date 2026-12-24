import { apiRequest } from "@/lib/apiClient";

// Server-side read for /maintenance. Never cached.
export async function fetchMaintenance() {
  try {
    const response = await apiRequest("maintenance", { cache: "no-store" });
    return response.data.maintenance;
  } catch {
    return null;
  }
}
