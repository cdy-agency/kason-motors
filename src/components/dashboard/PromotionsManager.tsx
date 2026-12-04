"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  ImagePlus,
  LoaderCircle,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";

import { DatePicker } from "@/components/ui/DatePicker";
import { Select, type SelectOption } from "@/components/ui/Select";
import type {
  Promotion,
  PromotionInput,
  PromotionStatus,
} from "@/lib/promotions";

const emptyForm: PromotionInput = {
  title: "",
  description: "",
  eligibility: "",
  benefits: [],
  image_urls: [],
  start_date: "",
  end_date: "",
};

const inputClass =
  "mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15";
const labelClass = "block text-sm font-medium text-gray-700";

const statusClass: Record<PromotionStatus, string> = {
  scheduled: "bg-blue-50 text-blue-700 ring-blue-600/20",
  active: "bg-green-50 text-green-700 ring-green-600/20",
  ended: "bg-gray-100 text-gray-600 ring-gray-500/20",
};

const statusOptions: SelectOption[] = [
  { value: "all", label: "All statuses" },
  { value: "scheduled", label: "Scheduled" },
  { value: "active", label: "Active" },
  { value: "ended", label: "Ended" },
];

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00.000Z`));

type ApiResult = {
  error?: string;
  imageUrl?: string;
  message?: string;
  promotions?: Promotion[];
  promotion?: Promotion;
};

const readApiResult = async (response: Response): Promise<ApiResult> => {
  const result: unknown = await response.json().catch(() => null);
  if (!result || typeof result !== "object") {
    throw new Error("The server returned an invalid response.");
  }
  return result as ApiResult;
};

export default function PromotionsManager() {
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [form, setForm] = useState<PromotionInput>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Promotion | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [error, setError] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [notice, setNotice] = useState("");
  const deleteDialogRef = useRef<HTMLDivElement>(null);
  const formDialogRef = useRef<HTMLDivElement>(null);
  const formBusyRef = useRef(false);
  const visiblePromotions =
    statusFilter === "all"
      ? promotions
      : promotions.filter((promotion) => promotion.status === statusFilter);
  formBusyRef.current = saving || uploadingImage;

  useEffect(() => {
    const loadPromotions = async () => {
      try {
        const response = await fetch("/api/admin/promotions");
        const result = await readApiResult(response);
        if (!response.ok || !Array.isArray(result.promotions)) {
          throw new Error(result.message || "Failed to load promotions.");
        }
        setPromotions(result.promotions);
      } catch (loadError) {
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Failed to load promotions.",
        );
      } finally {
        setLoading(false);
      }
    };

    void loadPromotions();
  }, []);

  useEffect(() => {
    if (!pendingDelete) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && deletingId !== pendingDelete.id) {
        setPendingDelete(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    const firstButton =
      deleteDialogRef.current?.querySelector<HTMLButtonElement>(
        "button:not(:disabled)",
      );
    if (firstButton) {
      firstButton.focus();
    } else {
      deleteDialogRef.current?.focus();
    }

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [pendingDelete, deletingId]);

  useEffect(() => {
    if (!formOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !formBusyRef.current) {
        setFormOpen(false);
        setEditingId(null);
        setForm(emptyForm);
        setError("");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    formDialogRef.current?.querySelector<HTMLInputElement>("input")?.focus();
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [formOpen]);

  const closeForm = () => {
    if (saving || uploadingImage) return;
    setFormOpen(false);
    setEditingId(null);
    setForm(emptyForm);
    setError("");
  };

  const openNewPromotion = () => {
    setForm(emptyForm);
    setEditingId(null);
    setError("");
    setNotice("");
    setFormOpen(true);
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setError("");
  };

  const startEditing = (promotion: Promotion) => {
    setForm({
      title: promotion.title,
      description: promotion.description,
      eligibility: promotion.eligibility,
      benefits: promotion.benefits,
      image_urls: promotion.image_urls,
      start_date: promotion.start_date,
      end_date: promotion.end_date,
    });
    setEditingId(promotion.id);
    setError("");
    setNotice("");
    setFormOpen(true);
  };

  const uploadPromotionImages = async (files: FileList | null) => {
    if (!files?.length) return;
    const selectedFiles = Array.from(files);
    if (form.image_urls.length + selectedFiles.length > 10) {
      setError("A promotion can have up to 10 flyers.");
      return;
    }

    setUploadingImage(true);
    setError("");

    try {
      for (const [index, file] of selectedFiles.entries()) {
        const formData = new FormData();
        formData.set("file", file);
        const response = await fetch("/api/admin/promotions/upload", {
          method: "POST",
          body: formData,
        });
        const result = await readApiResult(response);
        if (!response.ok || !result.imageUrl) {
          throw new Error(
            result.error ||
              result.message ||
              `Failed to upload flyer ${index + 1}.`,
          );
        }

        const imageUrl = result.imageUrl;
        setForm((current) => ({
          ...current,
          image_urls: [...current.image_urls, imageUrl],
        }));
      }
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "Failed to upload promotion image.",
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const savePromotion = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (uploadingImage) return;
    setSaving(true);
    setError("");
    setNotice("");

    if (!form.start_date || !form.end_date) {
      setError("Select both a start date and an end date.");
      setSaving(false);
      return;
    }

    const payload = {
      ...form,
      benefits: form.benefits
        .join("\n")
        .split("\n")
        .map((benefit) => benefit.trim())
        .filter(Boolean),
    };

    try {
      const response = await fetch(
        editingId ? `/api/admin/promotions/${editingId}` : "/api/admin/promotions",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const result = await readApiResult(response);
      if (!response.ok || !result.promotion) {
        throw new Error(result.message || "Failed to save promotion.");
      }

      const saved = result.promotion;
      setPromotions((current) =>
        [...current.filter((item) => item.id !== saved.id), saved].sort(
          (left, right) => left.start_date.localeCompare(right.start_date),
        ),
      );
      setNotice(editingId ? "Promotion updated." : "Promotion created.");
      setForm(emptyForm);
      setEditingId(null);
      setFormOpen(false);
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Failed to save promotion.",
      );
    } finally {
      setSaving(false);
    }
  };

  const deletePromotion = async () => {
    if (!pendingDelete) return;
    const promotion = pendingDelete;
    setDeletingId(promotion.id);
    setDeleteError("");
    setNotice("");

    try {
      const response = await fetch(`/api/admin/promotions/${promotion.id}`, {
        method: "DELETE",
      });
      const result = await readApiResult(response);
      if (!response.ok) {
        throw new Error(result.message || "Failed to delete promotion.");
      }
      setPromotions((current) =>
        current.filter((item) => item.id !== promotion.id),
      );
      if (editingId === promotion.id) resetForm();
      setPendingDelete(null);
      setNotice("Promotion deleted.");
    } catch (deleteError) {
      setDeleteError(
        deleteError instanceof Error
          ? deleteError.message
          : "Failed to delete promotion.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="mx-auto max-w-6xl space-y-6 pb-6">
      <header className="rounded-3xl bg-gradient-to-br from-gray-950 via-gray-900 to-primary-dark px-6 py-7 text-white shadow-lg sm:px-8 sm:py-9">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-green-300">
              Website content · Promotions
            </p>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Promotions
            </h1>
            <p className="mt-3 text-sm leading-6 text-white/75">
              Create offers with eligibility details and benefits. Promotions
              start and end automatically using Rwanda dates.
            </p>
          </div>
          <button
            type="button"
            onClick={openNewPromotion}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-gray-900 shadow-sm transition hover:bg-green-50"
          >
            <Plus size={17} /> Add promotion
          </button>
        </div>
      </header>

      {error && !formOpen ? (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">
          {notice}
        </p>
      ) : null}

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              All promotions
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Scheduled offers activate on their start date and end after their
              final date.
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <label className="block text-xs font-semibold text-gray-600">
              Filter by status
              <Select
                value={statusFilter}
                options={statusOptions}
                onValueChange={setStatusFilter}
                ariaLabel="Filter promotions by status"
                variant="light"
                className="mt-1 min-w-44 rounded-xl"
              />
            </label>
            <span className="rounded-full bg-white px-3 py-2.5 text-sm font-medium text-gray-600 ring-1 ring-gray-200">
              {visiblePromotions.length} shown
            </span>
          </div>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">
            Loading promotions...
          </div>
        ) : promotions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">
            No promotions yet. Create one above to get started.
          </div>
        ) : visiblePromotions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">
            No promotions match this status.
          </div>
        ) : (
          <div className="grid gap-4">
            {visiblePromotions.map((promotion) => (
              <article
                key={promotion.id}
                className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {promotion.title}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${statusClass[promotion.status]}`}
                      >
                        {promotion.status}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-gray-500">
                      {formatDate(promotion.start_date)} –{" "}
                      {formatDate(promotion.end_date)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => startEditing(promotion)}
                      aria-label={`Edit ${promotion.title}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                      <Pencil size={15} /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError("");
                        setPendingDelete(promotion);
                      }}
                      aria-label={`Delete ${promotion.title}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-100 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      <Trash2 size={15} />
                      {deletingId === promotion.id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </div>

                {promotion.description ? (
                  <p className="mt-4 text-sm leading-6 text-gray-700">
                    {promotion.description}
                  </p>
                ) : null}
                <div className="mt-4 grid gap-4 border-t border-gray-100 pt-4 sm:grid-cols-2">
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Eligibility
                    </h4>
                    <p className="mt-1 whitespace-pre-line text-sm leading-6 text-gray-700">
                      {promotion.eligibility}
                    </p>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Benefits
                    </h4>
                    <ul className="mt-1 list-inside list-disc space-y-1 text-sm leading-6 text-gray-700">
                      {promotion.benefits.map((benefit, index) => (
                        <li key={`${promotion.id}-${index}`}>{benefit}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {formOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/65 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeForm();
          }}
        >
          <div
            ref={formDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="promotion-form-title"
            aria-describedby="promotion-form-description"
            aria-busy={saving || uploadingImage}
            tabIndex={-1}
            className="max-h-[min(90vh,52rem)] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white shadow-2xl outline-none"
          >
            <header className="flex items-start justify-between gap-4 border-b border-gray-100 px-6 py-5 sm:px-8 sm:py-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
                  Promotion setup
                </p>
                <h2
                  id="promotion-form-title"
                  className="mt-1 text-2xl font-bold tracking-tight text-gray-900"
                >
                  {editingId ? "Edit promotion" : "Create a promotion"}
                </h2>
                <p
                  id="promotion-form-description"
                  className="mt-1 text-sm text-gray-500"
                >
                  Set the offer details and the dates it will run.
                </p>
              </div>
              <button
                type="button"
                onClick={closeForm}
                disabled={saving || uploadingImage}
                aria-label="Close promotion form"
                className="rounded-xl p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </header>

            <form
              onSubmit={savePromotion}
              className="space-y-5 px-6 py-6 sm:px-8"
            >
              {error ? (
                <p
                  role="alert"
                  className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  {error}
                </p>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <label className={labelClass}>
                  Promotion title
                  <input
                    className={inputClass}
                    value={form.title}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        title: event.target.value,
                      }))
                    }
                    placeholder="New Orders – December Promotion"
                    maxLength={160}
                    required
                  />
                </label>
                <label className={labelClass}>
                  Short description{" "}
                  <span className="font-normal text-gray-400">(optional)</span>
                  <input
                    className={inputClass}
                    value={form.description}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        description: event.target.value,
                      }))
                    }
                    placeholder="A short introduction to this offer"
                    maxLength={1000}
                  />
                </label>
                <label className={labelClass}>
                  Start date
                  <DatePicker
                    value={form.start_date}
                    onChange={(value) =>
                      setForm((current) => ({ ...current, start_date: value }))
                    }
                    ariaLabel="Promotion start date"
                    placeholder="Choose start date"
                    variant="light"
                    disablePastDates={false}
                    className="mt-1 rounded-xl"
                  />
                </label>
                <label className={labelClass}>
                  End date
                  <DatePicker
                    value={form.end_date}
                    onChange={(value) =>
                      setForm((current) => ({ ...current, end_date: value }))
                    }
                    ariaLabel="Promotion end date"
                    placeholder="Choose end date"
                    variant="light"
                    minDate={
                      form.start_date
                        ? new Date(`${form.start_date}T00:00:00`)
                        : undefined
                    }
                    className="mt-1 rounded-xl"
                  />
                </label>
              </div>

              <div>
                <p className={labelClass}>
                  Promotion flyers{" "}
                  <span className="font-normal text-gray-400">
                    (optional, up to 10)
                  </span>
                </p>
                <div className="mt-2 border border-dashed border-gray-300 bg-gray-50/80 p-4">
                  <div className="flex flex-wrap gap-3">
                    {form.image_urls.map((imageUrl, index) => (
                      <div
                        key={imageUrl}
                        className="relative w-28 border border-gray-200 bg-white p-2"
                      >
                        <div className="relative aspect-[3/4] bg-gray-100">
                          <Image
                            src={imageUrl}
                            alt={`${form.title || "Promotion"} flyer ${index + 1}`}
                            fill
                            unoptimized
                            sizes="112px"
                            className="object-contain"
                          />
                        </div>
                        <span className="mt-1 block truncate text-center text-xs text-gray-500">
                          Flyer {index + 1}
                        </span>
                        <button
                          type="button"
                          disabled={uploadingImage || saving}
                          onClick={() =>
                            setForm((current) => ({
                              ...current,
                              image_urls: current.image_urls.filter(
                                (_, itemIndex) => itemIndex !== index,
                              ),
                            }))
                          }
                          aria-label={`Remove flyer ${index + 1}`}
                          className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center border border-gray-200 bg-white/95 text-gray-600 shadow-sm transition hover:border-red-200 hover:text-red-600 disabled:opacity-50"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4">
                    <p className="text-sm font-semibold text-gray-800">
                      {form.image_urls.length
                        ? `${form.image_urls.length} of 10 flyers added`
                        : "Add promotion flyers"}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-gray-500">
                      Upload one or more JPEG, PNG, or WebP flyers. Maximum
                      file size: 8 MB each.
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <label
                        htmlFor="promotion-image-upload"
                        className={`inline-flex cursor-pointer items-center gap-2 border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 transition hover:border-primary/40 hover:bg-primary/5 ${
                          uploadingImage || saving || form.image_urls.length >= 10
                            ? "pointer-events-none opacity-50"
                            : ""
                        }`}
                      >
                        {uploadingImage ? (
                          <LoaderCircle size={15} className="animate-spin" />
                        ) : (
                          <ImagePlus size={15} />
                        )}
                        {uploadingImage
                          ? "Uploading..."
                          : "Add flyers"}
                      </label>
                      <input
                        id="promotion-image-upload"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        className="sr-only"
                        disabled={
                          uploadingImage ||
                          saving ||
                          form.image_urls.length >= 10
                        }
                        onChange={(event) => {
                          void uploadPromotionImages(event.currentTarget.files);
                          event.currentTarget.value = "";
                        }}
                      />
                      <span className="text-xs text-gray-500">
                        {10 - form.image_urls.length} upload
                        {10 - form.image_urls.length === 1 ? "" : "s"} remaining
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <label className={labelClass}>
                Who is eligible?
                <textarea
                  className={inputClass}
                  value={form.eligibility}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      eligibility: event.target.value,
                    }))
                  }
                  placeholder="Customers who place an order and either make payment or submit an undertaking letter within the promotion period."
                  rows={3}
                  maxLength={2000}
                  required
                />
              </label>

              <label className={labelClass}>
                Benefits{" "}
                <span className="font-normal text-gray-400">(one per line)</span>
                <textarea
                  className={inputClass}
                  value={form.benefits.join("\n")}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      benefits: event.target.value.split("\n"),
                    }))
                  }
                  placeholder={
                    "One year of free comprehensive insurance\nFree transfer of ownership, fully covered by KASON Motors"
                  }
                  rows={4}
                  required
                />
              </label>

              <footer className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving || uploadingImage}
                  className="rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-bold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingImage}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Plus size={16} />
                  {uploadingImage
                    ? "Uploading image..."
                    : saving
                      ? "Saving..."
                    : editingId
                      ? "Save changes"
                      : "Create promotion"}
                </button>
              </footer>
            </form>
          </div>
        </div>
      ) : null}

      {pendingDelete ? (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-gray-950/65 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              deletingId !== pendingDelete.id
            ) {
              setPendingDelete(null);
            }
          }}
        >
          <div
            ref={deleteDialogRef}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-promotion-title"
            aria-describedby="delete-promotion-description"
            aria-busy={deletingId === pendingDelete.id}
            tabIndex={-1}
            className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl outline-none"
          >
            <div className="p-6 sm:p-7">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                <Trash2 size={21} />
              </div>
              <h2
                id="delete-promotion-title"
                className="mt-5 text-xl font-bold text-gray-900"
              >
                Delete this promotion?
              </h2>
              <p
                id="delete-promotion-description"
                className="mt-2 text-sm leading-6 text-gray-600"
              >
                You&apos;re about to permanently delete{" "}
                <span className="font-bold text-gray-900">
                  {pendingDelete.title}
                </span>
                . This action cannot be undone.
              </p>
              {deleteError ? (
                <p role="alert" className="mt-4 text-sm text-red-600">
                  {deleteError}
                </p>
              ) : null}
            </div>
            <div className="flex flex-col-reverse gap-2 border-t border-gray-100 bg-gray-50/80 p-4 sm:flex-row sm:justify-end sm:px-6">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                disabled={deletingId === pendingDelete.id}
                className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-bold text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Keep promotion
              </button>
              <button
                type="button"
                onClick={() => void deletePromotion()}
                disabled={deletingId === pendingDelete.id}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Trash2 size={15} />
                {deletingId === pendingDelete.id
                  ? "Deleting..."
                  : "Delete promotion"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
