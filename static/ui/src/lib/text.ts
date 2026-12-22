/** Some records repeat their key at the start of the summary. Show it once. */
export function summaryWithoutKey(key: string, summary: string): string {
  return summary.startsWith(`${key} `) ? summary.slice(key.length + 1) : summary;
}
