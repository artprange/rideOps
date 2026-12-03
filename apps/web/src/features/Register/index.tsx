import { useState } from "react";
import type { FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { PasswordInput } from "../../components/PasswordInput";
import { AppRoutes } from "../../constants/routes";
import { register } from "../auth/auth";
import { VerifyPassword } from "../auth/VerifyPassword";
import type { PasswordValidationResult } from "../auth/VerifyPassword/types";
import { registerPageStyles as styles } from "./styles";
import type { RegisterFormValues } from "./types";

function RegisterPage() {
  const [values, setValues] = useState<RegisterFormValues>(() => ({
    email: "",
    password: "",
    confirmPassword: "",
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
  }));

  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);

  const passwordValidation = {
    hasValidLength:
      [...values.password].length >= 8 && [...values.password].length <= 15,
    hasUppercase: /[A-Z]/.test(values.password),
    hasNumber: /[0-9]/.test(values.password),
    hasSymbol: /[\p{P}\p{S}]/u.test(values.password),
    passwordsMatch:
      values.password.length > 0 && values.password === values.confirmPassword,
  } satisfies PasswordValidationResult;

  const passwordIsValid = Object.values(passwordValidation).every(Boolean);

  const confirmationIsInvalid =
    values.confirmPassword.length > 0 && !passwordValidation.passwordsMatch;

  const registerMutation = useMutation({
    mutationFn: register,
    retry: false,
    gcTime: 0,
    onSuccess: () => {
      setValues((previous) => ({
        ...previous,
        password: "",
        confirmPassword: "",
      }));
      setHasAttemptedSubmit(false);
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (registerMutation.isPending || registerMutation.isSuccess) {
      return;
    }

    setHasAttemptedSubmit(true);

    if (!passwordIsValid) {
      return;
    }

    registerMutation.mutate({
      email: values.email.trim(),
      password: values.password,
      timezone: values.timezone.trim(),
    });
  }

  return (
    <main className={styles.page}>
      <Card
        className={styles.card}
        role="region"
        aria-labelledby="register-title"
      >
        <CardHeader>
          <p className={styles.brand}>RideOps</p>

          <CardTitle>
            <h1 id="register-title" className={styles.title}>
              Create your account
            </h1>
          </CardTitle>

          <CardDescription className={styles.description}>
            Start your private cycling journal.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {registerMutation.isSuccess ? (
            <Alert className={styles.success} role="status">
              <AlertDescription>
                Your account is ready. Sign in with your email and password.
              </AlertDescription>
            </Alert>
          ) : (
            <form onSubmit={handleSubmit}>
              <fieldset
                className={styles.fieldset}
                disabled={registerMutation.isPending}
              >
                <legend className={styles.status}>Registration details</legend>

                <Label htmlFor="register-email">Email</Label>
                <Input
                  className={styles.input}
                  id="register-email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  maxLength={254}
                  value={values.email}
                  onChange={(event) => {
                    const email = event.target.value;
                    setValues((previous) => ({ ...previous, email }));
                  }}
                  required
                />

                <Label htmlFor="register-password">Password</Label>
                <PasswordInput
                  id="register-password"
                  name="password"
                  visibilityLabel="password"
                  autoComplete="new-password"
                  autoCapitalize="none"
                  spellCheck={false}
                  minLength={8}
                  maxLength={15}
                  pattern={String.raw`(?=.*[A-Z])(?=.*[0-9])(?=.*[\p{P}\p{S}]).{8,15}`}
                  aria-describedby="password-requirements"
                  value={values.password}
                  disabled={registerMutation.isPending}
                  onChange={(event) => {
                    const password = event.target.value;
                    setValues((previous) => ({ ...previous, password }));
                  }}
                  required
                />

                <Label htmlFor="register-confirm-password">
                  Confirm password
                </Label>
                <PasswordInput
                  id="register-confirm-password"
                  name="confirmPassword"
                  visibilityLabel="password confirmation"
                  autoComplete="new-password"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={15}
                  aria-describedby="password-requirements"
                  aria-invalid={confirmationIsInvalid}
                  value={values.confirmPassword}
                  disabled={registerMutation.isPending}
                  onChange={(event) => {
                    const confirmPassword = event.target.value;
                    setValues((previous) => ({
                      ...previous,
                      confirmPassword,
                    }));
                  }}
                  required
                />

                <VerifyPassword
                  id="password-requirements"
                  passwordValidation={passwordValidation}
                />

                <Label htmlFor="register-timezone">Timezone</Label>
                <Input
                  className={styles.input}
                  id="register-timezone"
                  name="timezone"
                  type="text"
                  autoCapitalize="none"
                  spellCheck={false}
                  aria-describedby="timezone-hint"
                  value={values.timezone}
                  onChange={(event) => {
                    const timezone = event.target.value;
                    setValues((previous) => ({ ...previous, timezone }));
                  }}
                  required
                />
                <p id="timezone-hint" className={styles.hint}>
                  Detected from your browser. For example: America/Sao_Paulo.
                </p>

                <Button
                  className={styles.button}
                  type="submit"
                  disabled={registerMutation.isPending}
                >
                  {registerMutation.isPending
                    ? "Creating account…"
                    : "Create account"}
                </Button>
              </fieldset>

              {hasAttemptedSubmit && !passwordIsValid && (
                <Alert className={styles.feedback} variant="destructive">
                  <AlertDescription>
                    Meet all password requirements and make sure both passwords
                    match.
                  </AlertDescription>
                </Alert>
              )}

              {registerMutation.isError && (
                <Alert className={styles.feedback} variant="destructive">
                  <AlertDescription>
                    {registerMutation.error.message}
                  </AlertDescription>
                </Alert>
              )}

              <p className={styles.status} role="status">
                {registerMutation.isPending
                  ? "Creating your account. Please wait."
                  : ""}
              </p>
            </form>
          )}
        </CardContent>
        <CardFooter className={styles.footer}>
          <p>
            {registerMutation.isSuccess
              ? "Ready to ride? "
              : "Already have an account? "}
            <Link className={styles.link} to={AppRoutes.LOGIN}>
              Sign in
            </Link>
          </p>
        </CardFooter>
      </Card>
    </main>
  );
}

export { RegisterPage };
