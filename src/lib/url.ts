export function withBase(path: string, base: string = import.meta.env.BASE_URL ?? '/'): string {
  const cleanBase = base.replace(/\/+$/, '');
  const cleanPath = path.replace(/^\/+/, '');
  if (!cleanPath) return cleanBase ? `${cleanBase}/` : '/';
  return `${cleanBase}/${cleanPath}`;
}
