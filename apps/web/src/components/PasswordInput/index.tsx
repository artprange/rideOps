import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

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
      <Input
        {...inputProps}
        id={id}
        className={styles.input}
        type={isVisible ? "text" : "password"}
        disabled={disabled}
      />

      <Button
        variant="ghost"
        size="icon"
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
      </Button>
    </div>
  );
}

export { PasswordInput };
