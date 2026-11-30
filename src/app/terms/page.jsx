import LegalPage from "@/components/legal/LegalPage";

export const metadata = {
  title: "Terms & Conditions | Shringar General Store",
  description:
    "Review the general terms for using the Shringar General Store website and placing an order.",
};

const sections = [
  {
    id: "introduction",
    title: "Introduction",
    paragraphs: [
      "These terms describe general expectations for using the Shringar General Store website. By using the website, you agree to use it lawfully and to review any information presented during checkout before placing an order.",
      "These terms are general guidance. Any business-specific or jurisdiction-specific provisions should be reviewed and confirmed before publication.",
    ],
  },
  {
    id: "website-usage",
    title: "Website Usage",
    paragraphs: [
      "Use the website for lawful purposes and do not attempt to interfere with its operation, security or availability. Website features and content may be updated as the store's services change.",
    ],
  },
  {
    id: "customer-accounts",
    title: "Customer Accounts",
    paragraphs: [
      "If account features are available, provide information that is accurate to the best of your knowledge and take reasonable care of your sign-in details. Contact the store if you believe your account has been accessed without permission.",
      "Account features and authentication options depend on the services currently enabled.",
    ],
  },
  {
    id: "product-information",
    title: "Product Information",
    paragraphs: [
      "Product descriptions and images are provided to help you understand the items offered. Display settings, product variations and changes to listings may affect how information appears. Please review the product details shown at the time of purchase.",
    ],
  },
  {
    id: "pricing",
    title: "Pricing",
    paragraphs: [
      "Prices and any applicable charges should be reviewed in the product listing and checkout before an order is submitted. The currency, taxes, delivery charges and process for correcting a pricing error should be confirmed in the store's checkout information.",
    ],
  },
  {
    id: "product-availability",
    title: "Product Availability",
    paragraphs: [
      "Product availability can change. A listing or cart entry should not be treated as confirmation that an item is reserved unless the website or an order confirmation clearly says so.",
    ],
  },
  {
    id: "orders",
    title: "Orders",
    paragraphs: [
      "Review the products, quantities, delivery details and other information shown before submitting an order. Order status and confirmation are provided through the checkout or communication methods available for that purchase.",
      "Any specific order acceptance, amendment or rejection process should be confirmed in the store's operational terms.",
    ],
  },
  {
    id: "payments",
    title: "Payments",
    paragraphs: [
      "Payment methods, processing details and any applicable charges are presented through the checkout options available for an order. Where a third-party provider processes a payment, its terms may also apply.",
    ],
  },
  {
    id: "coupons-discounts",
    title: "Coupons & Discounts",
    paragraphs: [
      "Any eligibility, validity period, product restrictions or other conditions for a coupon or discount should be shown with that offer. Please review the displayed terms before applying a code; no additional coupon rules are implied by this section.",
    ],
  },
  {
    id: "shipping-delivery",
    title: "Shipping & Delivery",
    paragraphs: [
      "This section is general and does not establish a delivery area, timeline, fee or delivery guarantee. Any specific delivery information should be presented in the applicable delivery policy or during checkout. If details are not available, contact the store before placing an order.",
    ],
  },
  {
    id: "returns-exchanges",
    title: "Returns & Exchanges",
    paragraphs: [
      "This section does not establish return eligibility, time limits, product exclusions, exchange options or refund timing. Review the applicable returns information presented by the store or contact the team before purchasing if you need clarification.",
    ],
  },
  {
    id: "cancellation",
    title: "Cancellation",
    paragraphs: [
      "Whether an order can be cancelled may depend on its status and the store's applicable order terms. Contact the store promptly if you need help with an order. Any specific cancellation process should be confirmed and published separately.",
    ],
  },
  {
    id: "intellectual-property",
    title: "Intellectual Property",
    paragraphs: [
      "Website text, images, branding and other materials may be protected by intellectual-property rights. Do not copy, republish or use those materials beyond what is permitted by law or by the rights holder.",
    ],
  },
  {
    id: "user-responsibilities",
    title: "User Responsibilities",
    paragraphs: [
      "You are responsible for information you submit and for using the website in a way that respects applicable laws and the rights of others. Do not upload or transmit harmful, unlawful or misleading material.",
    ],
  },
  {
    id: "limitation-of-liability",
    title: "Limitation of Liability",
    paragraphs: [
      "Nothing in these terms is intended to exclude a right or responsibility that cannot be excluded under applicable law. Any additional limitations must be reviewed for the relevant jurisdiction and will apply only to the extent permitted by law.",
    ],
  },
  {
    id: "changes-to-these-terms",
    title: "Changes to These Terms",
    paragraphs: [
      "These terms may be updated as the website or store services change. The current version will be available on this page. Review it periodically, especially before placing an order.",
    ],
  },
  {
    id: "contact-us",
    title: "Contact Us",
    paragraphs: [
      "For questions about these Terms & Conditions, please contact Shringar General Store through the Contact Us page.",
    ],
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms & Conditions"
      description="Please read these terms carefully before using our website or placing an order."
      sections={sections}
    />
  );
}
