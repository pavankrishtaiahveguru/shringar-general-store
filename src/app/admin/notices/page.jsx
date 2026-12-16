"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { FiArrowDown, FiArrowUp, FiEye, FiPlus, FiTrash2 } from "react-icons/fi";
import AdminBreadcrumbs from "@/components/admin/layout/AdminBreadcrumbs";
import { Field, Input, Textarea, Toggle } from "@/components/admin/common/AdminFormControls";
import ImportantNoticePopup from "@/components/common/ImportantNoticePopup";
import { ApiError, apiRequest } from "@/lib/apiClient";

const MAX_POINTS = 4;

function toDraft(notice) {
  return {
    title: notice.title,
    points: notice.points.map((point) => ({
      content: point.content,
      is_enabled: point.is_enabled,
    })),
  };
}

function errorMessage(error, fallback) {
  return error instanceof ApiError && error.status >= 400 && error.status < 500
    ? error.message
    : fallback;
}

export default function AdminNoticesPage() {
  const [notice, setNotice] = useState(null);
  const [saved, setSaved] = useState(null);
  const [draft, setDraft] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const load = useCallback(async () => {
    setLoadError("");
    setNotice(null);
    try {
      const response = await apiRequest("admin/notices", { cache: "no-store" });
      const next = response.data.notice;
      setNotice(next);
      setSaved(toDraft(next));
      setDraft(toDraft(next));
    } catch (error) {
      setLoadError(errorMessage(error, "Unable to load the notice settings."));
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const dirty = useMemo(
    () => Boolean(draft && saved && JSON.stringify(draft) !== JSON.stringify(saved)),
    [draft, saved],
  );

  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const updatePoint = (index, patch) =>
    setDraft((current) => ({
      ...current,
      points: current.points.map((point, i) => (i === index ? { ...point, ...patch } : point)),
    }));
  const movePoint = (index, delta) =>
    setDraft((current) => {
      const target = index + delta;
      if (target < 0 || target >= current.points.length) return current;
      const points = [...current.points];
      [points[index], points[target]] = [points[target], points[index]];
      return { ...current, points };
    });
  const removePoint = (index) =>
    setDraft((current) => ({
      ...current,
      points: current.points.filter((_, i) => i !== index),
    }));
  const addPoint = () =>
    setDraft((current) =>
      current.points.length >= MAX_POINTS
        ? current
        : { ...current, points: [...current.points, { content: "", is_enabled: true }] },
    );

  const hasBlank = draft?.points.some((point) => !point.content.trim());

  const save = async (event) => {
    event.preventDefault();
    if (hasBlank) {
      toast.error("Fill in or remove empty notice points before saving.");
      return;
    }
    setSaving(true);
    try {
      const response = await apiRequest("admin/notices", {
        method: "PUT",
        body: {
          title: draft.title.trim() || "IMPORTANT NOTICE",
          points: draft.points.map((point) => ({
            content: point.content.trim(),
            is_enabled: point.is_enabled,
          })),
        },
      });
      const next = response.data.notice;
      setNotice(next);
      setSaved(toDraft(next));
      setDraft(toDraft(next));
      toast.success("Notice saved.");
    } catch (error) {
      toast.error(errorMessage(error, "Unable to save the notice. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  const toggleEnabled = async (isEnabled) => {
    setToggling(true);
    try {
      const response = await apiRequest("admin/notices/status", {
        method: "PATCH",
        body: { is_enabled: isEnabled },
      });
      setNotice(response.data.notice);
      toast.success(isEnabled ? "Notice is now ON." : "Notice is now OFF.");
    } catch (error) {
      toast.error(errorMessage(error, "Unable to change the notice status."));
    } finally {
      setToggling(false);
    }
  };

  const previewPoints = draft?.points.filter((p) => p.is_enabled && p.content.trim()).map((p) => p.content.trim()) || [];

  return (
    <div>
      <AdminBreadcrumbs title="Important Notices" />
      <p className="text-[9px] font-bold tracking-[0.22em] text-[#C99524]">STOREFRONT</p>
      <h1 className="mt-1 font-heading text-3xl sm:text-4xl">Important Notices</h1>
      <p className="mt-2 max-w-2xl text-sm text-[#6B5A4E]">
        A popup shown once per browser session, 5 seconds after a customer opens the store.
      </p>

      {loadError && (
        <div role="alert" className="mt-6 rounded-xl border border-[#E6C7C2] bg-[#FBF0EE] p-5 text-sm text-[#9A5147]">
          <p>{loadError}</p>
          <button type="button" onClick={load} className="mt-3 min-h-10 rounded-xl border border-[#9A5147] px-4 text-xs font-bold">
            RETRY
          </button>
        </div>
      )}

      {!loadError && !draft && (
        <div className="mt-6 space-y-3" aria-busy="true" aria-label="Loading notice settings">
          <div className="h-16 animate-pulse rounded-xl bg-[#F5EBDD]" />
          <div className="h-48 animate-pulse rounded-xl bg-[#F5EBDD]" />
        </div>
      )}

      {draft && notice && (
        <form onSubmit={save} className="mt-6 space-y-5">
          <div className="rounded-xl border border-[#E5D8C8] bg-white p-4 sm:p-5">
            <Toggle
              checked={notice.is_enabled}
              onChange={toggleEnabled}
              label={notice.is_enabled ? "Notice popup is ON" : "Notice popup is OFF"}
            />
            {(toggling || dirty) && (
              <p className="mt-2 text-xs text-[#8B681B]">
                {toggling ? "Updating status…" : "Unsaved changes: the ON/OFF switch applies saved content only."}
              </p>
            )}
            <p className="mt-2 text-xs text-[#8F7D70]">
              {notice.updated_at
                ? `Last updated ${new Date(notice.updated_at).toLocaleString("en-IN")}`
                : "Not published yet. The popup stays OFF until you save points and switch it on."}
            </p>
          </div>

          <div className="rounded-xl border border-[#E5D8C8] bg-white p-4 sm:p-5">
            <Field label="HEADING" required>
              <Input
                value={draft.title}
                maxLength={80}
                onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                placeholder="IMPORTANT NOTICE"
                className="rounded-xl"
              />
            </Field>

            <div className="mt-6 flex items-center justify-between gap-3">
              <h2 className="font-heading text-xl">Notice points</h2>
              <span className="text-xs text-[#8F7D70]">{draft.points.length} / {MAX_POINTS}</span>
            </div>

            {draft.points.length === 0 && (
              <div className="mt-3 rounded-xl border border-dashed border-[#D9C9B8] px-4 py-8 text-center text-sm text-[#6B5A4E]">
                No notice points yet. Add up to four points to show customers.
              </div>
            )}

            <ol className="mt-3 space-y-3">
              {draft.points.map((point, index) => (
                <li key={index} className="rounded-xl border border-[#E5D8C8] bg-[#FCF8F2] p-3 sm:p-4">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#C99524] text-xs font-bold text-[#21130D]">
                      {index + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      <label className="mr-2 flex items-center gap-2 text-xs text-[#6B5A4E]">
                        <input
                          type="checkbox"
                          checked={point.is_enabled}
                          onChange={(event) => updatePoint(index, { is_enabled: event.target.checked })}
                        />
                        Shown
                      </label>
                      <button type="button" aria-label={`Move point ${index + 1} up`} disabled={index === 0} onClick={() => movePoint(index, -1)} className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5D8C8] disabled:opacity-40"><FiArrowUp /></button>
                      <button type="button" aria-label={`Move point ${index + 1} down`} disabled={index === draft.points.length - 1} onClick={() => movePoint(index, 1)} className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5D8C8] disabled:opacity-40"><FiArrowDown /></button>
                      <button type="button" aria-label={`Remove point ${index + 1}`} onClick={() => removePoint(index)} className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E6C7C2] text-[#9A5147]"><FiTrash2 /></button>
                    </div>
                  </div>
                  <Textarea
                    aria-label={`Notice point ${index + 1}`}
                    value={point.content}
                    maxLength={300}
                    onChange={(event) => updatePoint(index, { content: event.target.value })}
                    placeholder="Write the notice text customers will see"
                    className="rounded-xl"
                  />
                  <p className="mt-1 text-right text-[10px] text-[#8F7D70]">{point.content.length} / 300</p>
                </li>
              ))}
            </ol>

            <button
              type="button"
              onClick={addPoint}
              disabled={draft.points.length >= MAX_POINTS}
              className="mt-4 flex min-h-11 items-center gap-2 rounded-xl border border-[#C99524] px-4 text-xs font-bold text-[#8F6410] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FiPlus /> {draft.points.length >= MAX_POINTS ? "MAXIMUM 4 POINTS" : "ADD POINT"}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3">
            {dirty && <span className="mr-auto text-xs font-semibold text-[#8B681B]">You have unsaved changes</span>}
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              disabled={previewPoints.length === 0}
              className="flex min-h-11 items-center gap-2 rounded-xl border border-[#E5D8C8] px-4 text-xs font-bold disabled:opacity-50"
            >
              <FiEye /> PREVIEW
            </button>
            <button
              type="button"
              onClick={() => setDraft(saved)}
              disabled={!dirty || saving}
              className="min-h-11 rounded-xl border border-[#E5D8C8] px-4 text-xs font-bold disabled:opacity-50"
            >
              DISCARD
            </button>
            <button
              type="submit"
              disabled={!dirty || saving}
              className="min-h-11 rounded-xl bg-[#21130D] px-5 text-xs font-bold text-white disabled:opacity-50"
            >
              {saving ? "SAVING..." : "SAVE NOTICE"}
            </button>
          </div>
        </form>
      )}

      <ImportantNoticePopup
        open={previewOpen}
        title={draft?.title.trim() || "IMPORTANT NOTICE"}
        points={previewPoints}
        onClose={() => setPreviewOpen(false)}
      />
    </div>
  );
}
