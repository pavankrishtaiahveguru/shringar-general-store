"use client";

import {
  createContext,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import { createLocalStorageStore } from "@/utils/createLocalStorageStore";
import {
  createProductSnapshot,
  isValidProductSnapshot,
} from "@/utils/catalogProduct";

const WishlistContext = createContext(null);

const wishlistStore = createLocalStorageStore(
  "shringar-wishlist",
  (value) => {
    if (!Array.isArray(value)) {
      console.error("Saved wishlist data is invalid.");
      return [];
    }

    const records = new Map();
    for (const entry of value) {
      if (
        entry &&
        typeof entry === "object" &&
        isValidProductSnapshot(entry.productSnapshot, entry.id)
      ) {
        records.set(entry.id, entry);
      }
    }
    return [...records.values()];
  },
);

export function WishlistProvider({ children }) {
  const entries = useSyncExternalStore(
    wishlistStore.subscribe,
    wishlistStore.getSnapshot,
    wishlistStore.getServerSnapshot,
  );

  const addToWishlist = (product) => {
    const productSnapshot = createProductSnapshot(product);
    if (!productSnapshot) {
      console.error("Cannot add an invalid product to the wishlist.");
      return;
    }
    wishlistStore.setSnapshot((currentEntries) =>
      currentEntries.some((entry) => entry.id === productSnapshot.id)
        ? currentEntries
        : [
            ...currentEntries,
            { id: productSnapshot.id, productSnapshot },
          ],
    );
  };

  const removeFromWishlist = (productId) => {
    wishlistStore.setSnapshot((currentEntries) =>
      currentEntries.filter((entry) => entry.id !== productId),
    );
  };

  const toggleWishlist = (product) => {
    const productSnapshot = createProductSnapshot(product);
    if (!productSnapshot) {
      console.error("Cannot add an invalid product to the wishlist.");
      return;
    }
    wishlistStore.setSnapshot((currentEntries) =>
      currentEntries.some((entry) => entry.id === productSnapshot.id)
        ? currentEntries.filter((entry) => entry.id !== productSnapshot.id)
        : [
            ...currentEntries,
            { id: productSnapshot.id, productSnapshot },
          ],
    );
  };

  const clearWishlist = () => wishlistStore.setSnapshot([]);
  const productIds = useMemo(() => entries.map((entry) => entry.id), [entries]);
  const isInWishlist = (productId) =>
    entries.some((entry) => entry.id === productId);
  const wishlistItems = useMemo(
    () => entries.map((entry) => entry.productSnapshot),
    [entries],
  );

  return (
    <WishlistContext.Provider
      value={{
        productIds,
        wishlistItems,
        addToWishlist,
        removeFromWishlist,
        toggleWishlist,
        isInWishlist,
        clearWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);

  if (!context) {
    throw new Error("useWishlist must be used inside WishlistProvider");
  }

  return context;
}
