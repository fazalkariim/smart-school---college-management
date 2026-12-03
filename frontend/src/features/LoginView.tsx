"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { homeFor } from "@/lib/roles";
import { Wordmark } from "@/components/Wordmark";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

function messageFor(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 429) return "Too many sign-in attempts. Wait a minute, then try again.";
    if (error.status === 401 && /not active/i.test(error.message)) {
      return "This school’s account is not active. Contact AB AYBIL EDU.";
    }
    if (error.status === 401) return "The school code, email or password is incorrect.";
    return error.message;
  }
  return "Can’t reach the server. Check your connection and try again.";
}

export function LoginView() {
  const { state, signIn } = useAuth();
  const router = useRouter();
  const [schoolCode, setSchoolCode] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (state.status === "authenticated") router.replace(homeFor(state.user.role));
  }, [state, router]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);

    const errors: { email?: string; password?: string } = {};
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) errors.email = "Enter a valid email address.";
    if (password.length < 8) errors.password = "Passwords have at least 8 characters.";
    setFieldErrors(errors);
    if (errors.email || errors.password) return;

    setBusy(true);
    try {
      const user = await signIn({ schoolCode: schoolCode.trim(), email: email.trim(), password });
      router.replace(homeFor(user.role));
    } catch (err) {
      setFormError(messageFor(err));
      setBusy(false);
    }
  }

  if (state.status !== "anonymous") {
    return (
      <div role="status" className="grid min-h-screen place-items-center text-muted">
        <p>Signing you in…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[5fr_6fr]">
      <section className="ruled-paper relative hidden overflow-hidden bg-brand-deep text-white lg:block">
        <div className="relative z-10 flex h-full flex-col justify-between py-14 pr-12 pl-28">
          <Wordmark className="text-2xl" />
          <div className="max-w-sm">
            <p className="font-display text-4xl leading-tight font-semibold tracking-tight">
              Your school’s register, kept in one place.
            </p>
            <p className="mt-5 text-lg text-white/80">
              Admissions, classes and parents’ access, with every school’s records kept separate from the rest.
            </p>
          </div>
          <p className="text-sm text-white/70">Built for schools in Pakistan.</p>
        </div>
      </section>

      <main className="flex min-h-screen items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <Wordmark className="mb-10 block text-xl text-brand lg:hidden" />
          <h1 className="font-display text-3xl font-semibold tracking-tight">Sign in</h1>
          <p className="mt-2 text-muted">Use the account your school gave you.</p>

          <form onSubmit={onSubmit} noValidate className="mt-8 flex flex-col gap-5">
            <Field
              label="School code"
              name="schoolCode"
              value={schoolCode}
              onChange={(e) => setSchoolCode(e.target.value)}
              placeholder="SCH-0001"
              autoComplete="organization"
              autoCapitalize="characters"
              spellCheck={false}
              hint="Leave this empty if you manage the whole platform."
            />
            <Field
              label="Email"
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              error={fieldErrors.email}
            />
            <Field
              label="Password"
              name="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              error={fieldErrors.password}
            />

            {formError ? (
              <p role="alert" className="rounded-md border border-margin/40 bg-margin-wash px-3 py-2.5 text-sm font-medium text-margin">
                {formError}
              </p>
            ) : null}

            <Button type="submit" loading={busy} className="min-h-11">
              Sign in
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
}
