declare module 'cloudflare:workers' {
  export const env: Env & Readonly<Record<string, unknown>>;
}
