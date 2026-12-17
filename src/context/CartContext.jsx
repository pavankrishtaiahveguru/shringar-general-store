"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  useState,
} from "react";
import { createLocalStorageStore } from "@/utils/createLocalStorageStore";
import { apiRequest, ApiError } from "@/lib/apiClient";
import {
  createProductSnapshot,
  isValidProductSnapshot,
} from "@/utils/catalogProduct";
import {
  getAvailableStock,
  getStockStatus,
} from "@/utils/productAvailability";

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

function getAvailabilityKey(productId, variantId) {
  return JSON.stringify([productId, variantId || null]);
}

function getCartEntryAvailabilityKey(entry) {
  return getAvailabilityKey(entry.productId, entry.productSnapshot.variantId);
}

function getEntriesSignature(entries) {
  return JSON.stringify(
    entries.map((entry) => [
      entry.productId,
      entry.productSnapshot.variantId || null,
      entry.slug || entry.productSnapshot.slug,
      entry.quantity,
    ]),
  );
}

function getAvailabilityIssue(entry, availability) {
  if (!availability) return "Checking current availability.";
  if (availability.state === "verification_error") {
    return availability.message;
  }
  if (availability.state === "unavailable") {
    return availability.message;
  }
  if (availability.availableStock <= 0) {
    return "This product is out of stock. Remove it to continue.";
  }
  if (entry.quantity > availability.availableStock) {
    return `Only ${availability.availableStock} available. Reduce the quantity to continue.`;
  }
  return null;
}

function unavailableAvailability(message) {
  return {
    state: "unavailable",
    availableStock: 0,
    stockStatus: "out_of_stock",
    message,
  };
}

function getLiveProductAvailability(
  product,
  variantId,
  requiresVariant = false,
  missingVariantMessage,
) {
  if (!product || product.active === false) {
    return unavailableAvailability(
      "This product is no longer available. Return to the product page and try again.",
    );
  }

  let stockItem = product;
  if (variantId) {
    const variant = Array.isArray(product.variants)
      ? product.variants.find(
          (candidate) => String(candidate.id) === String(variantId),
        )
      : null;
    if (!variant || variant.active === false) {
      return unavailableAvailability(
        "This selected variant is no longer available. Return to the product page and try again.",
      );
    }
    stockItem = variant;
  } else if (
    (Array.isArray(product.variants) &&
      product.variants.some((variant) => variant.active !== false)) ||
    requiresVariant
  ) {
    return unavailableAvailability(
      missingVariantMessage ||
        "Select a product variant before continuing to checkout.",
    );
  }

  if (
    !Object.prototype.hasOwnProperty.call(stockItem, "available_stock") ||
    !Number.isFinite(Number(stockItem.available_stock))
  ) {
    throw new Error("The product response did not include current available stock.");
  }

  const availableStock = getAvailableStock({
    available_stock: stockItem.available_stock,
  });
  return {
    state: "available",
    availableStock,
    stockStatus: getStockStatus({
      available_stock: availableStock,
      low_stock_threshold:
        stockItem.low_stock_threshold ?? product.low_stock_threshold,
    }),
  };
}

export function CartProvider({ children }) {
  const entries = useSyncExternalStore(
    cartStore.subscribe,
    cartStore.getSnapshot,
    cartStore.getServerSnapshot,
  );
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);
  const [availabilityByKey, setAvailabilityByKey] = useState({});
  const [isCartRevalidating, setIsCartRevalidating] = useState(false);
  const refreshRequestId = useRef(0);
  const inFlightRefresh = useRef(null);
  const openCartDrawer = useCallback(() => setIsCartDrawerOpen(true), []);
  const closeCartDrawer = useCallback(() => setIsCartDrawerOpen(false), []);

  const refreshCartAvailability = useCallback(() => {
    const currentEntries = cartStore.getSnapshot();
    const signature = getEntriesSignature(currentEntries);
    if (inFlightRefresh.current?.signature === signature) {
      return inFlightRefresh.current.promise;
    }

    const requestId = ++refreshRequestId.current;
    if (currentEntries.length === 0) {
      setAvailabilityByKey({});
      setIsCartRevalidating(false);
      inFlightRefresh.current = null;
      return Promise.resolve({
        valid: true,
        issues: [],
        availabilityByKey: {},
        signature,
      });
    }

    setIsCartRevalidating(true);
    const promise = Promise.all(
      currentEntries.map(async (entry) => {
        const key = getCartEntryAvailabilityKey(entry);
        const slug = entry.slug || entry.productSnapshot.slug;

        try {
          const response = await apiRequest(
            `products/slug/${encodeURIComponent(slug)}`,
            { cache: "no-store" },
          );
          const product = response.data?.product;
          const availability = getLiveProductAvailability(
            product,
            entry.productSnapshot.variantId,
            Boolean(entry.variant),
            "The selected variant cannot be verified. Remove it and select it again.",
          );
          return [key, availability];
        } catch (error) {
          if (error instanceof ApiError && error.status === 404) {
            return [
              key,
              unavailableAvailability(
                "This product is no longer available. Remove it to continue.",
              ),
            ];
          }
          console.error(`Unable to verify current stock for ${slug}.`, error);
          return [
            key,
            {
              state: "verification_error",
              availableStock: null,
              stockStatus: null,
              message: "We couldn't verify current stock. Retry before checkout.",
            },
          ];
        }
      }),
    ).then((results) => {
      const nextAvailabilityByKey = Object.fromEntries(results);
      const issues = currentEntries
        .map((entry) => {
          const issue = getAvailabilityIssue(
            entry,
            nextAvailabilityByKey[getCartEntryAvailabilityKey(entry)],
          );
          return issue
            ? {
                productName: entry.productSnapshot.name,
                message: issue,
                key: getCartEntryAvailabilityKey(entry),
              }
            : null;
        })
        .filter(Boolean);

      if (requestId === refreshRequestId.current) {
        setAvailabilityByKey(nextAvailabilityByKey);
      }
      return {
        valid: issues.length === 0,
        issues,
        availabilityByKey: nextAvailabilityByKey,
        signature,
      };
    }).finally(() => {
      if (requestId === refreshRequestId.current) {
        setIsCartRevalidating(false);
        inFlightRefresh.current = null;
      }
    });

    inFlightRefresh.current = { signature, promise };
    return promise;
  }, []);

  const validateBuyNowSelection = useCallback(
    async (product, variantId, quantity) => {
      if (!product?.id || !product?.slug) {
        return { valid: false, message: "This product cannot be checked out." };
      }
      if (!Number.isInteger(quantity) || quantity < 1) {
        return { valid: false, message: "Enter a valid quantity." };
      }

      try {
        const response = await apiRequest(
          `products/slug/${encodeURIComponent(product.slug)}`,
          { cache: "no-store" },
        );
        const currentProduct = response.data?.product;
        if (currentProduct?.id !== product.id) {
          return {
            valid: false,
            message: "This product is no longer available. Refresh the page and try again.",
          };
        }
        const availability = getLiveProductAvailability(
          currentProduct,
          variantId,
          false,
          "Select a product variant before continuing to checkout.",
        );
        if (availability.state !== "available") {
          return { valid: false, message: availability.message };
        }
        if (quantity > availability.availableStock) {
          return {
            valid: false,
            message:
              availability.availableStock === 0
                ? "This product is out of stock."
                : `Only ${availability.availableStock} available. Reduce the quantity and try again.`,
          };
        }
        return { valid: true };
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) {
          return {
            valid: false,
            message: "This product is no longer available. Refresh the page and try again.",
          };
        }
        console.error("Unable to validate the Buy Now selection.", error);
        return {
          valid: false,
          message: error.message || "Unable to verify current stock. Please try again.",
        };
      }
    },
    [],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refreshCartAvailability();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [entries, refreshCartAvailability]);

  useEffect(() => {
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") {
        void refreshCartAvailability();
      }
    };
    window.addEventListener("focus", refreshWhenVisible);
    window.addEventListener("pageshow", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      window.removeEventListener("focus", refreshWhenVisible);
      window.removeEventListener("pageshow", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [refreshCartAvailability]);

  const addToCart = (product, quantity = 1, variant = null) => {
    const productSnapshot = createProductSnapshot(product, variant);
    if (!productSnapshot) {
      console.error("Cannot add an invalid product to the cart.");
      return false;
    }
    if (productSnapshot.stock <= 0) {
      console.error("Cannot add an out-of-stock product to the cart.");
      return false;
    }
    if (Array.isArray(product.variants) && product.variants.length && !variant) {
      console.error("Select a product variant before adding it to the cart.");
      return false;
    }
    const productId = productSnapshot.id;
    const safeQuantity =
      Number.isFinite(quantity) && quantity > 0 ? Math.floor(quantity) : 1;
    const alreadyInCart =
      cartStore
        .getSnapshot()
        .find(
          (entry) => entry.productId === productId && entry.variant === variant,
        )?.quantity ?? 0;
    if (alreadyInCart + safeQuantity > productSnapshot.stock) {
      return false;
    }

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
    return true;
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

  const increaseQuantity = async (
    productId,
    variant = null,
    variantId = null,
  ) => {
    const result = await refreshCartAvailability();
    const availability =
      result.availabilityByKey[getAvailabilityKey(productId, variantId)];
    if (!availability || availability.state !== "available") {
      return {
        increased: false,
        message:
          availability?.message ||
          "Current availability could not be verified. Retry before increasing quantity.",
      };
    }

    let increased = false;
    cartStore.setSnapshot((currentEntries) =>
      currentEntries.map((entry) => {
        if (
          entry.productId !== productId ||
          entry.variant !== variant ||
          (entry.productSnapshot.variantId || null) !== (variantId || null)
        ) {
          return entry;
        }
        if (entry.quantity + 1 > availability.availableStock) return entry;
        increased = true;
        return { ...entry, quantity: entry.quantity + 1 };
      }),
    );
    return increased
      ? { increased: true, message: "" }
      : {
          increased: false,
          message:
            availability.availableStock > 0
              ? `Only ${availability.availableStock} available.`
              : "This product is not currently available.",
        };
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
          const availability =
            availabilityByKey[getCartEntryAvailabilityKey(entry)] || null;
          return product
            ? {
                ...product,
                slug: entry.slug || product.slug,
                variant: entry.variant,
                quantity: entry.quantity,
                availability,
                stockIssue: getAvailabilityIssue(entry, availability),
              }
            : null;
        })
        .filter(Boolean),
    [availabilityByKey, entries],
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
  const canProceedToCheckout =
    !isCartRevalidating &&
    cartItems.length > 0 &&
    cartItems.every((item) => !item.stockIssue);

  const value = {
    cartItems,
    cartCount,
    subtotal,
    isCartRevalidating,
    canProceedToCheckout,
    refreshCartAvailability,
    validateBuyNowSelection,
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
