import { redirect } from "next/navigation";
import MaintenanceView from "@/components/maintenance/MaintenanceView";
import { safeReturnPath } from "@/lib/returnPath";
import { DEFAULT_COPY } from "@/lib/maintenance";
import { fetchMaintenance } from "@/lib/maintenanceApi";

// Rendered on every request from the backend's persisted settings: no static
// generation, no data cache, so enabling or disabling takes effect at once.
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Back soon | Shringar General Store",
  robots: { index: false, follow: false },
};

export default async function MaintenancePage({ searchParams }) {
  const maintenance = await fetchMaintenance();
  // Maintenance is off: send the visitor back to the page they asked for (a
  // validated same-site path) or the home page. Neither is ever sent back here
  // while maintenance is off, so this cannot loop.
  if (maintenance && !maintenance.enabled) {
    const { from } = await searchParams;
    redirect(safeReturnPath(Array.isArray(from) ? from[0] : from) || "/");
  }
  return (
    <MaintenanceView
      heading={maintenance?.heading || DEFAULT_COPY.heading}
      message={maintenance?.message || DEFAULT_COPY.message}
      reopeningMessage={maintenance?.reopening_message || ""}
    />
  );
}
