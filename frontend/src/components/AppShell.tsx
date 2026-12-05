"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { ChangePasswordDialog } from "@/features/ChangePasswordDialog";
import { NAV, ROLE_LABEL, canOpen, homeFor } from "@/lib/roles";
import { confirmLeaveIfUnsaved } from "@/lib/unsaved";
import type { SessionUser } from "@/lib/types";
import { Button } from "./ui/Button";

function FullPageMessage({ children }: { children: ReactNode }) {
  return (
    <div role="status" className="grid min-h-screen place-items-center px-6 text-center text-muted">
      <p>{children}</p>
    </div>
  );
}

function Identity({ user }: { user: SessionUser }) {
  if (user.school) {
    return (
      <div className="min-w-0">
        <p className="font-display text-lg font-semibold leading-tight text-ink">{user.school.name}</p>
        <p className="figures mt-0.5 text-sm text-muted">{user.school.code}</p>
      </div>
    );
  }
  return (
    <div className="min-w-0">
      <p className="font-display text-lg font-semibold leading-tight text-ink">AB AYBIL EDU</p>
      <p className="mt-0.5 text-sm text-muted">All schools</p>
    </div>
  );
}

function NavLinks({ user, pathname, onNavigate }: { user: SessionUser; pathname: string; onNavigate?: () => void }) {
  return (
    <nav aria-label="Main">
      <ul className="flex flex-col gap-1">
        {NAV[user.role].map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={(e) => {
                  // Sheet par likha hua save na ho to pehle pooch lete hain
                  if (!confirmLeaveIfUnsaved()) {
                    e.preventDefault();
                    return;
                  }
                  onNavigate?.();
                }}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-10 items-center rounded-md px-3 text-sm font-semibold transition-colors ${
                  active ? "bg-brand text-white" : "text-ink hover:bg-brand-wash"
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function Account({ user }: { user: SessionUser }) {
  const { signOut } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [changing, setChanging] = useState(false);

  async function handleSignOut() {
    setBusy(true);
    await signOut();
    router.replace("/login");
  }

  return (
    <div className="border-t border-rule pt-4">
      <p className="truncate text-sm font-semibold text-ink">{user.fullName}</p>
      <p className="text-sm text-muted">{ROLE_LABEL[user.role]}</p>
      <Button variant="quiet" onClick={() => setChanging(true)} className="mt-2 w-full justify-start px-0!">
        Change password
      </Button>
      <Button variant="secondary" loading={busy} onClick={handleSignOut} className="mt-2 w-full">
        Sign out
      </Button>
      <ChangePasswordDialog open={changing} onClose={() => setChanging(false)} />
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { state } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (state.status === "anonymous") router.replace("/login");
    else if (state.status === "authenticated" && !canOpen(state.user.role, pathname)) {
      router.replace(homeFor(state.user.role));
    }
  }, [state, pathname, router]);

  if (state.status === "loading") return <FullPageMessage>Signing you in…</FullPageMessage>;
  if (state.status === "anonymous") return <FullPageMessage>Taking you to the sign-in page…</FullPageMessage>;
  const { user } = state;
  if (!canOpen(user.role, pathname)) return <FullPageMessage>One moment…</FullPageMessage>;

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="sticky top-0 hidden h-screen flex-col justify-between px-5 py-6 lg:flex">
        <div className="flex flex-col gap-8">
          <Identity user={user} />
          <NavLinks user={user} pathname={pathname} />
        </div>
        <Account user={user} />
      </aside>

      <div className="lg:py-4 lg:pr-4">
        <header className="border-b border-rule bg-paper px-4 py-3 lg:hidden">
          <div className="flex items-center justify-between gap-4">
            <Identity user={user} />
            <Button
              variant="secondary"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? "Close" : "Menu"}
            </Button>
          </div>
          {menuOpen ? (
            <div id="mobile-menu" className="mt-4 flex flex-col gap-5 pb-2">
              <NavLinks user={user} pathname={pathname} onNavigate={() => setMenuOpen(false)} />
              <Account user={user} />
            </div>
          ) : null}
        </header>

        <main className="register-page min-h-[calc(100dvh-2rem)] border-rule bg-sheet py-8 pr-4 md:pr-10 lg:rounded-lg lg:border">
          {children}
        </main>
      </div>
    </div>
  );
}
