export function FILE(s: string): boolean {
  return !URL(s) && /\.json$/.test(s)
}

export function JS(s: string): boolean {
  return !URL(s) && /\.c?js$/.test(s)
}

export function URL(s: string): boolean {
  return /^(http|https):/.test(s)
}
