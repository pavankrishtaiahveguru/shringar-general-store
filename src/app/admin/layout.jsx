"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import AdminSidebar from "@/components/admin/layout/AdminSidebar";
import AdminHeader from "@/components/admin/layout/AdminHeader";
import { ApiError, apiRequest } from "@/lib/apiClient";

export default function AdminLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [admin, setAdmin] = useState(null);

  useEffect(() => {
    if (pathname === "/admin/login" || admin) return;

    let active = true;
    apiRequest("admin/auth/me")
      .then((response) => {
        if (active) {
          setAdmin(response.data.admin);
        }
      })
      .catch((error) => {
        if (!active) return;
        if (!(error instanceof ApiError) || error.status !== 401) {
          toast.error("Unable to verify your admin session. Please try again.");
        }
        router.replace("/admin/login");
      });

    return () => {
      active = false;
    };
  }, [admin, pathname, router]);

  const handleLogout = useCallback(() => {
    setAdmin(null);
  }, []);

  if (pathname === "/admin/login") {
    return <main className="admin-surface min-h-dvh bg-[#F5EBDD]">{children}</main>;
  }

  if (!admin) {
    return <main className="min-h-dvh bg-[#FCF8F2]" />;
  }

  return (
    <div className="min-h-dvh bg-[#F8F5F0] lg:flex">
      <AdminSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLoggedOut={handleLogout}
      />
      <div className="min-w-0 flex-1 lg:ml-0">
        <AdminHeader onMenu={() => setSidebarOpen(true)} adminName={admin.name} />
        <main className="admin-surface min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
