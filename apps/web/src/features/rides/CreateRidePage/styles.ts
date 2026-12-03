const createRidePageStyles = {
  page: "mx-auto w-full max-w-xl px-4 py-8 sm:px-6",
  brand: "mb-4 text-sm font-bold tracking-widest text-primary uppercase",
  title: "text-2xl font-semibold tracking-tight",
  description: "mt-2 leading-6",
  fieldset: "grid min-w-0 gap-5",
  field: "grid min-w-0 gap-2",
  input: "h-11 text-base md:text-base",
  textarea: "min-h-28 text-base md:text-base",
  hint: "text-xs leading-5 text-muted-foreground",
  actions: "flex flex-wrap justify-end gap-3",
  button: "h-11",
  error: "mt-4",
  status: "sr-only",
} as const;

export { createRidePageStyles };
