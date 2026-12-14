"use client";

import { useState } from "react";
import { toast } from "sonner";
import { FiDownload } from "react-icons/fi";
import { downloadOrderInvoice } from "@/lib/apiClient";

export default function DownloadInvoiceButton({
  orderId,
  orderNumber,
  paymentStatus,
  shippingStatus,
  accountType,
  guestToken,
  className = "",
}) {
  const [isDownloading, setIsDownloading] = useState(false);
  const eligible =
    ["PAID", "PARTIALLY_REFUNDED"].includes(paymentStatus) &&
    shippingStatus !== "CANCELLED";

  const download = async () => {
    if (isDownloading || !eligible) return;
    setIsDownloading(true);
    try {
      await downloadOrderInvoice({
        orderId,
        orderNumber,
        accountType,
        guestToken,
      });
      toast.success("Invoice downloaded.");
    } catch (error) {
      toast.error(error.message || "Unable to download the invoice.");
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={download}
      disabled={!eligible || isDownloading}
      title={
        eligible
          ? "Download invoice PDF"
          : "An invoice is available after successful payment and before cancellation."
      }
      className={`flex min-h-11 items-center justify-center gap-2 border border-[#C99524] px-4 text-xs font-bold text-[#21130D] transition-colors hover:bg-[#F5EBDD] disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      <FiDownload aria-hidden="true" />
      {isDownloading ? "PREPARING INVOICE..." : "DOWNLOAD INVOICE"}
    </button>
  );
}
