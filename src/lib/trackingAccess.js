// Proofs for viewing an order, kept for this tab only: the short-lived one from a
// lookup (delivery status) and the secret from an order email link (everything).
// The email or mobile number typed in is never stored.
const PREFIX = "sgs_track_";

const storage = () => (typeof window === "undefined" ? null : window.sessionStorage);

export function saveTrackingAccess(orderId, token) {
  try {
    storage()?.setItem(`${PREFIX}${orderId}`, token);
  } catch {}
}

export function readTrackingAccess(orderId) {
  try {
    return storage()?.getItem(`${PREFIX}${orderId}`) || null;
  } catch {
    return null;
  }
}

export function saveLinkKey(orderId, key) {
  saveTrackingAccess(`link_${orderId}`, key);
}

export function readLinkKey(orderId) {
  return readTrackingAccess(`link_${orderId}`);
}

// Without an order id, forgets every looked-up order (used on sign out).
export function clearTrackingAccess(orderId) {
  try {
    const store = storage();
    if (!store) return;
    const keys = orderId
      ? [`${PREFIX}${orderId}`, `${PREFIX}link_${orderId}`]
      : Object.keys(store).filter((key) => key.startsWith(PREFIX));
    keys.forEach((key) => store.removeItem(key));
  } catch {}
}
