const loginPageStyles = {
  page: "grid min-h-svh place-items-center px-4 py-10",
  card: "w-full min-w-0 max-w-md shadow-sm [--card-spacing:--spacing(6)] sm:[--card-spacing:--spacing(8)]",
  brand: "mb-4 text-sm font-bold tracking-widest text-primary uppercase",
  title: "text-3xl font-semibold tracking-tight",
  description: "mt-2 leading-6",
  fieldset: "grid min-w-0 gap-5",
  field: "grid min-w-0 gap-2",
  input: "h-11 text-base md:text-base",
  button: "mt-1 h-11 w-full",
  feedback: "mt-4",
  footer: "flex-col items-start gap-3 text-sm text-muted-foreground",
  notice: "text-xs leading-5",
  link: "font-semibold text-primary underline underline-offset-4 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
  status: "sr-only",
} as const;

export { loginPageStyles };
