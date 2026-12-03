const ridesPageStyles = {
  page: "mx-auto w-full max-w-5xl px-4 py-8 sm:px-6",
  brand: "text-sm font-bold tracking-widest text-primary uppercase",
  title: "mt-4 text-3xl font-semibold tracking-tight",
  description: "mt-2 text-sm leading-6 text-muted-foreground",
  state: "mt-6",
  stateContent: "text-sm leading-6 text-muted-foreground",
  list: "mt-6 grid gap-4",
  card: "min-w-0",
  cardTitle: "min-w-0",
  cardActions: "flex items-center gap-1",
  editButton: "h-11 w-11",
  rideTitle: "wrap-anywhere text-lg font-semibold",
  metrics: "grid grid-cols-1 gap-4 sm:grid-cols-3",
  metricLabel: "text-xs font-medium text-muted-foreground",
  metricValue: "mt-1 text-sm font-semibold",
  pagination: "mt-6 flex flex-wrap items-center justify-between gap-3",
  button: "h-11",
  retry: "mt-4",
  pageNumber: "text-sm text-muted-foreground",
  header: "flex flex-wrap items-start justify-between gap-4",
  rideLink:
    "rounded-sm hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
} as const;

export { ridesPageStyles };
