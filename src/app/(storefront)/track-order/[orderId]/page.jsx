import TrackOrderDetails from "@/components/tracking/TrackOrderDetails";

export const metadata = {
  title: "Order Tracking | Shringar General Store",
  robots: { index: false, follow: false },
};

export default async function TrackOrderByIdPage({ params }) {
  const { orderId } = await params;
  return <TrackOrderDetails key={orderId} orderId={orderId} />;
}
