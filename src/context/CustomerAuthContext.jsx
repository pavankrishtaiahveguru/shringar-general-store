"use client";

import { clearTrackingAccess } from "@/lib/trackingAccess";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { ApiError, apiRequest } from "@/lib/apiClient";

const CustomerAuthContext = createContext(null);

export function CustomerAuthProvider({ children }) {
  const initialCheckStarted = useRef(false);
  const [status, setStatus] = useState("loading");
  const [customer, setCustomer] = useState(null);
  const [error, setError] = useState("");

  const checkSession = useCallback(async () => {
    setError("");
    try {
      const response = await apiRequest("auth/me");
      const currentCustomer = response.data?.user;
      if (!currentCustomer) {
        setStatus("unauthenticated");
        setCustomer(null);
        return false;
      }

      setStatus("authenticated");
      setCustomer(currentCustomer);
      return true;
    } catch (sessionError) {
      if (
        sessionError instanceof ApiError &&
        (sessionError.status === 401 || sessionError.status === 403)
      ) {
        setStatus("unauthenticated");
        setCustomer(null);
        return false;
      }

      setStatus("error");
      setCustomer(null);
      setError(sessionError.message || "Unable to check your account session.");
      return false;
    }
  }, []);

  useEffect(() => {
    if (initialCheckStarted.current) return;
    initialCheckStarted.current = true;
    checkSession();
  }, [checkSession]);

  const logout = useCallback(async () => {
    await apiRequest("auth/logout", { method: "POST" });
    clearTrackingAccess();
    setStatus("unauthenticated");
    setCustomer(null);
    setError("");
  }, []);

  return (
    <CustomerAuthContext.Provider
      value={{ status, customer, error, checkSession, logout }}
    >
      {children}
    </CustomerAuthContext.Provider>
  );
}

export function useCustomerAuth() {
  const context = useContext(CustomerAuthContext);
  if (!context) {
    throw new Error("useCustomerAuth must be used inside CustomerAuthProvider");
  }
  return context;
}
