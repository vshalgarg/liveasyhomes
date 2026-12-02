/**
 * Absolute base URL for server-side calls to the Spring API.
 * Prefer API_URL (server-only). Falls back to NEXT_PUBLIC_API_URL.
 * Path-only values like "/liveasyhomes" are resolved against NEXT_PUBLIC_SITE_URL.
 */
function resolveServerApiBase() {
  const raw = String(
    process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"
  )
    .trim()
    .replace(/\/$/, "");

  if (/^https?:\/\//i.test(raw)) return raw;

  if (raw.startsWith("/")) {
    const site = String(process.env.NEXT_PUBLIC_SITE_URL || "")
      .trim()
      .replace(/\/$/, "");
    if (site) return `${site}${raw}`;
  }

  return "http://localhost:8080";
}

export const SERVER_API_BASE_URL = resolveServerApiBase();

export async function serverApiFetch(
  path,
  { method = "GET", body, headers = {} } = {}
) {
  const res = await fetch(`${SERVER_API_BASE_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });

  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  return { res, data };
}
