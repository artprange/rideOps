const verifyPasswordStyles = {
  container: "text-sm leading-6",
  heading: "font-medium text-foreground",
  list: "mt-2 grid gap-1",
  valid: "flex items-center gap-2 text-primary",
  invalid: "flex items-center gap-2 text-muted-foreground",
  icon: "shrink-0",
  accessibleStatus: "sr-only",
} as const;

export { verifyPasswordStyles };
