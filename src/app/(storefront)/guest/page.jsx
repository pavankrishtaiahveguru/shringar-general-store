import GuestShoppingForm from "@/components/auth/GuestShoppingForm";

export const metadata = {
  title: "Continue as Guest | Shringar General Store",
  description: "Shop Shringar General Store without an email or OTP.",
};

export default function GuestShoppingPage() {
  return <GuestShoppingForm />;
}
