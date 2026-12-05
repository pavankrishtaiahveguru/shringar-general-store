"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  useState,
} from "react";
import { createLocalStorageStore } from "@/utils/createLocalStorageStore";
import {
  createProductSnapshot,
  isValidProductSnapshot,
} from "@/utils/catalogProduct";

const CartContext = createContext(null);

function isValidCartEntry(entry) {
  return (
    entry &&
    typeof entry.productId === "string" &&
    isValidProductSnapshot(entry.productSnapshot, entry.productId) &&
    (typeof entry.variant === "string" || entry.variant === null) &&
    Number.isInteger(entry.quantity) &&
    entry.quantity > 0
  );
}

const cartStore = createLocalStorageStore("shringar-cart", (value) => {
  if (!Array.isArray(value)) {
    console.error("Saved cart data is invalid.");
    return [];
  }

  return value.filter(isValidCartEntry);
});

export function CartProvider({ children }) {
  const entries = useSyncExternalStore(
    cartStore.subscribe,
    cartStore.getSnapshot,
    cartStore.getServerSnapshot,
  );
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);
  const openCartDrawer = useCallback(() => setIsCartDrawerOpen(true), []);
  const closeCartDrawer = useCallback(() => setIsCartDrawerOpen(false), []);

  const addToCart = (product, quantity = 1, variant = null) => {
    const productSnapshot = createProductSnapshot(product, variant);
    if (!productSnapshot) {
      console.error("Cannot add an invalid product to the cart.");
      return;
    }
    const productId = productSnapshot.id;
    const safeQuantity =
      Number.isFinite(quantity) && quantity > 0 ? Math.floor(quantity) : 1;

    cartStore.setSnapshot((currentEntries) => {
      const existingIndex = currentEntries.findIndex(
        (entry) => entry.productId === productId && entry.variant === variant,
      );

      if (existingIndex !== -1) {
        return currentEntries.map((entry, index) =>
          index === existingIndex
            ? {
                ...entry,
                productSnapshot,
                slug: productSnapshot.slug,
                quantity: entry.quantity + safeQuantity,
              }
            : entry,
        );
      }

      return [
        ...currentEntries,
        {
          productId,
          variant,
          slug: productSnapshot.slug,
          productSnapshot,
          quantity: safeQuantity,
        },
      ];
    });
  };

  const updateQuantity = (productId, variant, quantity) => {
    const safeQuantity = Math.floor(quantity);

    if (safeQuantity < 1) {
      removeFromCart(productId, variant);
      return;
    }

    cartStore.setSnapshot((currentEntries) =>
      currentEntries.map((entry) =>
        entry.productId === productId && entry.variant === variant
          ? { ...entry, quantity: safeQuantity }
          : entry,
      ),
    );
  };

  const increaseQuantity = (productId, variant = null) => {
    cartStore.setSnapshot((currentEntries) =>
      currentEntries.map((entry) =>
        entry.productId === productId && entry.variant === variant
          ? { ...entry, quantity: entry.quantity + 1 }
          : entry,
      ),
    );
  };

  const decreaseQuantity = (productId, variant = null) => {
    cartStore.setSnapshot((currentEntries) =>
      currentEntries
        .map((entry) =>
          entry.productId === productId && entry.variant === variant
            ? { ...entry, quantity: entry.quantity - 1 }
            : entry,
        )
        .filter((entry) => entry.quantity > 0),
    );
  };

  const removeFromCart = (productId, variant = null) => {
    cartStore.setSnapshot((currentEntries) =>
      currentEntries.filter(
        (entry) =>
          !(entry.productId === productId && entry.variant === variant),
      ),
    );
  };

  const clearCart = () => cartStore.setSnapshot([]);

  const cartItems = useMemo(
    () =>
      entries
        .map((entry) => {
          const product = entry.productSnapshot;
          return product
            ? {
                ...product,
                slug: entry.slug || product.slug,
                variant: entry.variant,
                quantity: entry.quantity,
              }
            : null;
        })
        .filter(Boolean),
    [entries],
  );

  const getCartItemCount = () =>
    entries.reduce((total, entry) => total + entry.quantity, 0);

  const getCartTotal = () =>
    cartItems.reduce((total, item) => total + item.price * item.quantity, 0);

  const isInCart = (productId, variant = null) =>
    entries.some(
      (entry) => entry.productId === productId && entry.variant === variant,
    );

  const cartCount = getCartItemCount();
  const subtotal = getCartTotal();

  const value = {
    cartItems,
    cartCount,
    subtotal,
    getCartItemCount,
    getCartTotal,
    isInCart,
    addToCart,
    updateQuantity,
    increaseQuantity,
    decreaseQuantity,
    removeFromCart,
    clearCart,
    isCartDrawerOpen,
    openCartDrawer,
    closeCartDrawer,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }

  return context;
}
