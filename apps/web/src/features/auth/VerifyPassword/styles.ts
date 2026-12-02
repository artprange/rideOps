const verifyPasswordStyles = {
  container: "text-sm leading-6",
  heading: "font-medium text-slate-700",
  list: "mt-2 grid gap-1",
  valid: "flex items-center gap-2 text-emerald-700",
  invalid: "flex items-center gap-2 text-slate-600",
  icon: "shrink-0",
  accessibleStatus: "sr-only",
} as const;

export { verifyPasswordStyles };
