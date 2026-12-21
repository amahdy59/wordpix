import React, { useState } from "react";
import { createPortal } from "react-dom";
import { z } from "zod";
import { supabase } from "../../lib/supabase/client";
import { migrateGuestToAccount } from "../../lib/persistence/sync";
import { User, X } from "lucide-react";
import { useModalA11y } from "../../app/shared/useModalA11y";
import { useI18n } from "../../app/context/I18nContext";
import { Button } from "../../app/shared/Button";
import { IconButton } from "../../app/shared/IconButton";

interface AuthModalProps {
  onClose: () => void;
}

type AuthState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "success"; message: string }
  | { status: "error"; message: string };

type AuthMode = "login" | "signup" | "reset";

const emailSchema = z.string().trim().email();
const passwordSchema = z.string().min(8);

export function AuthModal({ onClose }: AuthModalProps) {
  const { t } = useI18n();
  const containerRef = useModalA11y({ isOpen: true, onDismiss: onClose });

  const [syncUserId, setSyncUserId] = useState<string>();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<AuthMode>("login");
  const [state, setState] = useState<AuthState>({ status: "idle" });

  const isLogin = mode === "login";
  const isReset = mode === "reset";
  const isLoading = state.status === "submitting";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    const trimmedEmail = email.trim();
    if (!syncUserId) {
      if (!emailSchema.safeParse(trimmedEmail).success) {
        setState({ status: "error", message: t("auth.invalidEmail") });
        return;
      }
      if (!isReset && !passwordSchema.safeParse(password).success) {
        setState({ status: "error", message: t("auth.passwordTooShort") });
        return;
      }
    }

    setState({ status: "submitting" });

    try {
      if (isReset) {
        const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail);
        if (error) throw error;
        setState({
          status: "success",
          message: t("auth.resetEmailSuccess"),
        });
        return;
      }

      let authUserId = syncUserId;

      if (authUserId) {
        // Authentication already succeeded; retry only the migration.
      } else if (isLogin) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (error) throw error;
        authUserId = data.user?.id;
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
        });
        if (error) throw error;
        if (!data.session) {
          setState({
            status: "success",
            message: t("auth.confirmEmailSuccess"),
          });
          return;
        }
        authUserId = data.user?.id;
      }

      if (!authUserId) throw new Error(t("auth.noAccountReturned"));
      setSyncUserId(authUserId);
      await migrateGuestToAccount(authUserId);
      setState({ status: "success", message: t("auth.signedInSynced") });

      // Reload to re-initialize contexts and reflect the logged in state cleanly.
      window.location.reload();
      onClose();
    } catch (err) {
      if (err instanceof Error) {
        setState({ status: "error", message: err.message });
      } else {
        setState({ status: "error", message: t("auth.unknownError") });
      }
    }
  };

  const title = isReset
    ? t("auth.resetPasswordTitle")
    : isLogin
      ? t("auth.welcomeBack")
      : t("auth.createAccountTitle");

  const subtitle = isReset
    ? t("auth.resetPasswordSubtitle")
    : isLogin
      ? t("auth.signInSubtitle")
      : t("auth.signUpSubtitle");

  const submitLabel = isLoading
    ? t("auth.loading")
    : syncUserId
      ? t("auth.retrySync")
      : isReset
        ? t("auth.sendResetLink")
        : isLogin
          ? t("auth.signIn")
          : t("auth.createAccount");

  // Keep the dialog outside #root: useModalA11y marks #root inert while a
  // modal is open, so rendering inside it would make this visible form
  // impossible to click or focus in browsers that implement inert.
  return createPortal(
    <div
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isLoading) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4 motion-safe:animate-in motion-safe:fade-in duration-200"
    >
      <div
        ref={containerRef}
        tabIndex={-1}
        className="bg-background rounded-t-[28px] sm:rounded-2xl p-6 w-full max-w-md shadow-2xl border-t sm:border border-border relative max-h-[92dvh] overflow-y-auto pb-[calc(env(safe-area-inset-bottom)+1.5rem)] sm:pb-6 outline-none"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
      >
        <div
          className="sm:hidden w-10 h-1 bg-muted-foreground/30 rounded-full mx-auto -mt-2 mb-3 shrink-0"
          aria-hidden="true"
        />
        <IconButton
          icon={<X className="size-5" aria-hidden />}
          aria-label={t("auth.closeModal")}
          variant="outline"
          size="sm"
          onClick={onClose}
          className="absolute top-4 end-4 rounded-full"
        />
        <div className="mb-4 flex flex-col gap-2 sm:mb-6 sm:items-center">
          <div className="hidden p-3 bg-primary/10 text-primary rounded-full mb-2 sm:block">
            <User className="size-8" />
          </div>
          <h2
            id="auth-title"
            className="flex min-h-11 items-center pe-12 text-xl font-bold text-foreground sm:pe-0"
          >
            {title}
          </h2>
          <p className="text-sm text-muted-foreground sm:text-center">{subtitle}</p>
        </div>

        {state.status === "error" && (
          <div
            className="mb-4 p-3 bg-destructive/10 text-destructive text-sm rounded-lg"
            role="alert"
          >
            {state.message}
          </div>
        )}
        {state.status === "success" && (
          <div className="mb-4 p-3 bg-wp-green/10 text-wp-green text-sm rounded-lg" role="alert">
            {state.message}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1 text-foreground" htmlFor="email">
              {t("auth.email")}
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              className="min-h-11 w-full px-4 py-2 rounded-xl border border-border bg-background text-foreground focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading || !!syncUserId}
            />
          </div>
          {!isReset && (
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="block text-sm font-medium text-foreground" htmlFor="password">
                  {t("auth.password")}
                </label>
                {isLogin && (
                  <button
                    type="button"
                    className="text-xs text-primary font-medium hover:underline min-h-[44px] px-1 inline-flex items-center"
                    onClick={() => {
                      setMode("reset");
                      setState({ status: "idle" });
                    }}
                    disabled={isLoading || !!syncUserId}
                  >
                    {t("auth.forgotPassword")}
                  </button>
                )}
              </div>
              <input
                id="password"
                type="password"
                autoComplete={isLogin ? "current-password" : "new-password"}
                required
                minLength={8}
                className="min-h-11 w-full px-4 py-2 rounded-xl border border-border bg-background text-foreground focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading || !!syncUserId}
              />
            </div>
          )}

          <Button type="submit" loading={isLoading} disabled={isLoading} fullWidth size="md">
            {submitLabel}
          </Button>
        </form>

        <div className="mt-6 flex flex-col gap-3">
          {isReset ? (
            <button
              type="button"
              className="text-sm text-primary font-medium hover:underline min-h-[44px]"
              onClick={() => {
                setMode("login");
                setState({ status: "idle" });
              }}
              disabled={isLoading || !!syncUserId}
            >
              {t("auth.backToSignIn")}
            </button>
          ) : (
            <button
              type="button"
              className="text-sm text-primary font-medium hover:underline min-h-[44px]"
              onClick={() => {
                setMode(isLogin ? "signup" : "login");
                setState({ status: "idle" });
              }}
              disabled={isLoading || !!syncUserId}
            >
              {isLogin ? t("auth.switchToSignup") : t("auth.switchToLogin")}
            </button>
          )}

          <button
            type="button"
            className="text-sm text-muted-foreground font-medium hover:text-foreground transition-colors min-h-[44px]"
            onClick={onClose}
            disabled={isLoading}
          >
            {syncUserId ? t("auth.closeSyncPending") : t("auth.continueGuest")}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
