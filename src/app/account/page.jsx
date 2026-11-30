import AccountPageContent from "@/components/account/AccountPageContent";
import {
  mockAddresses,
  mockOrders,
  mockProfile,
} from "@/data/accountData";

export default function AccountPage() {
  return (
    <AccountPageContent
      profile={mockProfile}
      orders={mockOrders}
      addresses={mockAddresses}
    />
  );
}
