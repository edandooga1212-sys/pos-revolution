import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const query = req.nextUrl.searchParams.get("query");
  if (!query) return NextResponse.json({ error: "Missing query" }, { status: 400 });

  const accessKey = process.env.UNSPLASH_ACCESS_KEY;
  if (!accessKey) {
    return NextResponse.json({ error: "UNSPLASH_ACCESS_KEY not set" }, { status: 500 });
  }

  const searchQuery = `${query} food white background`;
  const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(searchQuery)}&per_page=9&orientation=landscape`;

  const res = await fetch(url, {
    headers: { Authorization: `Client-ID ${accessKey}` },
    next: { revalidate: 3600 },
  });

  if (!res.ok) {
    return NextResponse.json({ error: "Unsplash request failed" }, { status: 502 });
  }

  const data = await res.json();

  const images = (data.results ?? []).map((img: {
    id: string;
    urls: { regular: string; small: string; thumb: string };
    alt_description: string | null;
    user: { name: string };
  }) => ({
    id: img.id,
    thumb: img.urls.thumb,
    small: img.urls.small,
    regular: img.urls.regular,
    alt: img.alt_description ?? query,
    credit: img.user.name,
  }));

  return NextResponse.json({ images });
}
