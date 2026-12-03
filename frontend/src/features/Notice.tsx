"use client";

// Kisi kaam ke baad ek chhota jawab: "Added Ali Raza". Screen reader ko bhi sunayi deta hai.
export function Notice({ message, onDismiss }: { message: string | null; onDismiss: () => void }) {
  return (
    <div role="status" aria-live="polite">
      {message ? (
        <p className="mb-4 flex items-start justify-between gap-4 rounded-md border border-brand/30 bg-brand-wash px-4 py-3 text-brand-deep">
          <span>{message}</span>
          <button type="button" onClick={onDismiss} className="shrink-0 font-semibold underline">
            Dismiss
          </button>
        </p>
      ) : null}
    </div>
  );
}
