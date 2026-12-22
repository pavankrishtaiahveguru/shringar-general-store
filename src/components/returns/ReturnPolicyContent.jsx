"use client";

import { useEffect, useState } from "react";
import LegalPage from "@/components/legal/LegalPage";
import { apiRequest } from "@/lib/apiClient";

function buildSections(policy) {
  if (!policy) {
    return [
      {
        id: "not-published",
        title: "Policy not published yet",
        paragraphs: [
          "The store has not published its return and exchange policy yet. Please contact the store before purchasing if you need clarification.",
        ],
      },
    ];
  }
  const sections = [];
  if (policy.policy_text) {
    sections.push({
      id: "policy",
      title: "Return & Exchange Policy",
      paragraphs: policy.policy_text.split(/\n{2,}/).filter(Boolean),
    });
  }
  const terms = [];
  if (policy.return_window_days) terms.push(`Returns can be requested within ${policy.return_window_days} days of delivery.`);
  if (policy.exchange_window_days) terms.push(`Exchanges can be requested within ${policy.exchange_window_days} days of delivery.`);
  if (policy.reverse_shipping_payer === "CUSTOMER") terms.push("Return shipping is paid by the customer.");
  if (policy.reverse_shipping_payer === "STORE") terms.push("Return shipping is paid by the store.");
  if (policy.refund_includes_shipping === true) terms.push("Original shipping charges are refunded.");
  if (policy.refund_includes_shipping === false) terms.push("Original shipping charges are not refunded.");
  if (terms.length) sections.push({ id: "terms", title: "Key terms", paragraphs: terms });
  if (policy.excluded_notes) {
    sections.push({
      id: "exclusions",
      title: "Exclusions",
      paragraphs: policy.excluded_notes.split(/\n{2,}/).filter(Boolean),
    });
  }
  sections.push({
    id: "version",
    title: "Policy version",
    paragraphs: [`Version ${policy.version}. Each request keeps a copy of the policy that applied when it was submitted.`],
  });
  return sections;
}

export default function ReturnPolicyContent() {
  const [state, setState] = useState({ loading: true, policy: null, error: false });

  useEffect(() => {
    let active = true;
    apiRequest("returns/policy", { cache: "no-store" })
      .then((response) => active && setState({ loading: false, policy: response.data.policy, error: false }))
      .catch(() => active && setState({ loading: false, policy: null, error: true }));
    return () => {
      active = false;
    };
  }, []);

  if (state.loading) {
    return <main className="min-h-[50vh] flex-1 bg-[#FCF8F2]" aria-busy="true" />;
  }
  return (
    <LegalPage
      title="Return Policy"
      description={state.error ? "We couldn't load the policy right now. Please try again shortly." : "How returns and exchanges work at Shringar General Store."}
      sections={buildSections(state.policy)}
      lastUpdated={state.policy?.published_at ? `Version ${state.policy.version}` : ""}
      notice={null}
    />
  );
}
