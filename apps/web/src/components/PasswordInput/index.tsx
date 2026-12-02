import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

import { passwordInputStyles as styles } from "./styles";
import type { PasswordInputProps } from "./types";

function PasswordInput({
  id,
  visibilityLabel,
  disabled,
  ...inputProps
}: PasswordInputProps) {
  const [isVisible, setIsVisible] = useState(false);

  const toggleLabel = `${isVisible ? "Hide" : "Show"} ${visibilityLabel}`;

  return (
    <div className={styles.container}>
      <input
        {...inputProps}
        id={id}
        className={styles.input}
        type={isVisible ? "text" : "password"}
        disabled={disabled}
      />

      <button
        className={styles.toggle}
        type="button"
        aria-label={toggleLabel}
        aria-controls={id}
        title={toggleLabel}
        disabled={disabled}
        onClick={() => setIsVisible((previous) => !previous)}
      >
        {isVisible ? (
          <EyeOff size={20} aria-hidden="true" />
        ) : (
          <Eye size={20} aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

export { PasswordInput };
