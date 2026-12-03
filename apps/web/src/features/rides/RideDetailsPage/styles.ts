const rideDetailsPageStyles = {
  page: "mx-auto w-full max-w-3xl px-4 py-8 sm:px-6",
  navigation: "mb-6 flex flex-wrap items-center justify-between gap-3",
  button: "h-11",
  title: "wrap-anywhere text-2xl font-semibold tracking-tight",
  description: "mt-2 leading-6",
  content: "grid gap-6",
  metrics: "grid grid-cols-1 gap-4 sm:grid-cols-3",
  metricLabel: "text-sm text-muted-foreground",
  metricValue: "mt-1 font-semibold",
  sectionTitle: "mb-2 text-base font-semibold",
  notes: "whitespace-pre-wrap wrap-anywhere text-sm leading-6",
  muted: "text-sm leading-6 text-muted-foreground",
  retry: "mt-4",
  actions: "flex flex-wrap items-center gap-3",
} as const;

export { rideDetailsPageStyles };
