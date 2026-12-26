// Validation and message text for the Contact page's WhatsApp hand-off.
// Nothing here is sent or stored; the customer presses Send inside WhatsApp.

export const CONTACT_SUBJECTS = [
  { value: "product", label: "Product Enquiry" },
  { value: "order", label: "Order Enquiry" },
  { value: "availability", label: "Product Availability" },
  { value: "shipping", label: "Shipping & Delivery" },
  { value: "other", label: "Other" },
];

export const CONTACT_MESSAGE_MAX = 1000;

// Indian mobile number, with or without +91 / 91 / 0, spaces, hyphens or brackets.
const PHONE_PATTERN = /^(?:\+91|91|0)?[6-9]\d{9}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function readContactValues(data) {
  const read = (key) => String(data.get(key) ?? "").trim();

  return {
    name: read("name"),
    phone: read("phone"),
    email: read("email"),
    subject: read("subject"),
    message: read("message"),
  };
}

// Returns { field: message } for every invalid field, in on-screen order.
export function validateContact({ name, phone, email, subject, message }) {
  const errors = {};

  if (!name) errors.name = "Please enter your name.";

  if (!phone) errors.phone = "Please enter your phone number.";
  else if (!PHONE_PATTERN.test(phone.replace(/[\s()-]/g, ""))) {
    errors.phone = "Enter a valid 10-digit mobile number.";
  }

  if (email && !EMAIL_PATTERN.test(email)) {
    errors.email = "Enter a valid email address, or leave it empty.";
  }

  if (!CONTACT_SUBJECTS.some((option) => option.value === subject)) {
    errors.subject = "Please select a subject.";
  }

  if (!message) errors.message = "Please enter your message.";

  return errors;
}

export function buildContactMessage({ name, phone, email, subject, message }) {
  const subjectLabel = CONTACT_SUBJECTS.find((option) => option.value === subject)?.label;

  return [
    "Hello Shringar General Store,",
    "",
    "I would like to contact you.",
    "",
    `Name: ${name}`,
    `Phone: ${phone}`,
    ...(email ? [`Email: ${email}`] : []),
    `Subject: ${subjectLabel}`,
    "",
    "Message:",
    message,
    "",
    "Thank you.",
  ].join("\n");
}
