import { useState } from "react";
import type { FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useRouter } from "@tanstack/react-router";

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
import { PasswordInput } from "@/components/PasswordInput";

import { loginPageStyles as styles } from "./styles";
import type { LoginFormValues } from "./types";
import { login, sessionQueryOptions } from "../auth/auth";
import { AppRoutes } from "../../constants/routes";

function LoginPage() {
  const [values, setValues] = useState<LoginFormValues>({
    email: "",
    password: "",
  });

  const queryClient = useQueryClient();
  const router = useRouter();
  const navigate = useNavigate();

  const loginMutation = useMutation({
    mutationFn: login,
    gcTime: 0,
    onSuccess: async (user) => {
      setValues((previous) => ({ ...previous, password: "" }));

      await queryClient.cancelQueries();
      queryClient.removeQueries();
      queryClient.setQueryData(sessionQueryOptions.queryKey, user);

      await router.invalidate();
      await navigate({
        to: AppRoutes.RIDES,
        search: { page: 1 },
        replace: true,
      });
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loginMutation.isPending) {
      return;
    }

    loginMutation.mutate(values);
  }

  return (
    <main className={styles.page}>
      <Card className={styles.card} role="region" aria-labelledby="login-title">
        <CardHeader>
          <p className={styles.brand}>RideOps</p>
          <CardTitle>
            <h1 id="login-title" className={styles.title}>
              Welcome back
            </h1>
          </CardTitle>
          <CardDescription className={styles.description}>
            Sign in to your private cycling journal.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit}>
            <fieldset
              className={styles.fieldset}
              disabled={loginMutation.isPending}
            >
              <legend className={styles.status}>Login details</legend>

              <div className={styles.field}>
                <Label htmlFor="email">Email</Label>
                <Input
                  className={styles.input}
                  id="email"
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
              </div>

              <div className={styles.field}>
                <Label htmlFor="password">Password</Label>
                <PasswordInput
                  id="password"
                  name="password"
                  visibilityLabel="password"
                  autoComplete="current-password"
                  maxLength={128}
                  value={values.password}
                  disabled={loginMutation.isPending}
                  onChange={(event) => {
                    const password = event.target.value;
                    setValues((previous) => ({ ...previous, password }));
                  }}
                  required
                />
              </div>

              <Button
                className={styles.button}
                type="submit"
                disabled={loginMutation.isPending}
              >
                {loginMutation.isPending ? "Signing in…" : "Sign in"}
              </Button>
            </fieldset>

            {loginMutation.isError && (
              <Alert className={styles.feedback} variant="destructive">
                <AlertDescription>
                  {loginMutation.error.message}
                </AlertDescription>
              </Alert>
            )}

            <p className={styles.status} role="status">
              {loginMutation.isPending ? "Signing in. Please wait." : ""}
            </p>
          </form>
        </CardContent>

        <CardFooter className={styles.footer}>
          <p>
            New to RideOps?{" "}
            <Link className={styles.link} to={AppRoutes.REGISTER}>
              Create an account
            </Link>
          </p>
          <p className={styles.notice}>
            RideOps uses an essential cookie to keep you signed in.
          </p>
        </CardFooter>
      </Card>
    </main>
  );
}

export { LoginPage };
