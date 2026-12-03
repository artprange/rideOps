const registerPageStyles = {
  page: "grid min-h-svh place-items-center px-4 py-10",
  card: "w-full min-w-0 max-w-md shadow-sm [--card-spacing:--spacing(6)] sm:[--card-spacing:--spacing(8)]",
  brand: "mb-4 text-sm font-bold tracking-widest text-primary uppercase",
  title: "text-3xl font-semibold tracking-tight",
  description: "mt-2 leading-6",
  fieldset: "grid min-w-0 gap-3",
  input: "h-11 text-base md:text-base",
  hint: "text-xs leading-5 text-muted-foreground",
  button: "mt-3 h-11 w-full",
  feedback: "mt-4",
  success:
    "border-primary/20 bg-primary/5 [&_[data-slot=alert-description]]:text-foreground",
  footer: "text-sm text-muted-foreground",
  link: "font-semibold text-primary underline underline-offset-4 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
  status: "sr-only",
} as const;

export { registerPageStyles };
