# Playlist Tier List

Paste a Spotify playlist link and every song becomes a tile you can drag into S/A/B/C/D tiers. Tap a tile to hear the 30-second preview. Download your board as an image.

No Spotify API key needed. Playlist data comes from Spotify's public embed page.

## Run it

The site is plain HTML, CSS, and JS, plus one small server function that fetches the playlist (browsers can't fetch it directly).

Free hosting on Cloudflare Pages:

1. Fork or clone this repo.
2. In Cloudflare, go to Workers & Pages, create a Pages project, and connect this repo.
3. No build command. Output directory: `/` (the repo root).
4. Deploy. You get a free `*.pages.dev` address. The `functions/` folder is picked up automatically.

Your board saves in your browser's localStorage, so it is still there when you come back.

## Notes

- Playlists must be public.
- Very long playlists may be cut off by Spotify's embed limit (about 100 songs).
- Album art and previews are served by Spotify.

## License

MIT
