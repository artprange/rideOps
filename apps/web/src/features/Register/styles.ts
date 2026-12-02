const registerPageStyles = {
  page: "grid min-h-svh place-items-center px-4 py-10",
  card: "w-full min-w-0 max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8",
  brand: "text-sm font-bold tracking-widest text-emerald-800 uppercase",
  title: "mt-6 text-3xl font-semibold tracking-tight text-slate-950",
  description: "mt-2 text-sm leading-6 text-slate-600",
  form: "mt-8",
  fieldset: "grid min-w-0 gap-3",
  label: "text-sm font-medium text-slate-800",
  input:
    "min-h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-950 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20 disabled:opacity-60",
  hint: "text-xs leading-5 text-slate-600",
  button:
    "mt-3 min-h-11 w-full cursor-pointer rounded-lg bg-emerald-800 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 disabled:cursor-wait disabled:opacity-60",
  error:
    "mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm wrap-anywhere text-red-800",
  success:
    "mt-6 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900",
  footer: "mt-6 text-sm text-slate-600",
  link: "font-semibold text-emerald-800 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800",
  status: "sr-only",
} as const;

export { registerPageStyles };
