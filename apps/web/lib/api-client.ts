const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

export async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const url = path.startsWith('http')
    ? path
    : API_BASE_URL
    ? `${API_BASE_URL}${path}`
    : path; // allow relative fetch to Next route handlers during SSR

  const response = await fetch(url as string, init as any);
  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`);
  }
  return response.json() as Promise<T>;
}
