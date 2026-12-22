// Cloudflare Pages Function: GET /api/playlist?url=<spotify playlist link>
// Reads the public Spotify embed page (no API key needed) and returns the track list as JSON.

export async function onRequestGet({ request }) {
  const url = new URL(request.url).searchParams.get("url") || "";
  const match = url.match(/playlist[/:]([A-Za-z0-9]+)/);
  if (!match) {
    return json({ error: "That doesn't look like a Spotify playlist link." }, 400);
  }

  const res = await fetch(`https://open.spotify.com/embed/playlist/${match[1]}`, {
    headers: { "User-Agent": "Mozilla/5.0" },
  });
  if (!res.ok) {
    return json({ error: "Spotify wouldn't load that playlist. Is it public?" }, 404);
  }

  const html = await res.text();
  const data = extractNextData(html);
  const entity = data?.props?.pageProps?.state?.data?.entity;
  if (!entity?.trackList?.length) {
    return json({ error: "No songs found. The playlist might be private or empty." }, 404);
  }

  const songs = entity.trackList.map((t) => ({
    id: (t.uri || "").split(":").pop(),
    title: t.title,
    artist: t.subtitle || "",
    art: t.coverArt?.sources?.[0]?.url || entity.coverArt?.sources?.[0]?.url || "",
    preview: t.audioPreview?.url || "",
  }));

  return json({ name: entity.title || "Playlist", songs });
}

function extractNextData(html) {
  const match = html.match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s);
  if (!match) return null;
  try {
    return JSON.parse(match[1]);
  } catch {
    return null;
  }
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
