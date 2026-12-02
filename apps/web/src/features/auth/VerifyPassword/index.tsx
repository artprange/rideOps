import { Check, X } from "lucide-react";

import { verifyPasswordStyles as styles } from "./styles";
import type { PasswordValidationResult, VerifyPasswordProps } from "./types";

const passwordRequirements = [
  {
    key: "hasValidLength",
    label: "Between 8 and 15 characters",
  },
  {
    key: "hasUppercase",
    label: "At least one uppercase letter",
  },
  {
    key: "hasNumber",
    label: "At least one number",
  },
  {
    key: "hasSymbol",
    label: "At least one special character",
  },
  {
    key: "passwordsMatch",
    label: "Passwords match",
  },
] as const satisfies ReadonlyArray<{
  key: keyof PasswordValidationResult;
  label: string;
}>;

function VerifyPassword({ id, passwordValidation }: VerifyPasswordProps) {
  return (
    <div id={id} className={styles.container}>
      <p className={styles.heading}>Password requirements</p>

      <ul className={styles.list} aria-live="polite" aria-atomic="false">
        {passwordRequirements.map(({ key, label }) => {
          const isValid = passwordValidation[key];

          return (
            <li key={key} className={isValid ? styles.valid : styles.invalid}>
              {isValid ? (
                <Check size={16} className={styles.icon} aria-hidden="true" />
              ) : (
                <X size={16} className={styles.icon} aria-hidden="true" />
              )}

              <span>
                <span className={styles.accessibleStatus}>
                  {isValid ? "Met: " : "Not met: "}
                </span>
                {label}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export { VerifyPassword };
