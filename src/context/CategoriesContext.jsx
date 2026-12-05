"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { apiRequest } from "@/lib/apiClient";

const CategoriesContext = createContext(null);
const CATEGORIES_UPDATED_EVENT = "sgs:categories-updated";

export function CategoriesProvider({ children }) {
  const [categories, setCategories] = useState([]);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState(null);
  const requestRef = useRef(null);

  const refreshCategories = useCallback(() => {
    if (requestRef.current) return requestRef.current;

    setStatus("loading");
    const request = apiRequest("categories", { cache: "no-store" })
      .then((response) => {
        const nextCategories = response.data?.categories;
        if (!Array.isArray(nextCategories)) {
          throw new Error("The category API returned an invalid response.");
        }
        const seenImages = new Set();
        const categoriesWithoutReusedImages = nextCategories.map(
          (category) => {
            if (!category.image || !seenImages.has(category.image)) {
              if (category.image) seenImages.add(category.image);
              return category;
            }
            return { ...category, image: null };
          },
        );
        setCategories(categoriesWithoutReusedImages);
        setError(null);
        setStatus("ready");
      })
      .catch((requestError) => {
        setCategories([]);
        setError(requestError);
        setStatus("error");
      })
      .finally(() => {
        requestRef.current = null;
      });

    requestRef.current = request;
    return request;
  }, []);

  useEffect(() => {
    refreshCategories();
    const handleCategoryUpdate = () => refreshCategories();
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") refreshCategories();
    };

    window.addEventListener(CATEGORIES_UPDATED_EVENT, handleCategoryUpdate);
    window.addEventListener("focus", handleCategoryUpdate);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.removeEventListener(CATEGORIES_UPDATED_EVENT, handleCategoryUpdate);
      window.removeEventListener("focus", handleCategoryUpdate);
      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange,
      );
    };
  }, [refreshCategories]);

  const value = useMemo(
    () => ({ categories, status, error, refreshCategories }),
    [categories, status, error, refreshCategories],
  );

  return (
    <CategoriesContext.Provider value={value}>
      {children}
    </CategoriesContext.Provider>
  );
}

export function useCategories() {
  const context = useContext(CategoriesContext);
  if (!context) {
    throw new Error("useCategories must be used within a CategoriesProvider.");
  }
  return context;
}
