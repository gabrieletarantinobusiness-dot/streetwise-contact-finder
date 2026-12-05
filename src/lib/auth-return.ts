/** Keep the hidden owner login and its preview destination through auth redirects. */
export function authReturnUrl(origin: string, pathname: string, search: string): string {
  const params = new URLSearchParams(search);
  const keepSearch = pathname === '/' && params.has('accesso');
  return `${origin}/${keepSearch ? search : ''}`;
}
