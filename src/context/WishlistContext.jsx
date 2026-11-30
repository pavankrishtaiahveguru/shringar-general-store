"use client";

import {
  createContext,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import { getProductById } from "@/data/products";
import { createLocalStorageStore } from "@/utils/createLocalStorageStore";

const WishlistContext = createContext(null);

const wishlistStore = createLocalStorageStore(
  "shringar-wishlist",
  (value) => {
    if (!Array.isArray(value)) {
      console.error("Saved wishlist data is invalid.");
      return [];
    }

    return [...new Set(value)].filter(
      (productId) =>
        typeof productId === "string" && getProductById(productId),
    );
  },
);

export function WishlistProvider({ children }) {
  const productIds = useSyncExternalStore(
    wishlistStore.subscribe,
    wishlistStore.getSnapshot,
    wishlistStore.getServerSnapshot,
  );

  const addToWishlist = (product) => {
    wishlistStore.setSnapshot((currentIds) =>
      currentIds.includes(product.id) ? currentIds : [...currentIds, product.id],
    );
  };

  const removeFromWishlist = (productId) => {
    wishlistStore.setSnapshot((currentIds) =>
      currentIds.filter((currentId) => currentId !== productId),
    );
  };

  const toggleWishlist = (product) => {
    wishlistStore.setSnapshot((currentIds) =>
      currentIds.includes(product.id)
        ? currentIds.filter((productId) => productId !== product.id)
        : [...currentIds, product.id],
    );
  };

  const clearWishlist = () => wishlistStore.setSnapshot([]);
  const isInWishlist = (productId) => productIds.includes(productId);
  const wishlistItems = useMemo(
    () => productIds.map(getProductById).filter(Boolean),
    [productIds],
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
