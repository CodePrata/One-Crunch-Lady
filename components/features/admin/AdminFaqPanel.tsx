"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp } from "@phosphor-icons/react";
import {
  createFaqItem,
  deleteFaqItem,
  reorderFaqItems,
  toggleFaqItemPublished,
  updateFaqItem,
} from "@/app/actions/admin";
import PendingLabel, { Spinner } from "@/components/features/admin/PendingLabel";
import { useAdminPending } from "@/hooks/useAdminPending";
import { assertOk, errorMessage } from "@/lib/admin-client";
import type { AdminFaqItem, AdminFeedbackHandler } from "@/types/admin";

interface FaqDraft {
  question: string;
  answer: string;
}

const EMPTY_FAQ_DRAFT: FaqDraft = { question: "", answer: "" };

/**
 * Manages the questions shown on /faq (faq_items table,
 * 016_create_faq_items.sql). Mirrors AdminBannersPanel's create-form +
 * list shape, with AdminProductsPanel's inline-edit pattern and ▲/▼
 * reordering on top.
 */
export default function AdminFaqPanel({
  initialFaqItems,
  onFeedback,
}: {
  initialFaqItems: AdminFaqItem[];
  onFeedback: AdminFeedbackHandler;
}) {
  const router = useRouter();
  // One action at a time. This also blocks overlapping reorders: each
  // move sends the full order, so two in flight could land out of
  // sequence.
  const { isPending, isPendingFor, run } = useAdminPending();
  const [faqItems, setFaqItems] = useState<AdminFaqItem[]>(initialFaqItems);
  const [isCreating, setIsCreating] = useState(false);
  const [newItem, setNewItem] = useState<FaqDraft>(EMPTY_FAQ_DRAFT);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<FaqDraft>(EMPTY_FAQ_DRAFT);

  useEffect(() => {
    setFaqItems(initialFaqItems);
  }, [initialFaqItems]);

  function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    return run("create", async () => {
      try {
        assertOk(await createFaqItem(newItem));
        onFeedback({ tone: "success", message: "Question added." });
        setNewItem(EMPTY_FAQ_DRAFT);
        setIsCreating(false);
        router.refresh();
      } catch (error) {
        onFeedback({ tone: "error", message: errorMessage(error, "Failed to add question.") });
      }
    });
  }

  function startEditing(item: AdminFaqItem) {
    setEditingId(item.id);
    setEditDraft({ question: item.question, answer: item.answer });
  }

  function handleSaveEdit(itemId: string) {
    return run(`save:${itemId}`, async () => {
      try {
        assertOk(await updateFaqItem(itemId, editDraft));
        onFeedback({ tone: "success", message: "Question updated." });
        setFaqItems((current) =>
          current.map((item) =>
            item.id === itemId
              ? { ...item, question: editDraft.question.trim(), answer: editDraft.answer.trim() }
              : item
          )
        );
        setEditingId(null);
        router.refresh();
      } catch (error) {
        onFeedback({ tone: "error", message: errorMessage(error, "Failed to update question.") });
      }
    });
  }

  function handleTogglePublished(itemId: string, isPublished: boolean) {
    return run(`toggle:${itemId}`, async () => {
      try {
        assertOk(await toggleFaqItemPublished(itemId, isPublished));
        onFeedback({
          tone: "success",
          message: isPublished ? "Question published." : "Question hidden from the FAQ page.",
        });
        setFaqItems((current) =>
          current.map((item) =>
            item.id === itemId ? { ...item, is_published: isPublished } : item
          )
        );
        router.refresh();
      } catch (error) {
        onFeedback({ tone: "error", message: errorMessage(error, "Failed to update question.") });
      }
    });
  }

  function handleDelete(itemId: string) {
    const confirmed = window.confirm("Delete this question? This cannot be undone.");
    if (!confirmed) {
      return;
    }

    return run(`delete:${itemId}`, async () => {
      try {
        assertOk(await deleteFaqItem(itemId));
        onFeedback({ tone: "success", message: "Question deleted." });
        setFaqItems((current) => current.filter((item) => item.id !== itemId));
        router.refresh();
      } catch (error) {
        onFeedback({ tone: "error", message: errorMessage(error, "Failed to delete question.") });
      }
    });
  }

  function handleMove(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (isPending || targetIndex < 0 || targetIndex >= faqItems.length) {
      return;
    }

    const previous = faqItems;
    const movedId = faqItems[index].id;
    const reordered = [...faqItems];
    [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];

    return run(`move:${movedId}`, async () => {
      // Optimistic - the list moves immediately, and rolls back if the save fails.
      setFaqItems(reordered);
      try {
        assertOk(await reorderFaqItems(reordered.map((item) => item.id)));
        onFeedback({ tone: "success", message: "New order saved." });
        router.refresh();
      } catch (error) {
        setFaqItems(previous);
        onFeedback({ tone: "error", message: errorMessage(error, "Failed to reorder questions.") });
      }
    });
  }

  return (
    <>
      <section className="mb-8 rounded-2xl border-[3px] border-cookie-brown bg-flour-white p-6">
        <button
          type="button"
          onClick={() => setIsCreating((current) => !current)}
          className="tap-target rounded-md border-[3px] border-cookie-brown bg-power-red px-5 font-bold text-flour-white"
        >
          Add New Question
        </button>

        {isCreating ? (
          <form onSubmit={handleCreate} className="mt-4 grid gap-3">
            <label className="grid gap-1 text-sm font-semibold text-cookie-brown-dark">
              Question
              <input
                required
                maxLength={200}
                value={newItem.question}
                onChange={(event) =>
                  setNewItem((current) => ({ ...current, question: event.target.value }))
                }
                className="tap-target rounded-md border-2 border-cookie-brown px-3 font-normal"
              />
            </label>
            <label className="grid gap-1 text-sm font-semibold text-cookie-brown-dark">
              Answer
              <textarea
                required
                maxLength={2000}
                rows={4}
                value={newItem.answer}
                onChange={(event) =>
                  setNewItem((current) => ({ ...current, answer: event.target.value }))
                }
                className="rounded-md border-2 border-cookie-brown px-3 py-2 font-normal"
              />
            </label>
            <button
              type="submit"
              disabled={isPending}
              aria-busy={isPendingFor("create")}
              className="tap-target rounded-md border-2 border-cookie-brown bg-hero-yellow px-4 font-semibold text-cookie-brown-dark disabled:cursor-wait"
            >
              <PendingLabel pending={isPendingFor("create")} idle="Add Question" busy="Adding…" />
            </button>
          </form>
        ) : null}
      </section>

      <section className="rounded-2xl border-[3px] border-cookie-brown bg-flour-white p-6">
        <h2 className="font-display text-4xl uppercase text-cookie-brown-dark">FAQ</h2>
        <p className="mt-1 text-sm text-cookie-brown-dark">
          Shown on the FAQ page in this order. Hidden questions stay here but aren&apos;t shown to
          customers.
        </p>

        {faqItems.length === 0 ? (
          <p className="mt-4 text-sm text-cookie-brown-dark">
            No questions yet - customers will see a &quot;Questions coming soon!&quot; message on
            the FAQ page until one is added.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {faqItems.map((item, index) => (
              <div key={item.id} className="flex gap-3 rounded-xl border-2 border-cookie-brown p-3">
                <div className="flex shrink-0 flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => handleMove(index, -1)}
                    disabled={index === 0 || isPending}
                    aria-busy={isPendingFor(`move:${item.id}`)}
                    aria-label={`Move "${item.question}" up`}
                    className="tap-target flex items-center justify-center rounded-md border-2 border-cookie-brown text-cookie-brown-dark disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isPendingFor(`move:${item.id}`) ? (
                      <Spinner />
                    ) : (
                      <ArrowUp size={18} weight="bold" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMove(index, 1)}
                    disabled={index === faqItems.length - 1 || isPending}
                    aria-busy={isPendingFor(`move:${item.id}`)}
                    aria-label={`Move "${item.question}" down`}
                    className="tap-target flex items-center justify-center rounded-md border-2 border-cookie-brown text-cookie-brown-dark disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isPendingFor(`move:${item.id}`) ? (
                      <Spinner />
                    ) : (
                      <ArrowDown size={18} weight="bold" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <div className="min-w-0 flex-1">
                  {editingId === item.id ? (
                    <div className="grid gap-2">
                      <label className="grid gap-1 text-sm font-semibold text-cookie-brown-dark">
                        Question
                        <input
                          maxLength={200}
                          value={editDraft.question}
                          onChange={(event) =>
                            setEditDraft((current) => ({
                              ...current,
                              question: event.target.value,
                            }))
                          }
                          className="tap-target rounded-md border-2 border-cookie-brown px-3 font-normal"
                        />
                      </label>
                      <label className="grid gap-1 text-sm font-semibold text-cookie-brown-dark">
                        Answer
                        <textarea
                          maxLength={2000}
                          rows={5}
                          value={editDraft.answer}
                          onChange={(event) =>
                            setEditDraft((current) => ({
                              ...current,
                              answer: event.target.value,
                            }))
                          }
                          className="rounded-md border-2 border-cookie-brown px-3 py-2 font-normal"
                        />
                      </label>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(item.id)}
                          disabled={isPending}
                          aria-busy={isPendingFor(`save:${item.id}`)}
                          className="tap-target rounded-md border-2 border-cookie-brown bg-hero-yellow px-4 text-sm font-semibold text-cookie-brown-dark disabled:cursor-wait"
                        >
                          <PendingLabel
                            pending={isPendingFor(`save:${item.id}`)}
                            idle="Save Question"
                            busy="Saving…"
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          disabled={isPending}
                          className="tap-target rounded-md border-2 border-cookie-brown px-4 text-sm font-semibold text-cookie-brown-dark"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="font-semibold text-cookie-brown-dark">
                        {item.question}
                        {item.is_published ? null : (
                          <span className="ml-2 rounded border-2 border-cookie-brown px-1.5 text-xs uppercase">
                            Hidden
                          </span>
                        )}
                      </p>
                      <p className="mt-1 line-clamp-3 whitespace-pre-line text-sm text-cookie-brown-dark">
                        {item.answer}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => startEditing(item)}
                          className="tap-target rounded-md border-2 border-cookie-brown px-4 text-sm font-semibold text-cookie-brown-dark"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTogglePublished(item.id, !item.is_published)}
                          disabled={isPending}
                          aria-busy={isPendingFor(`toggle:${item.id}`)}
                          className={`tap-target rounded-md border-2 border-cookie-brown px-4 text-sm font-semibold disabled:cursor-wait ${
                            item.is_published
                              ? "bg-hero-yellow text-cookie-brown-dark"
                              : "bg-cookie-brown-dark text-flour-white"
                          }`}
                        >
                          <PendingLabel
                            pending={isPendingFor(`toggle:${item.id}`)}
                            idle={item.is_published ? "Hide" : "Publish"}
                            busy={item.is_published ? "Hiding…" : "Publishing…"}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          disabled={isPending}
                          aria-busy={isPendingFor(`delete:${item.id}`)}
                          className="tap-target rounded-md border-2 border-cookie-brown px-4 text-sm font-semibold text-cookie-brown-dark transition hover:text-power-red disabled:cursor-wait"
                        >
                          <PendingLabel
                            pending={isPendingFor(`delete:${item.id}`)}
                            idle="Delete"
                            busy="Deleting…"
                          />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
