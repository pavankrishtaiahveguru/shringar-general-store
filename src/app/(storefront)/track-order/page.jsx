import TrackOrderLookup from "@/components/tracking/TrackOrderLookup";
import TrackOrderShell from "@/components/tracking/TrackOrderShell";

export const metadata = {
  title: "Track Order | Shringar General Store",
  description: "Check the delivery status of your Shringar General Store order.",
};

export default function TrackOrderPage() {
  return (
    <TrackOrderShell title="Track your order" subtitle="Enter your order ID and the email or mobile number used when ordering." width="max-w-lg">
      <TrackOrderLookup showMyOrders />
    </TrackOrderShell>
  );
}
