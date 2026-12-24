"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import LegalPage from "@/components/legal/LegalPage";
import { SectionBody } from "@/components/returns/PolicyDocument";
import { apiRequest } from "@/lib/apiClient";
import { buildPolicySections, isValidDate } from "@/lib/policyContent";
import { formatDate } from "@/lib/returnExchange";

const cta =
  "inline-flex min-h-12 items-center justify-center px-6 font-sans text-[10px] font-bold tracking-[0.17em] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C99524]";

function Actions() {
  return (
    <div className="mx-auto mt-6 flex w-full max-w-md flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center">
      <Link href="/return" className={`${cta} bg-[#21130D] text-[#FCF8F2] hover:bg-[#C99524] hover:text-[#21130D]`}>
        REQUEST A RETURN
      </Link>
      <Link href="/exchange" className={`${cta} border border-[#21130D] text-[#21130D] hover:bg-[#21130D] hover:text-[#FCF8F2]`}>
        REQUEST AN EXCHANGE
      </Link>
    </div>
  );
}

export function policySectionsFor(policy) {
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
  return buildPolicySections(policy).map((section) => ({
    id: section.id,
    title: section.title,
    content: <SectionBody section={section} policy={policy} />,
  }));
}

export function policyMeta(policy) {
  if (!policy) return "";
  const parts = [`Version ${policy.version}`];
  if (isValidDate(policy.published_at)) parts.push(`Effective ${formatDate(policy.published_at)}`);
  return parts.join(" · ");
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
      description={
        state.error
          ? "We couldn't load the policy right now. Please try again shortly."
          : "How returns, exchanges and wrong or damaged item claims work at Shringar General Store. Every request is reviewed by our team."
      }
      sections={policySectionsFor(state.policy)}
      lastUpdated={policyMeta(state.policy)}
      notice={null}
      mobileToc
      actions={state.policy ? <Actions /> : null}
    />
  );
}
