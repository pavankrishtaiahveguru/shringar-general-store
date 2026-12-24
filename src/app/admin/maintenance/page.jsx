"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { FiMonitor, FiSmartphone } from "react-icons/fi";
import AdminBreadcrumbs from "@/components/admin/layout/AdminBreadcrumbs";
import ConfirmDialog from "@/components/admin/common/ConfirmDialog";
import { Field, Input, Textarea, Toggle } from "@/components/admin/common/AdminFormControls";
import MaintenancePreview from "@/components/maintenance/MaintenancePreview";
import { ApiError, apiRequest } from "@/lib/apiClient";
import {
  LIMITS, MAINTENANCE_SCOPE, describeAuditEntry, isDirty, migrationMissingMessage, toDraft, validateMaintenance,
} from "@/lib/maintenance";

function errorMessage(error, fallback) {
  return error instanceof ApiError && error.status >= 400 && error.status < 500 ? error.message : fallback;
}

const formatWhen = (value) =>
  value ? new Date(value).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) + " IST" : "";

export default function AdminMaintenancePage() {
  const [saved, setSaved] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyError, setHistoryError] = useState(false);
  const [migrationMissing, setMigrationMissing] = useState("");
  const [updatedAt, setUpdatedAt] = useState(null);
  const [draft, setDraft] = useState(null);
  const [errors, setErrors] = useState({});
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [device, setDevice] = useState("desktop");

  const apply = useCallback((maintenance) => {
    const next = toDraft(maintenance);
    setSaved(next);
    setDraft(next);
    setHistory(maintenance.history || []);
    setHistoryError(Boolean(maintenance.history_error));
    setUpdatedAt(maintenance.updated_at || null);
  }, []);

  const load = useCallback(async () => {
    setLoadError("");
    setMigrationMissing("");
    try {
      const response = await apiRequest("admin/maintenance", { cache: "no-store" });
      apply(response.data.maintenance);
    } catch (error) {
      // A missing migration is not "maintenance is OFF": say so and offer no form.
      const missing = migrationMissingMessage(error);
      if (missing) setMigrationMissing(missing);
      else setLoadError(errorMessage(error, "Unable to load the maintenance settings."));
    }
  }, [apply]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const dirty = useMemo(() => isDirty(draft, saved), [draft, saved]);

  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const edit = (patch) => {
    setDraft((current) => ({ ...current, ...patch }));
    setErrors((current) => {
      const next = { ...current };
      for (const key of Object.keys(patch)) delete next[key];
      return next;
    });
  };

  const stateChanging = Boolean(draft && saved && draft.is_enabled !== saved.is_enabled);

  const requestSave = (event) => {
    event.preventDefault();
    const found = validateMaintenance(draft);
    setErrors(found);
    if (Object.keys(found).length) return;
    // Switching maintenance on or off changes what every customer sees: confirm it.
    if (stateChanging) setConfirming(true);
    else persist();
  };

  const persist = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const response = await apiRequest("admin/maintenance", {
        method: "PUT",
        body: {
          is_enabled: draft.is_enabled,
          heading: draft.heading.trim(),
          message: draft.message.trim(),
          reopening_message: draft.reopening_message.trim(),
        },
      });
      apply(response.data.maintenance);
      if (response.data.maintenance.changed === false) {
        toast.info("No changes to save.");
        return;
      }
      toast.success(
        stateChanging
          ? response.data.maintenance.is_enabled ? "Maintenance mode is now ON." : "Maintenance mode is now OFF. The store is open."
          : "Maintenance settings saved.",
      );
    } catch (error) {
      const missing = migrationMissingMessage(error);
      if (missing) {
        setMigrationMissing(missing);
        setDraft(null);
      } else toast.error(errorMessage(error, "Unable to save the maintenance settings. Please try again."));
    } finally {
      setSaving(false);
      setConfirming(false);
    }
  };

  const discard = () => {
    setDraft(saved);
    setErrors({});
  };

  const live = saved?.is_enabled;

  return (
    <div>
      <AdminBreadcrumbs title="Maintenance Mode" />
      <p className="text-[9px] font-bold tracking-[0.22em] text-[#C99524]">STOREFRONT</p>
      <h1 className="mt-1 font-heading text-3xl sm:text-4xl">Maintenance Mode</h1>
      <p className="mt-2 max-w-2xl text-sm text-[#6B5A4E]">
        Temporarily close the customer storefront for customers.
      </p>
      <dl className="mt-3 max-w-2xl space-y-1 text-xs leading-5 text-[#6B5A4E]">
        <div><dt className="inline font-bold text-[#456B43]">Keeps working: </dt><dd className="inline">{MAINTENANCE_SCOPE.keepsWorking}</dd></div>
        <div><dt className="inline font-bold text-[#9A5147]">Paused for customers: </dt><dd className="inline">{MAINTENANCE_SCOPE.paused}</dd></div>
      </dl>

      {loadError && (
        <div role="alert" className="mt-6 rounded-xl border border-[#E6C7C2] bg-[#FBF0EE] p-5 text-sm text-[#9A5147]">
          <p>{loadError}</p>
          <button type="button" onClick={load} className="mt-3 min-h-10 rounded-xl border border-[#9A5147] px-4 text-xs font-bold">RETRY</button>
        </div>
      )}

      {migrationMissing && (
        <div role="alert" className="mt-6 rounded-xl border border-[#E6D5A9] bg-[#FBF5E6] p-5 text-sm text-[#6B5A4E]">
          <p className="font-semibold text-[#21130D]">{migrationMissing}</p>
          <p className="mt-1 text-xs">
            This is not the same as maintenance being OFF. The settings cannot be read or saved until the migration is applied, and the storefront is unaffected.
          </p>
          <button type="button" onClick={load} className="mt-3 min-h-11 border border-[#21130D] px-4 text-xs font-bold">RETRY</button>
        </div>
      )}

      {!loadError && !migrationMissing && !draft && (
        <div className="mt-6 space-y-3" aria-busy="true" aria-label="Loading maintenance settings">
          <div className="h-20 animate-pulse rounded-xl bg-[#F5EBDD]" />
          <div className="h-64 animate-pulse rounded-xl bg-[#F5EBDD]" />
        </div>
      )}

      {draft && (
        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
          <form onSubmit={requestSave} noValidate className="space-y-5">
            <div className={`rounded-xl border p-4 sm:p-5 ${live ? "border-[#E6C7C2] bg-[#FBF0EE]" : "border-[#C6D9C6] bg-[#EFF6EE]"}`} role="status">
              <p className={`text-[10px] font-bold tracking-[0.2em] ${live ? "text-[#9A5147]" : "text-[#456B43]"}`}>
                CURRENT STATUS FOR CUSTOMERS
              </p>
              <p className="mt-1 font-heading text-2xl text-[#21130D]">{live ? "Maintenance is ON" : "Store is open"}</p>
              <p className="mt-1 text-xs text-[#6B5A4E]">
                {live ? "Customers see the maintenance page and storefront APIs are paused." : "Customers can browse and order normally."}
                {updatedAt ? ` Last changed ${formatWhen(updatedAt)}.` : ""}
              </p>
            </div>

            <div className="space-y-5 rounded-xl border border-[#E5D8C8] bg-white p-4 sm:p-5">
              <Toggle
                checked={draft.is_enabled}
                onChange={(value) => edit({ is_enabled: value })}
                label={draft.is_enabled ? "Maintenance mode: ON" : "Maintenance mode: OFF"}
              />
              {stateChanging && (
                <p className="-mt-2 text-xs text-[#8B681B]">
                  {draft.is_enabled ? "Saving will turn maintenance ON for all customers." : "Saving will reopen the store to customers."}
                </p>
              )}

              <Field label="HEADING" required>
                <Input
                  value={draft.heading}
                  maxLength={LIMITS.heading + 40}
                  onChange={(event) => edit({ heading: event.target.value })}
                  aria-invalid={Boolean(errors.heading)}
                  className="rounded-xl"
                />
                <span className="mt-1 flex justify-between text-xs">
                  <span role={errors.heading ? "alert" : undefined} className="text-[#9A5147]">{errors.heading}</span>
                  <span className="text-[#8F7D70]">{draft.heading.length} / {LIMITS.heading}</span>
                </span>
              </Field>

              <Field label="MESSAGE" required>
                <Textarea
                  rows={5}
                  value={draft.message}
                  onChange={(event) => edit({ message: event.target.value })}
                  aria-invalid={Boolean(errors.message)}
                  className="rounded-xl"
                />
                <span className="mt-1 flex justify-between text-xs">
                  <span role={errors.message ? "alert" : undefined} className="text-[#9A5147]">{errors.message}</span>
                  <span className="text-[#8F7D70]">{draft.message.length} / {LIMITS.message}</span>
                </span>
              </Field>

              <Field label="REOPENING MESSAGE (OPTIONAL)">
                <Input
                  value={draft.reopening_message}
                  onChange={(event) => edit({ reopening_message: event.target.value })}
                  placeholder="Leave empty to show nothing"
                  aria-invalid={Boolean(errors.reopening_message)}
                  className="rounded-xl"
                />
                <span className="mt-1 flex justify-between text-xs">
                  <span role={errors.reopening_message ? "alert" : undefined} className="text-[#9A5147]">{errors.reopening_message}</span>
                  <span className="text-[#8F7D70]">{draft.reopening_message.length} / {LIMITS.reopening}</span>
                </span>
                <span className="mt-1 block text-xs text-[#8F7D70]">Shown only when filled in. Write only what is true; no date is added for you.</span>
              </Field>

              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  type="submit"
                  disabled={saving || !dirty}
                  className="min-h-12 flex-1 bg-[#21130D] px-5 text-xs font-bold tracking-[0.14em] text-[#FCF8F2] transition-colors hover:bg-[#C99524] hover:text-[#21130D] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "SAVING…" : stateChanging ? (draft.is_enabled ? "SAVE AND TURN ON…" : "SAVE AND TURN OFF…") : "SAVE CHANGES"}
                </button>
                <button type="button" onClick={discard} disabled={saving || !dirty} className="min-h-12 border border-[#E5D8C8] px-5 text-xs font-bold tracking-[0.14em] disabled:opacity-50">
                  DISCARD
                </button>
              </div>
            </div>

            {historyError && (
              <p role="alert" className="rounded-xl border border-[#E6D5A9] bg-[#FBF5E6] p-3 text-xs text-[#6B5A4E]">
                The change history could not be loaded right now. Settings are unaffected; the problem has been logged.
              </p>
            )}
            {history.length > 0 && (
              <div className="rounded-xl border border-[#E5D8C8] bg-white p-4 sm:p-5">
                <h2 className="font-heading text-xl">Recent changes</h2>
                <ul className="mt-3 divide-y divide-[#E5D8C8] text-sm">
                  {history.map((entry) => (
                    <li key={entry.id} className="py-2">
                      <p className="font-semibold text-[#21130D]">
                        {describeAuditEntry(entry)}
                        {entry.changed_by_name ? ` by ${entry.changed_by_name}` : ""}
                      </p>
                      <p className="text-xs text-[#6B5A4E]">{formatWhen(entry.changed_at)}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </form>

          <section aria-labelledby="preview-title" className="min-w-0 rounded-xl border border-[#E5D8C8] bg-[#FCF8F2] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 id="preview-title" className="font-heading text-xl">Customer page preview</h2>
                <p
                  role="status"
                  className={`mt-1 inline-flex items-center gap-2 text-xs font-semibold ${dirty ? "text-[#8B681B]" : "text-[#456B43]"}`}
                >
                  <span className={`h-2 w-2 rounded-full ${dirty ? "bg-[#C99524]" : "bg-[#5A8A57]"}`} aria-hidden="true" />
                  {dirty ? "Previewing UNSAVED changes" : "Previewing SAVED settings"}
                </p>
              </div>
              <div role="tablist" aria-label="Preview size" className="flex border border-[#E5D8C8] bg-white">
                {[["desktop", "Desktop", FiMonitor], ["mobile", "Mobile", FiSmartphone]].map(([key, label, Icon]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={device === key}
                    onClick={() => setDevice(key)}
                    className={`flex min-h-11 items-center gap-2 px-4 text-xs font-bold tracking-[0.12em] ${device === key ? "bg-[#21130D] text-[#FCF8F2]" : "text-[#21130D]"}`}
                  >
                    <Icon aria-hidden="true" /> {label.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
            <p className="mt-2 text-xs text-[#6B5A4E]">
              This is the real customer page. It is a preview only: viewing it never turns maintenance on.
            </p>
            <div className="mt-4">
              <MaintenancePreview
                device={device}
                heading={draft.heading}
                message={draft.message}
                reopening={draft.reopening_message}
              />
            </div>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={confirming}
        title={draft?.is_enabled ? "Turn maintenance mode ON?" : "Turn maintenance mode OFF?"}
        description={draft?.is_enabled ? MAINTENANCE_SCOPE.dialogOn : MAINTENANCE_SCOPE.dialogOff}
        confirmLabel={saving ? "Saving…" : draft?.is_enabled ? "Turn ON" : "Turn OFF"}
        confirmVariant={draft?.is_enabled ? "danger" : "primary"}
        onCancel={() => !saving && setConfirming(false)}
        onConfirm={persist}
      />
    </div>
  );
}
