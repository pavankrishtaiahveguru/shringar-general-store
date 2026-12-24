"use client";

import { useEffect, useState } from "react";
import { PolicyPreview } from "@/components/returns/PolicyDocument";
import { ApiError, apiRequest } from "@/lib/apiClient";
import { POLICY_STATUS, isValidDate, policyStatus } from "@/lib/policyContent";
import { formatDateTime } from "@/lib/returnExchange";

const outline =
  "inline-flex min-h-10 items-center justify-center border border-[#21130D] px-3 text-[11px] font-bold tracking-[0.12em] text-[#21130D] hover:bg-[#F5EBDD] disabled:opacity-50";

const when = (value) => (isValidDate(value) ? formatDateTime(value) : "—");

function StatusBadge({ row }) {
  const status = policyStatus(row);
  return (
    <span className={`inline-block border px-2 py-1 text-[10px] font-bold tracking-[0.08em] ${POLICY_STATUS[status].tone}`}>
      {POLICY_STATUS[status].label.toUpperCase()}
    </span>
  );
}

function VersionDetail({ version, onClose }) {
  const [state, setState] = useState({ loading: true, policy: null, error: "" });
  const [tab, setTab] = useState("customer");

  useEffect(() => {
    let active = true;
    apiRequest(`admin/returns/policy/versions/${version}`, { cache: "no-store" })
      .then((response) => active && setState({ loading: false, policy: response.data.policy, error: "" }))
      .catch((error) => active && setState({ loading: false, policy: null, error: error instanceof ApiError && error.message ? error.message : "Unable to load this version." }));
    return () => {
      active = false;
    };
  }, [version]);

  const { policy } = state;
  return (
    <section className="border border-[#E5D8C8] bg-[#FCF8F2] p-5" aria-label={`Policy version ${version}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className="font-heading text-xl text-[#21130D]">Version {version}</h4>
          {policy && <div className="mt-2"><StatusBadge row={policy} /></div>}
        </div>
        <button type="button" className={outline} onClick={onClose}>CLOSE</button>
      </div>
      <p className="mt-3 border-l-2 border-[#C99524] bg-white px-3 py-2 text-xs leading-5 text-[#6B5A4E]">
        Read-only history. A saved version cannot be edited or published again. To change the policy, save a new version in the editor above.
      </p>
      {state.loading && <p className="mt-4 text-sm text-[#6B5A4E]">Loading…</p>}
      {state.error && <p role="alert" className="mt-4 text-sm font-semibold text-[#9B2C2C]">{state.error}</p>}
      {policy && (
        <div className="mt-4 space-y-4">
          <dl className="grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Created", when(policy.created_at)],
              ["Published", when(policy.published_at)],
              ["Return window", policy.return_window_days ? `${policy.return_window_days} days` : "Not set"],
              ["Exchange window", policy.exchange_window_days ? `${policy.exchange_window_days} days` : "Not set"],
              ["Saved by", policy.created_by_name || "—"],
              ["Requests under this version", String(policy.request_count ?? 0)],
            ].map(([label, value]) => (
              <div key={label} className="border border-[#E5D8C8] bg-white p-3">
                <dt className="text-[10px] font-bold tracking-[0.14em] text-[#6B5A4E]">{label.toUpperCase()}</dt>
                <dd className="mt-1 text-[#21130D]">{value}</dd>
              </div>
            ))}
          </dl>
          <div role="tablist" aria-label="View as" className="flex gap-2">
            {[["customer", "Customer view"], ["source", "Source text"]].map(([key, label]) => (
              <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
                className={`min-h-10 border px-3 text-[11px] font-bold tracking-[0.1em] ${tab === key ? "border-[#21130D] bg-[#21130D] text-[#FCF8F2]" : "border-[#E5D8C8] bg-white text-[#21130D]"}`}>
                {label.toUpperCase()}
              </button>
            ))}
          </div>
          {tab === "customer" ? (
            <div className="border border-[#E5D8C8] bg-white p-4"><PolicyPreview policy={policy} /></div>
          ) : (
            <div className="space-y-3">
              {[["Policy introduction and terms", policy.policy_text], ["Exclusions", policy.excluded_notes]].map(([label, text]) => (
                <div key={label}>
                  <p className="mb-1 text-[10px] font-bold tracking-[0.14em] text-[#6B5A4E]">{label.toUpperCase()}</p>
                  <pre tabIndex={0} aria-label={`${label} (read-only)`} className="max-h-80 overflow-auto whitespace-pre-wrap break-words border border-[#E5D8C8] bg-white p-3 text-sm leading-6 text-[#21130D]">{text || "(empty)"}</pre>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

// refreshKey changes whenever the editor saves or publishes, so the list stays current.
export default function PolicyHistory({ refreshKey }) {
  const [state, setState] = useState({ loading: true, versions: [], error: "" });
  const [open, setOpen] = useState(null);

  useEffect(() => {
    let active = true;
    apiRequest("admin/returns/policy/versions", { cache: "no-store" })
      .then((response) => active && setState({ loading: false, versions: response.data.versions, error: "" }))
      .catch(() => active && setState({ loading: false, versions: [], error: "Unable to load the version history." }));
    return () => {
      active = false;
    };
  }, [refreshKey]);

  return (
    <section className="space-y-4 border border-[#E5D8C8] bg-white p-5" aria-labelledby="policy-history-title">
      <div>
        <h3 id="policy-history-title" className="font-heading text-lg text-[#21130D]">Version history</h3>
        <p className="mt-1 text-sm text-[#6B5A4E]">Every saved version is kept. Only one version is current at a time.</p>
      </div>
      {state.loading && <p className="text-sm text-[#6B5A4E]">Loading…</p>}
      {state.error && <p role="alert" className="text-sm font-semibold text-[#9B2C2C]">{state.error}</p>}
      {!state.loading && !state.error && state.versions.length === 0 && (
        <p className="text-sm text-[#6B5A4E]">No policy version has been saved yet.</p>
      )}
      {state.versions.length > 0 && (
        <ul className="divide-y divide-[#E5D8C8] border border-[#E5D8C8]">
          {state.versions.map((row) => {
            const current = policyStatus(row) === "PUBLISHED";
            return (
              <li key={row.id} className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between ${current ? "bg-[#F4FAF5]" : ""}`}>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-heading text-lg text-[#21130D]">Version {row.version}</span>
                    <StatusBadge row={row} />
                  </div>
                  <p className="text-xs leading-5 text-[#6B5A4E]">
                    Created {when(row.created_at)}
                    {isValidDate(row.published_at) ? ` · Published ${when(row.published_at)}` : ""}
                    {row.created_by_name ? ` · ${row.created_by_name}` : ""}
                    {` · ${row.request_count} request${row.request_count === 1 ? "" : "s"}`}
                  </p>
                </div>
                <button type="button" className={outline} aria-expanded={open === row.version} onClick={() => setOpen(open === row.version ? null : row.version)}>
                  {open === row.version ? "HIDE" : "VIEW"}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {open && <VersionDetail key={open} version={open} onClose={() => setOpen(null)} />}
    </section>
  );
}
