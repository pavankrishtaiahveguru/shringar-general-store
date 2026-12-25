"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { FiBox, FiShoppingBag, FiUsers, FiDollarSign, FiAlertTriangle, FiStar, FiTag, FiPlus } from "react-icons/fi";
import AdminBreadcrumbs from "@/components/admin/layout/AdminBreadcrumbs";
import { apiRequest } from "@/lib/apiClient";
import { createRefresher, withTimeout } from "@/lib/refresh";

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await withTimeout((signal) =>
        apiRequest("admin/dashboard/summary?limit=5", { signal }),
      );
      setData(response.data);
    } catch (loadError) {
      setData(null);
      setError(loadError.message || "Unable to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, []);

  const refresherRef = useRef(null);
  useEffect(() => {
    const refresher = createRefresher(loadDashboard);
    refresherRef.current = refresher;
    const initialTimer = window.setTimeout(refresher.run, 0);
    const handleFocus = () => refresher.run();
    const handleVisibility = () => {
      if (document.visibilityState === "visible") refresher.run();
    };
    const handleOrdersUpdated = () => refresher.refresh();
    const handleProductsUpdated = () => refresher.refresh();
    const handleInventoryUpdated = () => refresher.refresh();
    window.addEventListener("focus", handleFocus);
    window.addEventListener("sgs-orders-updated", handleOrdersUpdated);
    window.addEventListener("sgs-products-updated", handleProductsUpdated);
    window.addEventListener("sgs-inventory-updated", handleInventoryUpdated);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.clearTimeout(initialTimer);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("sgs-orders-updated", handleOrdersUpdated);
      window.removeEventListener("sgs-products-updated", handleProductsUpdated);
      window.removeEventListener("sgs-inventory-updated", handleInventoryUpdated);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [loadDashboard]);

  const summary = data?.summary;
  const orders = data?.recentOrders || [];
  const lowStock = data?.lowStock || [];
  const reviews = data?.pendingReviews || [];
  const stats = [
    { label: "Total Orders", value: summary?.totalOrders, icon: FiShoppingBag },
    { label: "Revenue", value: summary?.revenue !== undefined ? `₹${Number(summary.revenue).toLocaleString("en-IN")}` : undefined, icon: FiDollarSign },
    { label: "Active Products", value: summary?.products, icon: FiBox },
    { label: "Low Stock Products", value: summary?.lowStock, icon: FiAlertTriangle },
    { label: "Pending Reviews", value: summary?.pendingReviews, icon: FiStar },
    { label: "Active Coupons", value: summary?.activeCoupons, icon: FiTag },
  ];
  const quickActions = [
    ["Add Product", "/admin/products"],
    ["Add Category", "/admin/categories"],
    ["Create Coupon", "/admin/coupons"],
    ["Add Banner", "/admin/banners"],
    ["Add Reel", "/admin/instagram-reels"],
  ];

  return (
    <div>
      <AdminBreadcrumbs title="Dashboard" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[9px] font-bold tracking-[0.22em] text-[#C99524]">ADMIN OVERVIEW</p>
          <h1 className="mt-1 font-heading text-3xl text-[#21130D] sm:text-4xl">Dashboard</h1>
          <p className="mt-2 text-sm text-[#6B5A4E]">
            Active product totals exclude inactive catalog records; available stock excludes units reserved for pending payments.
          </p>
        </div>
      </div>
      {error && (
        <div className="mt-6 border border-[#E6C7C2] bg-[#FBF0EE] p-5 text-sm text-[#9A5147]">
          <p>{error}</p>
          <button type="button" onClick={() => refresherRef.current?.run()} className="mt-3 border border-[#A65346] px-4 py-2 text-xs font-bold">
            TRY AGAIN
          </button>
        </div>
      )}
      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <motion.div key={stat.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.035 }} className="border border-[#E5D8C8] bg-[#FCF8F2] p-5">
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center bg-[#F5EBDD] text-[#C99524]"><Icon /></span>
                <p className="font-heading text-2xl text-[#21130D]">
                  {loading ? "Loading..." : stat.value ?? "0"}
                </p>
              </div>
              <p className="mt-4 text-[10px] font-bold tracking-[0.12em] text-[#6B5A4E]">{stat.label}</p>
            </motion.div>
          );
        })}
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1.45fr_0.55fr]">
        <section className="border border-[#E5D8C8] bg-[#FCF8F2]">
          <div className="border-b border-[#E5D8C8] px-5 py-4"><h2 className="font-heading text-xl">Recent Orders</h2></div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead><tr className="border-b border-[#E5D8C8] bg-[#F5EBDD]/40"><th className="px-5 py-3 text-[9px] text-[#6B5A4E]">ORDER</th><th className="px-5 py-3 text-[9px] text-[#6B5A4E]">CUSTOMER</th><th className="px-5 py-3 text-[9px] text-[#6B5A4E]">TOTAL</th><th className="px-5 py-3 text-[9px] text-[#6B5A4E]">STATUS</th></tr></thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan="4" className="px-5 py-8 text-center text-sm text-[#6B5A4E]">Loading recent orders...</td></tr>
                ) : orders.length === 0 ? (
                  <tr><td colSpan="4" className="px-5 py-8 text-center text-sm text-[#6B5A4E]">No orders yet.</td></tr>
                ) : orders.map((order) => (
                  <tr key={order.id} className="border-b border-[#E5D8C8]">
                    <td className="px-5 py-4 font-semibold">{order.order_number}</td>
                    <td className="px-5 py-4">{order.customer_name}</td>
                    <td className="px-5 py-4">₹{Number(order.total_amount).toLocaleString("en-IN")}</td>
                    <td className="px-5 py-4">{order.shipping_status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="border border-[#E5D8C8] bg-[#FCF8F2]">
          <div className="border-b border-[#E5D8C8] px-5 py-4"><h2 className="font-heading text-xl">Quick Actions</h2></div>
          <div className="p-3">{quickActions.map(([label, href]) => <Link key={href} href={href} className="flex min-h-11 items-center justify-between px-3 text-sm text-[#21130D] hover:bg-[#F5EBDD]"><span>{label}</span><FiPlus className="text-[#C99524]" /></Link>)}</div>
        </section>
      </div>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section className="border border-[#E5D8C8] bg-[#FCF8F2] p-5"><h2 className="font-heading text-xl">Low Stock Products</h2><div className="mt-4 space-y-3">{lowStock.length ? lowStock.map((product) => <div key={product.id} className="flex justify-between border-b border-[#E5D8C8] pb-3 text-sm"><span>{product.name}</span><span className="font-bold text-[#A65346]">{product.stock ?? 0}</span></div>) : <p className="text-sm text-[#6B5A4E]">{loading ? "Loading..." : "No low-stock products."}</p>}</div></section>
        <section className="border border-[#E5D8C8] bg-[#FCF8F2] p-5"><h2 className="font-heading text-xl">Pending Reviews</h2><div className="mt-4 space-y-3">{reviews.length ? reviews.map((review) => <div key={review.id} className="border-b border-[#E5D8C8] pb-3"><p className="text-sm font-semibold">{review.customer_name}</p><p className="mt-1 text-xs text-[#6B5A4E]">{review.product_name}</p></div>) : <p className="text-sm text-[#6B5A4E]">{loading ? "Loading..." : "No pending reviews."}</p>}</div></section>
      </div>
    </div>
  );
}
