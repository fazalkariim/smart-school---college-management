"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination } from "@/components/ui/Pagination";
import { SearchBox } from "@/components/ui/SearchBox";
import { EmptyNotice, ErrorNotice, RowsSkeleton } from "@/components/ui/States";
import { useAuth } from "@/lib/auth";
import { formatNumber } from "@/lib/format";
import { useAccounts } from "@/lib/queries";
import { useDebounced } from "@/lib/use-debounced";
import { ACCOUNT_LABEL, AddAccountForm, ManageAccount } from "./AccountForms";
import type { AccountRole } from "./AccountForms";
import { Notice } from "./Notice";

const TABS: AccountRole[] = ["TEACHER", "PARENT"];

export function PeopleView() {
  const { state } = useAuth();
  const schoolCode = state.status === "authenticated" ? (state.user.school?.code ?? null) : null;
  const [role, setRole] = useState<AccountRole>("TEACHER");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const [managedId, setManagedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const debounced = useDebounced(search.trim());
  const { data, error, isPending, isFetching, refetch } = useAccounts({ role, page, search: debounced });

  // Dialog hamesha taza row dikhaye: list refetch hone par naam / status badal sakta hai.
  const managed = data?.items.find((u) => u.id === managedId) ?? null;
  const label = ACCOUNT_LABEL[role];

  return (
    <>
      <PageHeader
        title="People"
        description="Teacher and parent accounts for your school. You create them here and share the first password yourself."
        actions={
          <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
            <SearchBox
              value={search}
              onChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
              placeholder="Search name or email"
            />
            <Button
              onClick={() => {
                setNotice(null);
                setAdding(true);
              }}
            >
              Add {label.one}
            </Button>
          </div>
        }
      />

      <div role="group" aria-label="Account type" className="mb-4 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={role === t}
            onClick={() => {
              setRole(t);
              setPage(1);
              setNotice(null);
            }}
            className={`min-h-9 rounded-full border px-4 text-sm font-semibold transition-colors ${
              role === t ? "border-brand bg-brand text-white" : "border-rule bg-sheet text-ink hover:bg-brand-wash"
            }`}
          >
            {ACCOUNT_LABEL[t].many}
          </button>
        ))}
      </div>

      <Notice message={notice} onDismiss={() => setNotice(null)} />

      {error && !data ? (
        <ErrorNotice what={label.many.toLowerCase()} error={error} onRetry={() => void refetch()} />
      ) : isPending ? (
        <RowsSkeleton />
      ) : data.items.length === 0 ? (
        <EmptyNotice>
          {debounced
            ? `No ${label.many.toLowerCase()} match this search.`
            : `No ${label.one} accounts yet. Use Add ${label.one} to create the first one.`}
        </EmptyNotice>
      ) : (
        <div className={isFetching ? "opacity-70 transition-opacity" : "transition-opacity"}>
          <p className="mb-2 text-sm text-muted">
            {formatNumber(data.total)} {data.total === 1 ? label.one : `${label.one}s`}
            {debounced ? " match" : ""}
          </p>
          <table className="w-full text-left">
            <thead>
              <tr className="border-b-2 border-ink/70 text-sm text-muted">
                <th scope="col" className="py-2 pr-4 font-semibold">Name</th>
                <th scope="col" className="py-2 pr-4 font-semibold">Access</th>
                <th scope="col" className="py-2 text-right font-semibold"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {data.items.map((u) => (
                <tr key={u.id}>
                  <td className="py-3.5 pr-4">
                    <p className="font-semibold">{u.fullName}</p>
                    <p className="break-all text-sm text-muted">{u.email}</p>
                  </td>
                  <td className="py-3.5 pr-4">
                    <Badge tone={u.isActive ? "good" : "warn"}>{u.isActive ? "Can sign in" : "Account off"}</Badge>
                  </td>
                  <td className="py-2 text-right">
                    <Button
                      variant="quiet"
                      onClick={() => {
                        setNotice(null);
                        setManagedId(u.id);
                      }}
                      aria-label={`Manage ${u.fullName}`}
                    >
                      Manage
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination page={data.page} limit={data.limit} total={data.total} onPage={setPage} />
        </div>
      )}

      <Dialog
        open={adding}
        onClose={() => setAdding(false)}
        title={`Add a ${label.one}`}
        description="They sign in with their email and the password you set here."
      >
        <AddAccountForm
          role={role}
          schoolCode={schoolCode}
          onCancel={() => setAdding(false)}
          onDone={(message) => {
            setAdding(false);
            setNotice(message);
          }}
        />
      </Dialog>

      <Dialog
        open={managedId !== null}
        onClose={() => setManagedId(null)}
        title={managed?.fullName ?? "Account"}
        description={managed ? managed.email : undefined}
      >
        {managed ? <ManageAccount key={managed.id} user={managed} onNotice={setNotice} /> : null}
      </Dialog>
    </>
  );
}
