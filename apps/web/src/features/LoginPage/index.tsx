import { useState } from "react";
import type { FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useRouter } from "@tanstack/react-router";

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
      await navigate({ to: AppRoutes.HOME, replace: true });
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
      <section className={styles.card} aria-labelledby="login-title">
        <p className={styles.brand}>RideOps</p>

        <h1 id="login-title" className={styles.title}>
          Welcome back
        </h1>

        <p className={styles.description}>
          Sign in to your private cycling journal.
        </p>

        <form className={styles.form} onSubmit={handleSubmit}>
          <fieldset
            className={styles.fieldset}
            disabled={loginMutation.isPending}
          >
            <legend className="sr-only">Login details</legend>

            <label className={styles.label} htmlFor="email">
              Email
            </label>
            <input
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

            <label className={styles.label} htmlFor="password">
              Password
            </label>
            <input
              className={styles.input}
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              maxLength={128}
              value={values.password}
              onChange={(event) => {
                const password = event.target.value;
                setValues((previous) => ({ ...previous, password }));
              }}
              required
            />

            <button className={styles.button} type="submit">
              {loginMutation.isPending ? "Signing in…" : "Sign in"}
            </button>
          </fieldset>

          {loginMutation.isError && (
            <p className={styles.error} role="alert">
              {loginMutation.error.message}
            </p>
          )}

          <p className="sr-only" role="status">
            {loginMutation.isPending ? "Signing in. Please wait." : ""}
          </p>
        </form>

        <p className={styles.notice}>
          New to RideOps?{" "}
          <Link className={styles.link} to={AppRoutes.REGISTER}>
            Create an account
          </Link>
        </p>

        <p className={styles.notice}>
          RideOps uses an essential cookie to keep you signed in.
        </p>
      </section>
    </main>
  );
}

export { LoginPage };
