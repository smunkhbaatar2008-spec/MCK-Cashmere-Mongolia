"use client";

import { EyeIcon, EyeOffIcon } from "lucide-react";
import { useActionState, useState } from "react";

import { type AuthState, login, register } from "@/app/(site)/account/actions";
import type { AuthField } from "@/lib/customers/schema";
import { cn } from "@/lib/utils";

const inputCls =
  "h-12 w-full border border-border bg-night px-4 text-base text-snow placeholder:text-cloud/35 transition-colors focus:border-ember focus:outline-none aria-[invalid=true]:border-tone-error-line";

type Mode = "login" | "register";

/** Нэвтрэх / бүртгүүлэх самбар. */
export function AuthPanel({ disabledReason }: { disabledReason?: string }) {
  const [mode, setMode] = useState<Mode>("login");

  return (
    <div className="border border-border bg-night-2/40 p-5 sm:p-8">
      <div
        role="tablist"
        aria-label="Нэвтрэх эсвэл бүртгүүлэх"
        className="mb-8 grid grid-cols-2 border-b border-border"
      >
        {(
          [
            ["login", "Нэвтрэх"],
            ["register", "Бүртгүүлэх"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`tab-${id}`}
            aria-selected={mode === id}
            aria-controls={`panel-${id}`}
            onClick={() => setMode(id)}
            className={cn(
              "-mb-px h-12 border-b-2 text-sm font-semibold transition-colors",
              mode === id
                ? "border-ember text-snow"
                : "border-transparent text-cloud/60 hover:text-snow",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {disabledReason && (
        <p
          role="alert"
          className="mb-6 border border-tone-warn/40 bg-tone-warn/10 p-3 text-sm text-snow"
        >
          {disabledReason}
        </p>
      )}

      {/* key — горим солиход маягтын төлөв цэвэрлэгдэнэ */}
      {mode === "login" ? (
        <LoginForm key="login" />
      ) : (
        <RegisterForm key="register" />
      )}
    </div>
  );
}

function useField(state: AuthState, prefix: string) {
  const e = state.fieldErrors ?? {};
  return (id: AuthField) => ({
    id: `${prefix}-${id}`,
    name: id,
    "aria-invalid": e[id] ? true : undefined,
    "aria-describedby": e[id] ? `${prefix}-${id}-error` : undefined,
  });
}

function Field({
  htmlFor,
  label,
  hint,
  error,
  errorId,
  children,
}: {
  htmlFor: string;
  label: string;
  hint?: string;
  error?: string;
  errorId: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={htmlFor}
        className="mb-2 flex items-baseline justify-between text-sm text-cloud"
      >
        {label}
        {hint && <span className="text-xs text-cloud/45">{hint}</span>}
      </label>
      {children}
      {error && (
        <p id={errorId} className="mt-2 text-sm text-tone-error">
          {error}
        </p>
      )}
    </div>
  );
}

function PasswordInput(props: React.ComponentProps<"input">) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        {...props}
        type={show ? "text" : "password"}
        className={cn(inputCls, "pr-12")}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Нууц үгийг нуух" : "Нууц үгийг харах"}
        aria-pressed={show}
        aria-controls={props.id}
        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-cloud/60 hover:text-snow"
      >
        {show ? (
          <EyeOffIcon aria-hidden className="size-4" />
        ) : (
          <EyeIcon aria-hidden className="size-4" />
        )}
      </button>
    </div>
  );
}

function Submit({
  pending,
  children,
}: {
  pending: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="h-12 w-full bg-ember text-sm font-semibold text-night transition-colors hover:bg-ember-strong disabled:opacity-60"
    >
      {pending ? "Түр хүлээнэ үү…" : children}
    </button>
  );
}

function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="border-l-2 border-tone-error-line pl-3 text-sm text-tone-error"
    >
      {message}
    </p>
  );
}

function LoginForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(
    login,
    {},
  );
  const f = useField(state, "l");
  const e = state.fieldErrors ?? {};
  return (
    <form
      id="panel-login"
      role="tabpanel"
      aria-labelledby="tab-login"
      action={action}
      noValidate
      className="grid gap-5"
    >
      <Field
        htmlFor="l-phone"
        label="Утасны дугаар"
        error={e.phone}
        errorId="l-phone-error"
      >
        <input
          {...f("phone")}
          type="tel"
          inputMode="tel"
          autoComplete="username"
          defaultValue={state.values?.phone}
          className={inputCls}
        />
      </Field>
      <Field
        htmlFor="l-password"
        label="Нууц үг"
        error={e.password}
        errorId="l-password-error"
      >
        <PasswordInput {...f("password")} autoComplete="current-password" />
      </Field>
      <FormError message={state.error} />
      <Submit pending={pending}>Нэвтрэх</Submit>
    </form>
  );
}

function RegisterForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(
    register,
    {},
  );
  const f = useField(state, "r");
  const e = state.fieldErrors ?? {};
  const v = state.values ?? {};
  return (
    <form
      id="panel-register"
      role="tabpanel"
      aria-labelledby="tab-register"
      action={action}
      noValidate
      className="grid gap-5"
    >
      {/* Ботын урхи — хүнд харагдахгүй */}
      <input
        type="text"
        name="company"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden
        className="hidden"
      />
      <Field htmlFor="r-name" label="Нэр" error={e.name} errorId="r-name-error">
        <input
          {...f("name")}
          autoComplete="name"
          defaultValue={v.name}
          className={inputCls}
        />
      </Field>
      <Field
        htmlFor="r-phone"
        label="Утасны дугаар"
        hint="нэвтрэх нэр"
        error={e.phone}
        errorId="r-phone-error"
      >
        <input
          {...f("phone")}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          defaultValue={v.phone}
          className={inputCls}
        />
      </Field>
      <Field
        htmlFor="r-email"
        label="Имэйл"
        hint="заавал биш"
        error={e.email}
        errorId="r-email-error"
      >
        <input
          {...f("email")}
          type="email"
          autoComplete="email"
          defaultValue={v.email}
          className={inputCls}
        />
      </Field>
      <Field
        htmlFor="r-password"
        label="Нууц үг"
        hint="8+ тэмдэгт"
        error={e.password}
        errorId="r-password-error"
      >
        <PasswordInput {...f("password")} autoComplete="new-password" />
      </Field>
      <Field
        htmlFor="r-confirm"
        label="Нууц үг давтах"
        error={e.confirm}
        errorId="r-confirm-error"
      >
        <PasswordInput {...f("confirm")} autoComplete="new-password" />
      </Field>
      <FormError message={state.error} />
      <Submit pending={pending}>Бүртгүүлэх</Submit>
    </form>
  );
}
