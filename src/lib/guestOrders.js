import { apiRequest } from "@/lib/apiClient";

export async function fetchGuestOrders(orderAccessEntries) {
  return Promise.all(
    orderAccessEntries.map(async ([orderId, token]) => {
      try {
        const response = await apiRequest(
          `guest/orders/${encodeURIComponent(orderId)}`,
          { headers: { "x-guest-order-token": token } },
        );
        const order = response.data?.order;
        if (!order) throw new Error("Order details were not returned by the server.");
        return { order, token, error: null };
      } catch (error) {
        return { order: null, token, orderId, error };
      }
    }),
  );
}
