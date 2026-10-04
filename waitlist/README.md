# Waitlist

Coming-soon section at `/wt`. Uses the landing page’s fonts, 960px maximum width, and gopher assets. No header or footer.

From the repository root:

```sh
bun run dev
bun run build
```

Open `/wt` on the dev server. The homepage stays at `/`.

Set `VITE_WAITLIST_ENDPOINT` in `web/.env.local` to enable email signup. The endpoint must accept a JSON POST `{ "email": "..." }`, allow the page’s origin, and return a successful HTTP status only after accepting the signup. Without an endpoint, the page links to `https://x.com/atharvaxdevs` for launch updates. Never place private keys in a `VITE_` variable.
