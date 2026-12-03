import { ApiError } from "@/lib/api";

// Backend ka jawab jo bhi ho, user ko wajah saaf lafzon me milti hai.
export function FormError({ error }: { error: unknown }) {
  if (!error) return null;
  const messages =
    error instanceof ApiError
      ? error.details.length > 1
        ? error.details
        : [error.message]
      : ["Couldn’t reach the server. Check your connection and try again."];
  return (
    <div role="alert" className="rounded-md border border-margin/40 bg-margin-wash px-4 py-3 text-sm text-ink">
      {messages.length === 1 ? (
        <p>{messages[0]}</p>
      ) : (
        <ul className="list-disc space-y-1 pl-5">
          {messages.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
