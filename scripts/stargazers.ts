import { writeFile } from 'node:fs/promises';

// Draws the newest stargazers as round avatars. Images are inlined because GitHub
// does not load remote images inside an SVG shown in a README.
const out = process.argv[2];
if (!out) throw new Error('Usage: bun run scripts/stargazers.ts <out.svg>');
const repo = process.env.GITHUB_REPOSITORY ?? 'atharvamhaske/gofunc';
const token = process.env.GITHUB_TOKEN;
const limit = 160;
const size = 44;
const gap = 8;
const columns = 16;

const headers: Record<string, string> = {
  Accept: 'application/vnd.github.star+json',
  'User-Agent': 'gofunc-stargazers',
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
};
const stars: { user: { avatar_url: string } }[] = [];
for (let page = 1; ; page++) {
  const response = await fetch(
    `https://api.github.com/repos/${repo}/stargazers?per_page=100&page=${page}`,
    { headers },
  );
  if (!response.ok) throw new Error(`GitHub API returned ${response.status}`);
  const batch = await response.json();
  stars.push(...batch);
  if (batch.length < 100) break;
}

const avatars = await Promise.all(
  stars
    .reverse()
    .slice(0, limit)
    .map(async ({ user }) => {
      const response = await fetch(`${user.avatar_url}&s=64`);
      if (!response.ok) throw new Error(`Avatar returned ${response.status}`);
      const type = response.headers.get('content-type') ?? 'image/png';
      const data = Buffer.from(await response.arrayBuffer()).toString('base64');
      return `data:${type};base64,${data}`;
    }),
);

const step = size + gap;
const width = columns * step - gap;
const height = Math.ceil(avatars.length / columns) * step - gap;
const cells = avatars.map((href, index) => {
  const x = (index % columns) * step;
  const y = Math.floor(index / columns) * step;
  return `<g transform="translate(${x} ${y})"><image width="${size}" height="${size}" href="${href}" clip-path="url(#round)"/><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2 - 0.5}" fill="none" stroke="#0000001a"/></g>`;
});
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><clipPath id="round"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}"/></clipPath></defs>${cells.join('')}</svg>\n`;
await writeFile(out, svg);
console.log(`Drew ${avatars.length} of ${stars.length} stargazers`);
