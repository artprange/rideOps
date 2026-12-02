const passwordInputStyles = {
  container: "relative min-w-0",
  input:
    "min-h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white py-2 pr-12 pl-3 text-base text-slate-950 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20 disabled:opacity-60",
  toggle:
    "absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-slate-600 hover:text-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 disabled:cursor-not-allowed disabled:opacity-60",
} as const;

export { passwordInputStyles };
