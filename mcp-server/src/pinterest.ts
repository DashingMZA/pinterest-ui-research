// C:\Users\Admin\.gemini\antigravity\scratch\pinterest-ui-research\mcp-server\src\pinterest.ts
import type { PinItem, PinterestAuthState } from "./types.js";

const PINTEREST_API_BASE = "https://api.pinterest.com/v5";

interface PinterestApiPin {
  id: string;
  title?: string;
  description?: string;
  link?: string;
  dominant_color?: string;
  board_id?: string;
  media?: {
    images?: Record<string, { url?: string; width?: number; height?: number }>;
  };
}

function pickBestImage(
  images?: Record<string, { url?: string; width?: number; height?: number }>
): { url: string; width?: number; height?: number } {
  if (!images) return { url: "" };
  const preferredKeys = ["1200x", "originals", "600x", "564x", "400x300", "236x"];
  for (const key of preferredKeys) {
    const candidate = images[key];
    if (candidate?.url) {
      return { url: candidate.url, width: candidate.width, height: candidate.height };
    }
  }
  const first = Object.values(images).find((img) => img?.url);
  return { url: first?.url ?? "", width: first?.width, height: first?.height };
}

async function searchWithOAuthToken(
  token: string,
  query: string,
  limit: number
): Promise<PinItem[]> {
  const url = `${PINTEREST_API_BASE}/search/pins?query=${encodeURIComponent(query)}&page_size=${Math.min(limit, 50)}`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
  });

  if (!res.ok) {
    throw new Error(`Pinterest API v5 search failed (${res.status})`);
  }

  const data = (await res.json()) as { items?: PinterestApiPin[] };
  const items = data.items ?? [];

  return items
    .map((item) => {
      const img = pickBestImage(item.media?.images);
      return {
        id: String(item.id),
        title: item.title?.trim() || item.description?.slice(0, 72) || "Untitled UI pin",
        description: item.description?.trim() || "",
        imageUrl: img.url,
        sourceUrl: item.link || `https://www.pinterest.com/pin/${item.id}/`,
        author: "Pinterest",
        dominantColor: item.dominant_color || "#1c1c1e",
        width: img.width,
        height: img.height,
        tags: extractTags(query, item.title, item.description),
      } satisfies PinItem;
    })
    .filter((pin) => Boolean(pin.imageUrl));
}

const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

async function bootstrapPinterestSession(query: string): Promise<{ cookieHeader: string; csrfToken: string }> {
  const res = await fetch(
    `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(query)}`,
    {
      headers: {
        "User-Agent": BROWSER_UA,
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
      },
    }
  );
  const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  const pairs: string[] = [];
  let csrfToken = "";
  for (const raw of setCookies) {
    const first = raw.split(";")[0]?.trim();
    if (!first) continue;
    pairs.push(first);
    if (first.startsWith("csrftoken=")) {
      csrfToken = first.slice("csrftoken=".length);
    }
  }
  return { cookieHeader: pairs.join("; "), csrfToken };
}

async function searchPublicPinterest(
  query: string,
  limit: number,
  auth?: PinterestAuthState
): Promise<PinItem[]> {
  let cookieHeader = auth?.sessionCookie || "";
  let csrfToken = auth?.csrfToken || "";

  if (!cookieHeader || !csrfToken) {
    const boot = await bootstrapPinterestSession(query);
    if (!cookieHeader) cookieHeader = boot.cookieHeader;
    if (!csrfToken) csrfToken = boot.csrfToken;
  }

  const dataParam = JSON.stringify({
    options: {
      query,
      scope: "pins",
      page_size: Math.min(limit, 25),
    },
    context: {},
  });

  const endpoint = `https://www.pinterest.com/resource/BaseSearchResource/get/?source_url=${encodeURIComponent(
    `/search/pins/?q=${encodeURIComponent(query)}`
  )}&data=${encodeURIComponent(dataParam)}`;

  const res = await fetch(endpoint, {
    headers: {
      Accept: "application/json, text/javascript, */*; q=0.01",
      "X-Requested-With": "XMLHttpRequest",
      "X-Pinterest-AppState": "active",
      "X-Pinterest-PWS-Handler": "www/search/[scope].js",
      "X-CSRFToken": csrfToken,
      Referer: "https://www.pinterest.com/",
      Cookie: cookieHeader,
      "User-Agent": BROWSER_UA,
    },
  });

  if (!res.ok) {
    throw new Error(`Pinterest public resource returned ${res.status}`);
  }

  const json = (await res.json()) as {
    resource_response?: {
      data?: {
        results?: Array<{
          id?: string;
          title?: string;
          grid_title?: string;
          description?: string;
          dominant_color?: string;
          link?: string;
          pinner?: { full_name?: string; username?: string };
          board?: { name?: string };
          images?: Record<string, { url?: string; width?: number; height?: number }>;
        }>;
      };
    };
  };

  const results = json?.resource_response?.data?.results ?? [];
  const pins: PinItem[] = [];

  for (const row of results) {
    if (!row.id) continue;
    const img = pickBestImage(row.images);
    if (!img.url) continue;

    const title = row.grid_title?.trim() || row.title?.trim() || row.description?.slice(0, 68)?.trim() || "UI reference";
    pins.push({
      id: String(row.id),
      title,
      description: row.description?.trim() || "",
      imageUrl: img.url,
      sourceUrl: row.link || `https://www.pinterest.com/pin/${row.id}/`,
      author: row.pinner?.full_name || row.pinner?.username || "Pinterest creator",
      boardName: row.board?.name,
      dominantColor: row.dominant_color || "#232325",
      width: img.width,
      height: img.height,
      tags: extractTags(query, title, row.description),
    });

    if (pins.length >= limit) break;
  }

  return pins;
}

function extractTags(query: string, title?: string, description?: string): string[] {
  const combined = `${query} ${title ?? ""} ${description ?? ""}`.toLowerCase();
  const known = [
    "dashboard",
    "mobile",
    "dark ui",
    "light ui",
    "design system",
    "typography",
    "saas",
    "fintech",
    "landing",
    "sidebar",
    "analytics",
    "cards",
    "minimal",
    "editorial",
    "ios",
    "desktop",
  ];
  const matched = known.filter((tag) => combined.includes(tag));
  if (matched.length > 0) return matched.slice(0, 4);
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => word.length > 2)
    .slice(0, 3);
}

export async function searchPinterestUI(
  query: string,
  auth: PinterestAuthState,
  options: { category?: string; limit?: number } = {}
): Promise<{ pins: PinItem[]; source: "pinterest_api_v5" | "pinterest_public" }> {
  const limit = Math.max(1, Math.min(options.limit ?? 12, 30));
  const fullQuery = options.category && options.category !== "all"
    ? `${query} ${options.category} ui design`
    : query.toLowerCase().includes("ui") || query.toLowerCase().includes("interface")
      ? query
      : `${query} ui design`;

  const token = auth.accessToken || process.env.PINTEREST_ACCESS_TOKEN;

  if (token) {
    try {
      const pins = await searchWithOAuthToken(token, fullQuery, limit);
      if (pins.length > 0) {
        return { pins, source: "pinterest_api_v5" };
      }
    } catch {
      // Fall through to public resource search
    }
  }

  const pins = await searchPublicPinterest(fullQuery, limit, auth);
  return { pins, source: "pinterest_public" };
}

export async function fetchUserBoards(auth: PinterestAuthState): Promise<
  Array<{ id: string; name: string; description: string; pinCount: number; privacy: string }>
> {
  const token = auth.accessToken || process.env.PINTEREST_ACCESS_TOKEN;
  if (!token) {
    return [];
  }

  const res = await fetch(`${PINTEREST_API_BASE}/boards?page_size=25`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
  });

  if (!res.ok) {
    throw new Error(`Pinterest boards request failed (${res.status})`);
  }

  const data = (await res.json()) as {
    items?: Array<{
      id: string;
      name: string;
      description?: string;
      pin_count?: number;
      privacy?: string;
    }>;
  };

  return (data.items ?? []).map((b) => ({
    id: b.id,
    name: b.name,
    description: b.description ?? "",
    pinCount: b.pin_count ?? 0,
    privacy: b.privacy ?? "PUBLIC",
  }));
}
