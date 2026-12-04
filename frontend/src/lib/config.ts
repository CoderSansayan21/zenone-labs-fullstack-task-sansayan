const rawApiUrl = process.env.NEXT_PUBLIC_API_URL?.trim();

if (!rawApiUrl) {
  throw new Error("NEXT_PUBLIC_API_URL is not set");
}

export const API_URL = rawApiUrl.replace(/\/+$/, "");
