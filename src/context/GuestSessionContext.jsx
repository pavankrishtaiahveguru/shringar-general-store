"use client";

import { clearTrackingAccess } from "@/lib/trackingAccess";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";
import { apiRequest } from "@/lib/apiClient";

const STORAGE_KEY = "shringar-guest-session";
const BROADCAST_CHANNEL = "shringar-guest-session-sync";
const EMPTY_SESSION = { guest: null, checkoutToken: null, orderTokens: {} };
const SERVER_SNAPSHOT = { session: EMPTY_SESSION, ready: false, error: "" };
const GuestSessionContext = createContext(null);
const listeners = new Set();
let snapshot = SERVER_SNAPSHOT;
let initialized = false;
let channel = null;
let restoreTimeout = null;
let waitingForPeer = false;

function isAccessToken(value) {
  return typeof value === "string" && /^[a-f\d]{64}$/i.test(value);
}

function normalizeSession(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return EMPTY_SESSION;
  }

  const guest =
    value.guest &&
    typeof value.guest.name === "string" &&
    typeof value.guest.mobile === "string"
      ? { name: value.guest.name, mobile: value.guest.mobile }
      : null;
  const orderTokens =
    value.orderTokens &&
    typeof value.orderTokens === "object" &&
    !Array.isArray(value.orderTokens)
      ? Object.fromEntries(
          Object.entries(value.orderTokens).filter(
            ([orderId, token]) => typeof orderId === "string" && isAccessToken(token),
          ),
        )
      : {};

  return {
    guest,
    checkoutToken: isAccessToken(value.checkoutToken)
      ? value.checkoutToken
      : null,
    orderTokens,
  };
}

function createAccessToken() {
  if (!window.crypto?.getRandomValues) {
    throw new Error("Secure guest order tracking is unavailable in this browser.");
  }
  const bytes = new Uint8Array(32);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return snapshot;
}

function getServerSnapshot() {
  return SERVER_SNAPSHOT;
}

function publish(nextSnapshot) {
  snapshot = nextSnapshot;
  listeners.forEach((listener) => listener());
}

function initializeSession() {
  if (initialized) return;
  initialized = true;
  try {
    const savedSession = window.sessionStorage.getItem(STORAGE_KEY);
    const session = savedSession
      ? normalizeSession(JSON.parse(savedSession))
      : EMPTY_SESSION;
    publish({
      session,
      ready: Boolean(session.guest),
      error: "",
    });
  } catch (storageError) {
    console.error("Unable to load the guest shopping session.", storageError);
    publish({
      ...SERVER_SNAPSHOT,
      ready: true,
      error: "Guest session storage is unavailable in this browser.",
    });
    return;
  }

  if (typeof window.BroadcastChannel !== "function") {
    publish({ ...snapshot, ready: true });
    return;
  }

  try {
    channel = new window.BroadcastChannel(BROADCAST_CHANNEL);
    channel.addEventListener("message", (event) => {
      const message = event.data;
      if (!message || typeof message !== "object") return;

      if (message.type === "request-session") {
        if (snapshot.session.guest) {
          channel?.postMessage({
            type: "session",
            session: { ...snapshot.session, checkoutToken: null },
          });
        }
        return;
      }

      if (message.type === "clear-session") {
        try {
          window.sessionStorage.removeItem(STORAGE_KEY);
          publish({ session: EMPTY_SESSION, ready: true, error: "" });
        } catch (storageError) {
          console.error(
            "Unable to clear the synchronized guest session.",
            storageError,
          );
          publish({
            ...snapshot,
            ready: true,
            error: "Unable to clear your guest shopping session in this tab.",
          });
        }
        return;
      }

      if (message.type !== "session") return;
      if (waitingForPeer) {
        waitingForPeer = false;
        if (restoreTimeout !== null) {
          window.clearTimeout(restoreTimeout);
          restoreTimeout = null;
        }
      }
      const restoredSession = {
        ...normalizeSession(message.session),
        checkoutToken: null,
      };
      if (!restoredSession.guest) return;
      if (restoreTimeout !== null) {
        window.clearTimeout(restoreTimeout);
        restoreTimeout = null;
      }
      try {
        window.sessionStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(restoredSession),
        );
        publish({ session: restoredSession, ready: true, error: "" });
      } catch (storageError) {
        console.error(
          "Unable to restore the synchronized guest session.",
          storageError,
        );
        publish({
          ...snapshot,
          ready: true,
          error: "Unable to restore your guest shopping session in this tab.",
        });
      }
    });

    if (snapshot.session.guest) {
      publish({ ...snapshot, ready: true });
    } else {
      waitingForPeer = true;
      channel.postMessage({ type: "request-session" });
      restoreTimeout = window.setTimeout(() => {
        restoreTimeout = null;
        waitingForPeer = false;
        publish({ ...snapshot, ready: true });
      }, 250);
    }
  } catch (channelError) {
    console.error(
      "Unable to synchronize the guest session between tabs.",
      channelError,
    );
    publish({
      ...snapshot,
      ready: true,
      error: "Guest session synchronization is unavailable in this browser.",
    });
  }
}

function persistSession(nextSession, broadcast = true) {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
  } catch (storageError) {
    publish({
      ...snapshot,
      error: "Unable to save your guest shopping session in this browser.",
    });
    throw storageError;
  }
  publish({ session: nextSession, ready: true, error: "" });
  if (broadcast) {
    channel?.postMessage({
      type: "session",
      session: { ...nextSession, checkoutToken: null },
    });
  }
}

export function GuestSessionProvider({ children }) {
  const store = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  useEffect(() => {
    initializeSession();
  }, []);

  const commit = useCallback((nextSession) => {
    persistSession(nextSession);
  }, []);

  const enterGuest = useCallback(
    (guest) => {
      const current = snapshot.session;
      commit({
        ...current,
        guest,
        checkoutToken: null,
      });
    },
    [commit],
  );

  const exitGuest = useCallback(() => {
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch (storageError) {
      publish({
        ...snapshot,
        error: "Unable to clear your guest shopping session.",
      });
      throw storageError;
    }
    publish({ session: EMPTY_SESSION, ready: true, error: "" });
    channel?.postMessage({ type: "clear-session" });
  }, []);

  const logoutGuest = useCallback(async () => {
    const tokens = [
      ...new Set(
        [
          snapshot.session.checkoutToken,
          ...Object.values(snapshot.session.orderTokens),
        ].filter(isAccessToken),
      ),
    ];

    for (let offset = 0; offset < tokens.length; offset += 1000) {
      await apiRequest("guest/logout", {
        method: "POST",
        body: { tokens: tokens.slice(offset, offset + 1000) },
      });
    }

    clearTrackingAccess();
    exitGuest();
  }, [exitGuest]);

  const getOrCreateCheckoutToken = useCallback(() => {
    const current = snapshot.session;
    if (current.checkoutToken) return current.checkoutToken;
    const checkoutToken = createAccessToken();
    commit({ ...current, checkoutToken });
    return checkoutToken;
  }, [commit]);

  const rememberOrderToken = useCallback(
    (orderId, token) => {
      if (!isAccessToken(token)) {
        throw new Error("The guest order tracking token is invalid.");
      }
      const current = snapshot.session;
      commit({
        ...current,
        orderTokens: { ...current.orderTokens, [orderId]: token },
      });
    },
    [commit],
  );

  const clearCheckoutToken = useCallback(() => {
    const current = snapshot.session;
    if (current.checkoutToken) {
      commit({ ...current, checkoutToken: null });
    }
  }, [commit]);

  const getOrderToken = useCallback(
    (orderId) => store.session.orderTokens[orderId] || null,
    [store.session.orderTokens],
  );

  const value = useMemo(
    () => ({
      guest: store.session.guest,
      checkoutToken: store.session.checkoutToken,
      orderAccessEntries: Object.entries(store.session.orderTokens),
      ready: store.ready,
      error: store.error,
      enterGuest,
      exitGuest,
      logoutGuest,
      getOrCreateCheckoutToken,
      rememberOrderToken,
      getOrderToken,
      clearCheckoutToken,
    }),
    [
      store,
      enterGuest,
      exitGuest,
      logoutGuest,
      getOrCreateCheckoutToken,
      rememberOrderToken,
      getOrderToken,
      clearCheckoutToken,
    ],
  );

  return (
    <GuestSessionContext.Provider value={value}>
      {children}
    </GuestSessionContext.Provider>
  );
}

export function useGuestSession() {
  const context = useContext(GuestSessionContext);
  if (!context) {
    throw new Error("useGuestSession must be used inside GuestSessionProvider");
  }
  return context;
}
