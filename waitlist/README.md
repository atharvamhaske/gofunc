# Waitlist

Standalone coming-soon page. Reuses the landing page’s fonts, 960px frame, footer, and gopher assets.

From the repository root:

```sh
bunx vite --config waitlist/vite.config.ts
bunx tsc -p waitlist/tsconfig.json
bunx vite build --config waitlist/vite.config.ts
```

Preview at `http://127.0.0.1:5174`. Output: `waitlist/dist`.

Set `VITE_WAITLIST_ENDPOINT` in `waitlist/.env.local` to enable email signup. The endpoint must accept a JSON POST `{ "email": "..." }`, allow the page’s origin, and return a successful HTTP status only after accepting the signup. Without an endpoint, the page links to GitHub releases for launch updates. Never place private keys in a `VITE_` variable.
