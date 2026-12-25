import LegalPage from "@/components/legal/LegalPage";

export const metadata = {
  title: "Privacy Policy | Shringar General Store",
  description:
    "Learn how information may be handled when you browse or shop with Shringar General Store.",
};

const sections = [
  {
    id: "introduction",
    title: "Introduction",
    paragraphs: [
      "This page describes, in general terms, how information may be handled when you visit the Shringar General Store website, contact the store or place an order. The practices that apply depend on the features and services currently in use.",
      "Please confirm and update these details to reflect the store's actual information practices before relying on this page as a final policy.",
    ],
  },
  {
    id: "information-we-collect",
    title: "Information We Collect",
    paragraphs: [
      "Depending on how you use the website, information you choose to provide may include contact details, account or delivery details, order-related information and the contents of messages you send to us.",
      "Website and hosting services may also process technical information needed to deliver and protect the site. The specific information collected should be confirmed against the services enabled for this website.",
    ],
  },
  {
    id: "how-we-use-your-information",
    title: "How We Use Your Information",
    paragraphs: [
      "Information may be used to respond to enquiries, support account or order-related requests, provide services you request and maintain the website. Any additional uses, such as analytics or promotional communications, should be described here only if those practices are in place.",
    ],
  },
  {
    id: "account-authentication",
    title: "Account & Authentication",
    paragraphs: [
      "If account features are enabled, information may be used to support account access and management. The authentication methods and account services available can change; please confirm the current arrangements before publishing a final policy.",
      "Do not send passwords or other sensitive account credentials through general contact forms or email.",
    ],
  },
  {
    id: "orders-payments",
    title: "Orders & Payments",
    paragraphs: [
      "Information related to an order may be used to review, process or respond to that order and related customer enquiries. The details requested and the order services involved depend on the checkout options available when you place an order.",
    ],
  },
  {
    id: "payment-information",
    title: "Payment Information",
    paragraphs: [
      "Payment options, if available, are presented during checkout. Where payment processing is provided by another service, that provider's terms and privacy information may also apply.",
      "The payment providers and the payment information handled for a transaction should be confirmed and identified here when those arrangements are finalized.",
    ],
  },
  {
    id: "delivery-information",
    title: "Delivery Information",
    paragraphs: [
      "If an order requires delivery, relevant details may be used to arrange and support delivery. A delivery service may receive information needed to complete the service where one is used. Confirm the store's delivery arrangements and information sharing practices before publication.",
    ],
  },
  {
    id: "cookies",
    title: "Cookies",
    paragraphs: [
      "Cookies and similar technologies may be used by the website or its providers for functions such as remembering preferences or supporting site operation. Whether optional analytics or marketing technologies are used depends on the services configured for the site.",
    ],
  },
  {
    id: "communication",
    title: "Communication",
    paragraphs: [
      "Information you provide when contacting the store may be used to respond to your enquiry. Order-related communications may be sent where needed to address a request or provide information about an order. Any promotional messages should be sent only in line with applicable requirements and the choices offered to customers.",
    ],
  },
  {
    id: "data-security",
    title: "Data Security",
    paragraphs: [
      "Appropriate safeguards should be selected for the website, the information handled and the services in use. No method of online transmission or storage can be described as completely secure, so please avoid sending sensitive information through unsecured channels.",
    ],
  },
  {
    id: "third-party-services",
    title: "Third-Party Services",
    paragraphs: [
      "The website may rely on third-party services for hosting, checkout, payment processing, delivery or other functions. The providers used should be confirmed; when a provider handles information, its own terms and privacy practices may also apply.",
    ],
  },
  {
    id: "data-retention",
    title: "Data Retention",
    paragraphs: [
      "Information should be kept only for as long as needed for the purpose for which it was provided, applicable operational needs and any requirements that apply to the store. Retention periods depend on the information and services involved and should be confirmed by the business.",
    ],
  },
  {
    id: "your-rights",
    title: "Your Rights",
    paragraphs: [
      "Depending on where you are located and the circumstances, you may have rights relating to your personal information. Contact the store to raise a question or request. The store should confirm how requests are handled under applicable requirements.",
    ],
  },
  {
    id: "contact-us",
    title: "Contact Us",
    paragraphs: [
      "For questions about this Privacy Policy or information handled by the store, please contact Shringar General Store through the Contact Us page.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      description="An overview of how information may be handled when you browse, shop or contact Shringar General Store."
      sections={sections}
    />
  );
}
