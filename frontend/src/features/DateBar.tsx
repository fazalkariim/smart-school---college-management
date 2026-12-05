"use client";

import { useId } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { addDays, isDateString, todayInSchool } from "@/lib/dates";

// Din chunne ki patti: pichla din, date, agla din, aur "Today". Aane wala din chuna nahi ja sakta.
export function DateBar({ date, onChange }: { date: string; onChange: (date: string) => void }) {
  const id = useId();
  const today = todayInSchool();
  return (
    <div role="group" aria-label="Choose a day" className="flex flex-wrap items-center gap-2">
      <Button variant="secondary" aria-label="Previous day" onClick={() => onChange(addDays(date, -1))} className="px-3!">
        ‹
      </Button>
      <label htmlFor={id} className="sr-only">
        Date
      </label>
      <input
        id={id}
        type="date"
        value={date}
        max={today}
        onChange={(e) => {
          const next = e.target.value;
          if (isDateString(next) && next <= today) onChange(next);
        }}
        className="min-h-10 rounded-md border border-rule bg-white px-3 text-sm hover:border-muted"
      />
      <Button variant="secondary" aria-label="Next day" disabled={date >= today} onClick={() => onChange(addDays(date, 1))} className="px-3!">
        ›
      </Button>
      {date !== today ? (
        <Button variant="quiet" onClick={() => onChange(today)}>
          Today
        </Button>
      ) : null}
    </div>
  );
}

// URL ki ?date= (galat ho ya aane wali date ho to aaj)
export function useDayParam(): string {
  const params = useSearchParams();
  const raw = params.get("date");
  const today = todayInSchool();
  return isDateString(raw) && raw <= today ? raw : today;
}
