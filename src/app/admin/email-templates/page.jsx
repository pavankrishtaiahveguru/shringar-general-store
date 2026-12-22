"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import AdminBreadcrumbs from "@/components/admin/layout/AdminBreadcrumbs";
import { Field, Input, Select, Textarea, Toggle } from "@/components/admin/common/AdminFormControls";
import { ApiError, apiRequest } from "@/lib/apiClient";
import {
  canRetry,
  groupTemplates,
  notificationStatus,
  providerSummary,
} from "@/lib/emailNotifications";

const button =
  "inline-flex min-h-10 items-center justify-center border border-[#21130D] px-4 text-[11px] font-bold tracking-[0.12em] text-[#21130D] hover:bg-[#F5EBDD] disabled:opacity-50";
const solid =
  "inline-flex min-h-10 items-center justify-center bg-[#21130D] px-4 text-[11px] font-bold tracking-[0.12em] text-[#FCF8F2] hover:bg-[#C99524] hover:text-[#21130D] disabled:opacity-50";
const TONES = {
  green: "bg-emerald-50 text-emerald-800",
  red: "bg-red-50 text-red-800",
  amber: "bg-amber-50 text-amber-800",
  grey: "bg-[#F1ECE5] text-[#6B5A4E]",
};
const PLACEHOLDERS = ["customer_name", "order_number", "reference", "store_name", "request_type", "amount", "replacement_order_number"];

const errorText = (error, fallback) => (error instanceof ApiError && error.message ? error.message : fallback);
const when = (value) =>
  value ? new Date(value).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";

function StatusPill({ row }) {
  const status = notificationStatus(row);
  return (
    <span title={status.detail} className={`inline-block px-2 py-1 text-[11px] font-semibold ${TONES[status.tone]}`}>
      {status.label}
    </span>
  );
}

export default function AdminEmailTemplatesPage() {
  const [tab, setTab] = useState("templates");
  const [data, setData] = useState({ loading: true, templates: [], provider: null, error: "" });
  const [selectedKey, setSelectedKey] = useState("");
  const [draft, setDraft] = useState({ enabled: true, subject: "", intro: "" });
  const [preview, setPreview] = useState("");
  const [saving, setSaving] = useState(false);
  const [testTo, setTestTo] = useState("");
  const [busy, setBusy] = useState("");
  const [log, setLog] = useState({ loading: true, notifications: [], counts: {}, error: "" });
  const [logFilter, setLogFilter] = useState({ status: "", search: "" });

  const selected = useMemo(() => data.templates.find((t) => t.key === selectedKey), [data.templates, selectedKey]);

  const loadTemplates = useCallback(async () => {
    try {
      const response = await apiRequest("admin/notifications/templates", { cache: "no-store" });
      setData({ loading: false, ...response.data, error: "" });
    } catch (error) {
      setData((c) => ({ ...c, loading: false, error: errorText(error, "Unable to load email templates.") }));
    }
  }, []);

  const loadLog = useCallback(async () => {
    const query = new URLSearchParams({ limit: "50" });
    Object.entries(logFilter).forEach(([key, value]) => value && query.set(key, value));
    try {
      const response = await apiRequest(`admin/notifications?${query}`, { cache: "no-store" });
      setLog({ loading: false, ...response.data, error: "" });
    } catch (error) {
      setLog((c) => ({ ...c, loading: false, error: errorText(error, "Unable to load email history.") }));
    }
  }, [logFilter]);

  useEffect(() => { loadTemplates(); }, [loadTemplates]);
  useEffect(() => { if (tab === "history") loadLog(); }, [tab, loadLog]);

  const choose = (template) => {
    setSelectedKey(template.key);
    setDraft({ enabled: template.enabled, subject: template.subject || "", intro: template.intro || "" });
    setPreview("");
  };

  const copyBody = () => ({ subject: draft.subject.trim() || null, intro: draft.intro.trim() || null });

  const showPreview = async () => {
    setBusy("preview");
    try {
      const response = await apiRequest(`admin/notifications/templates/${selectedKey}/preview`, { method: "POST", body: copyBody() });
      setPreview(response.data.preview.html);
    } catch (error) {
      toast.error(errorText(error, "Unable to build the preview."));
    } finally {
      setBusy("");
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      await apiRequest(`admin/notifications/templates/${selectedKey}`, { method: "PUT", body: { enabled: draft.enabled, ...copyBody() } });
      toast.success("Template saved.");
      await loadTemplates();
    } catch (error) {
      toast.error(errorText(error, "Unable to save the template."));
    } finally {
      setSaving(false);
    }
  };

  const sendTest = async () => {
    setBusy("test");
    try {
      const response = await apiRequest(`admin/notifications/templates/${selectedKey}/test`, { method: "POST", body: { to: testTo.trim(), ...copyBody() } });
      toast.success(response.data.note || "Test email accepted by the provider.");
    } catch (error) {
      toast.error(errorText(error, "The test email could not be sent."));
    } finally {
      setBusy("");
    }
  };

  const retry = async (id) => {
    try {
      await apiRequest(`admin/notifications/${id}/retry`, { method: "POST", body: {} });
      toast.success("Queued for retry.");
      await loadLog();
    } catch (error) {
      toast.error(errorText(error, "Unable to retry this email."));
    }
  };

  const processNow = async () => {
    setBusy("process");
    try {
      const response = await apiRequest("admin/notifications/process", { method: "POST", body: {} });
      const { accepted, failed, processed } = response.data;
      toast.success(`Processed ${processed}: ${accepted} accepted, ${failed} failed.`);
      await loadLog();
    } catch (error) {
      toast.error(errorText(error, "Unable to process the queue."));
    } finally {
      setBusy("");
    }
  };

  const groups = groupTemplates(data.templates);

  return (
    <div className="min-w-0">
      <AdminBreadcrumbs title="Email Templates" />
      <h1 className="font-heading text-3xl text-[#21130D]">Email Templates</h1>
      <p className="mt-2 max-w-2xl text-sm text-[#6B5A4E]">
        Order, payment, shipping, return, exchange and refund emails. “Accepted by provider” means the email service took
        the message; it does not confirm the inbox received it.
      </p>
      {data.provider && (
        <p className="mt-3 inline-block border border-[#E5D8C8] bg-white px-3 py-2 text-xs text-[#21130D]" data-testid="provider-status">
          Provider: <strong>{providerSummary(data.provider)}</strong>
          {!data.provider.enabled && " · Sending disabled"}
          {!data.provider.admin_notification_email_set && " · No admin alert address set"}
        </p>
      )}

      <div role="tablist" className="mt-5 flex flex-wrap gap-2">
        {[["templates", "Templates"], ["history", "Delivery history"]].map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
            className={`min-h-10 border px-4 text-[11px] font-bold tracking-[0.12em] ${tab === id ? "border-[#21130D] bg-[#21130D] text-[#FCF8F2]" : "border-[#E5D8C8] bg-white text-[#21130D]"}`}>
            {label}
          </button>
        ))}
      </div>

      {data.error && <p role="alert" className="mt-4 text-sm text-red-700">{data.error}</p>}

      {tab === "templates" && (
        <div className="mt-5 grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
          <nav aria-label="Email templates" className="max-h-[70vh] overflow-y-auto border border-[#E5D8C8] bg-white">
            {data.loading && <p className="p-4 text-sm text-[#6B5A4E]">Loading…</p>}
            {groups.map(([group, items]) => (
              <div key={group}>
                <p className="bg-[#F5EBDD] px-3 py-2 text-[10px] font-bold tracking-[0.14em] text-[#6B5A4E]">{group.toUpperCase()}</p>
                {items.map((template) => (
                  <button key={template.key} onClick={() => choose(template)}
                    className={`flex w-full items-center justify-between gap-2 border-b border-[#F1ECE5] px-3 py-3 text-left text-sm ${selectedKey === template.key ? "bg-[#FCF8F2] font-semibold" : ""}`}>
                    <span>{template.label}</span>
                    <span className={`shrink-0 px-2 py-0.5 text-[10px] font-semibold ${template.enabled ? TONES.green : TONES.grey}`}>
                      {template.enabled ? "On" : "Off"}
                    </span>
                  </button>
                ))}
              </div>
            ))}
          </nav>

          <section className="min-w-0 border border-[#E5D8C8] bg-white p-4 sm:p-5" aria-label="Template editor">
            {!selected ? (
              <p className="text-sm text-[#6B5A4E]">Choose a template to preview or edit it.</p>
            ) : (
              <div className="grid gap-4">
                <div>
                  <h2 className="font-heading text-xl text-[#21130D]">{selected.label}</h2>
                  <p className="text-xs text-[#6B5A4E]">{selected.audience === "ADMIN" ? "Sent to the admin notification address" : "Sent to the customer"}</p>
                </div>
                <Toggle label="Send this email" checked={draft.enabled} onChange={(enabled) => setDraft((d) => ({ ...d, enabled }))} />
                <Field label="Subject">
                  <Input value={draft.subject} maxLength={200} placeholder={selected.default_subject} onChange={(e) => setDraft((d) => ({ ...d, subject: e.target.value }))} />
                </Field>
                <Field label="Message">
                  <Textarea value={draft.intro} maxLength={1000} placeholder={selected.default_intro} onChange={(e) => setDraft((d) => ({ ...d, intro: e.target.value }))} />
                </Field>
                <p className="text-xs text-[#6B5A4E]">
                  Leave blank to use the default. Plain text only (no HTML or links). Placeholders:{" "}
                  {PLACEHOLDERS.map((p) => `{{${p}}}`).join(", ")}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button className={button} onClick={showPreview} disabled={busy === "preview"}>PREVIEW</button>
                  <button className={solid} onClick={save} disabled={saving}>{saving ? "SAVING…" : "SAVE"}</button>
                </div>
                <div className="grid gap-2 border-t border-[#F1ECE5] pt-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                  <Field label="Send a test email to">
                    <Input type="email" value={testTo} placeholder="you@example.com" onChange={(e) => setTestTo(e.target.value)} />
                  </Field>
                  <button className={button} onClick={sendTest} disabled={busy === "test" || !testTo.trim()}>SEND TEST</button>
                </div>
                <p className="text-xs text-[#6B5A4E]">Previews and tests use sample data only, never real customer details.</p>
                {preview && (
                  <iframe title="Email preview" sandbox="" srcDoc={preview} className="h-[560px] w-full border border-[#E5D8C8] bg-[#FCF8F2]" />
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === "history" && (
        <div className="mt-5">
          <div className="grid gap-3 sm:grid-cols-[180px_minmax(0,1fr)_auto_auto] sm:items-end">
            <Field label="Status">
              <Select value={logFilter.status} onChange={(e) => setLogFilter((f) => ({ ...f, status: e.target.value }))}>
                <option value="">All</option>
                <option value="PENDING">Queued</option>
                <option value="ACCEPTED">Accepted by provider</option>
                <option value="FAILED">Failed</option>
                <option value="SKIPPED">Not sent</option>
              </Select>
            </Field>
            <Field label="Order, request or email">
              <Input value={logFilter.search} onChange={(e) => setLogFilter((f) => ({ ...f, search: e.target.value }))} />
            </Field>
            <button className={button} onClick={loadLog}>REFRESH</button>
            <button className={solid} onClick={processNow} disabled={busy === "process"}>SEND QUEUED NOW</button>
          </div>
          <p className="mt-3 text-xs text-[#6B5A4E]">
            {Object.entries(log.counts || {}).map(([k, v]) => `${notificationStatus({ status: k }).label}: ${v}`).join(" · ")}
          </p>
          {log.error && <p role="alert" className="mt-3 text-sm text-red-700">{log.error}</p>}
          <div className="mt-3 overflow-x-auto border border-[#E5D8C8] bg-white">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-[#F5EBDD] text-[10px] tracking-[0.12em] text-[#6B5A4E]">
                <tr>{["WHEN", "EMAIL", "TO", "REFERENCE", "STATUS", "TRIES", ""].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr>
              </thead>
              <tbody>
                {log.loading && <tr><td colSpan={7} className="p-4">Loading…</td></tr>}
                {!log.loading && log.notifications.length === 0 && <tr><td colSpan={7} className="p-4 text-[#6B5A4E]">No emails yet.</td></tr>}
                {log.notifications.map((row) => (
                  <tr key={row.id} className="border-t border-[#F1ECE5] align-top">
                    <td className="px-3 py-2 whitespace-nowrap">{when(row.created_at)}</td>
                    <td className="px-3 py-2">{row.template_key.replaceAll("_", " ").toLowerCase()}{row.recipient_type === "TEST" && " (test)"}</td>
                    <td className="px-3 py-2 break-all">{row.recipient_email || "—"}</td>
                    <td className="px-3 py-2">{row.order_number || row.request_reference || "—"}</td>
                    <td className="px-3 py-2">
                      <StatusPill row={row} />
                      {row.last_error && <p className="mt-1 max-w-[260px] text-xs text-red-700">{row.last_error}</p>}
                      {row.status === "SKIPPED" && <p className="mt-1 text-xs text-[#6B5A4E]">{notificationStatus(row).detail}</p>}
                    </td>
                    <td className="px-3 py-2">{row.attempts}</td>
                    <td className="px-3 py-2">{canRetry(row) && <button className={button} onClick={() => retry(row.id)}>RETRY</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
