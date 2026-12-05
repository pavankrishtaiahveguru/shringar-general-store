"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";

const STORAGE_KEY = "shringar-guest-session";
const EMPTY_SESSION = { guest: null, checkoutToken: null, orderTokens: {} };
const SERVER_SNAPSHOT = { session: EMPTY_SESSION, ready: false, error: "" };
const GuestSessionContext = createContext(null);
const listeners = new Set();
let snapshot = SERVER_SNAPSHOT;
let initialized = false;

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
    publish({
      session: savedSession
        ? normalizeSession(JSON.parse(savedSession))
        : EMPTY_SESSION,
      ready: true,
      error: "",
    });
  } catch (storageError) {
    console.error("Unable to load the guest shopping session.", storageError);
    publish({
      ...SERVER_SNAPSHOT,
      ready: true,
      error: "Guest session storage is unavailable in this browser.",
    });
  }
}

function persistSession(nextSession) {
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
  }, []);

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
      ready: store.ready,
      error: store.error,
      enterGuest,
      exitGuest,
      getOrCreateCheckoutToken,
      rememberOrderToken,
      getOrderToken,
      clearCheckoutToken,
    }),
    [
      store,
      enterGuest,
      exitGuest,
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
