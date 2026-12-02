import type { RegisterInput } from "../auth/auth";

interface RegisterFormValues extends RegisterInput {
  confirmPassword: string;
}

export type { RegisterFormValues };
