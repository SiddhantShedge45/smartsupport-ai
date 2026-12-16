"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LifeBuoy, LockKeyhole, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  isMockRole,
  loginMockUser,
  mockRoles,
  getMockRolePath,
  type MockRole,
} from "@/lib/mock/auth";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<MockRole>("user");
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const result = loginMockUser(email, password, role, remember);
    if (!result.success) {
      setError(result.error);
      return;
    }
    router.replace(getMockRolePath(result.user.role));
  }

  return (
    <main className="min-h-screen bg-slate-100 p-3 sm:p-6 lg:p-8">
      <div className="mx-auto grid min-h-[calc(100vh-1.5rem)] max-w-6xl overflow-hidden rounded-3xl border border-border bg-card shadow-xl sm:min-h-[calc(100vh-3rem)] lg:grid-cols-2">
        <section className="relative hidden overflow-hidden bg-blue-700 p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
          <div className="absolute -top-32 -right-32 size-96 rounded-full border border-white/10" />
          <div className="absolute right-10 bottom-20 size-72 rounded-full border border-white/10" />
          <div className="relative z-10 flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-white/15">
              <LifeBuoy className="size-6" />
            </span>
            <span className="text-lg font-semibold tracking-tight">
              SmartSupport AI
            </span>
          </div>
          <div className="relative z-10 max-w-lg">
            <p className="text-sm font-medium text-blue-100">
              The intelligence behind better support
            </p>
            <h1 className="mt-4 text-4xl leading-tight font-semibold tracking-tight xl:text-5xl">
              Help every team do their best work.
            </h1>
            <p className="mt-5 max-w-md text-base leading-7 text-blue-100">
              Bring people, tickets, and organizational insight together in one
              clear workspace.
            </p>
            <div className="mt-10 grid max-w-sm grid-cols-2 gap-3">
              <div className="rounded-xl border border-white/15 bg-white/10 p-4">
                <p className="text-2xl font-semibold">94.2%</p>
                <p className="mt-1 text-xs text-blue-100">SLA compliance</p>
              </div>
              <div className="rounded-xl border border-white/15 bg-white/10 p-4">
                <p className="text-2xl font-semibold">1,284</p>
                <p className="mt-1 text-xs text-blue-100">Tickets in view</p>
              </div>
            </div>
          </div>
          <p className="relative z-10 text-xs text-blue-100">
            Sample workspace · Mock sign-in
          </p>
        </section>

        <section className="flex items-center justify-center px-5 py-10 sm:px-10 lg:px-12 xl:px-16">
          <div className="w-full max-w-md">
            <div className="mb-9 flex items-center gap-3 lg:hidden">
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <LifeBuoy className="size-5" />
              </span>
              <span className="text-base font-semibold tracking-tight">
                SmartSupport AI
              </span>
            </div>
            <div>
              <p className="text-sm font-medium text-primary">
                Workspace access
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight">
                Welcome back
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Sign in to your support workspace. This preview uses mock
                authentication only.
              </p>
            </div>

            <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-medium"
                >
                  Email address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@company.com"
                    className="h-11 w-full rounded-lg border border-input bg-background pr-3 pl-10 text-sm outline-none transition focus-visible:ring-3 focus-visible:ring-ring/50"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-medium"
                >
                  Password
                </label>
                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="At least 6 characters"
                    className="h-11 w-full rounded-lg border border-input bg-background pr-11 pl-10 text-sm outline-none transition focus-visible:ring-3 focus-visible:ring-ring/50"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((current) => !current)}
                    className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="role"
                  className="mb-2 block text-sm font-medium"
                >
                  Sign in as
                </label>
                <select
                  id="role"
                  name="role"
                  value={role}
                  onChange={(event) => {
                    if (isMockRole(event.target.value)) {
                      setRole(event.target.value);
                    }
                  }}
                  className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {mockRoles.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-sm text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(event) => setRemember(event.target.checked)}
                    className="size-4 rounded border-input accent-primary focus-visible:ring-2 focus-visible:ring-ring"
                  />
                  Remember me
                </label>
                <a
                  href="#forgot-password"
                  onClick={(event) => {
                    event.preventDefault();
                    setNotice(
                      "Password recovery is not available in this mock sign-in.",
                    );
                  }}
                  className="text-sm font-medium text-primary hover:underline"
                >
                  Forgot password?
                </a>
              </div>

              {error ? (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                >
                  {error}
                </p>
              ) : null}
              {notice ? (
                <p
                  role="status"
                  className="rounded-lg border border-border bg-muted px-3 py-2 text-sm text-muted-foreground"
                >
                  {notice}
                </p>
              ) : null}

              <Button type="submit" className="h-11 w-full text-sm">
                Login
              </Button>
            </form>

            <p className="mt-6 text-center text-xs leading-5 text-muted-foreground">
              Demo access: enter any valid email and a password with at least 6
              characters, then select a role.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
