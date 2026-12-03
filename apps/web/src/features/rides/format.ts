function formatDuration(seconds: number | null): string {
  if (seconds === null) {
    return "Not available";
  }

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;

  return `${hours}h ${minutes}m ${remainder}s`;
}

export { formatDuration };
