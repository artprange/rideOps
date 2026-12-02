interface PasswordValidationResult {
  hasValidLength: boolean;
  hasUppercase: boolean;
  hasNumber: boolean;
  hasSymbol: boolean;
  passwordsMatch: boolean;
}

interface VerifyPasswordProps {
  id: string;
  passwordValidation: PasswordValidationResult;
}

export type { PasswordValidationResult, VerifyPasswordProps };
