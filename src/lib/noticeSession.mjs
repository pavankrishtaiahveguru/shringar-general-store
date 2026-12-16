// Session bookkeeping for the Important Notice popup.
// The key includes the notice id and version, so an admin edit (which bumps the
// version) can show again in a later session, but never twice in one session.

export const NOTICE_DELAY_MS = 5000;

export function noticeSessionKey(notice) {
  return `sgs:notice-seen:${notice.id}:${notice.version}`;
}

export function hasValidPoints(notice) {
  return (
    Boolean(notice) &&
    Array.isArray(notice.points) &&
    notice.points.some((point) => typeof point === "string" && point.trim())
  );
}

export function wasSeen(storage, notice) {
  try {
    return storage.getItem(noticeSessionKey(notice)) === "1";
  } catch {
    return false;
  }
}

export function markSeen(storage, notice) {
  try {
    storage.setItem(noticeSessionKey(notice), "1");
  } catch {
    // Storage can be unavailable (private mode); the popup then simply
    // follows the in-memory guard for this page load.
  }
}

export function shouldShowNotice(storage, notice) {
  return hasValidPoints(notice) && !wasSeen(storage, notice);
}
