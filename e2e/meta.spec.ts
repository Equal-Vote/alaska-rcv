import { test, expect } from '@playwright/test';
import { electionPages } from '../electionPages';

// Uses `request`, not a page: link-preview crawlers read the raw HTML without
// running JavaScript, so that is what has to be right.
const HOME_TITLE = '<title>Real World RCV: Ranked Choice Voting Case Studies</title>';

for (const [tag, { title }] of Object.entries(electionPages)) {
  test(`${tag} is served with its own title`, async ({ request }) => {
    for (const path of [`/${tag}`, `/${tag}/`, `/${tag}/overview`]) {
      const response = await request.get(path);
      expect(response.status(), path).toBe(200);
      expect(await response.text(), path).toContain(`<title>${title} | Real World RCV</title>`);
    }
  });
}

test('other paths fall back to the home page', async ({ request }) => {
  for (const path of ['/', '/unknown', '/unknown/deeper']) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    expect(await response.text(), path).toContain(HOME_TITLE);
  }
});

test('every election has its own preview image', async ({ request }) => {
  const images = Object.values(electionPages).map(({ image }) => image);
  expect(new Set(images).size).toBe(images.length);

  for (const [tag, { image }] of Object.entries(electionPages)) {
    const html = await (await request.get(`/${tag}`)).text();
    expect(html, tag).toContain(`content="https://realrcv.equalvote.org/${image}"`);
    expect((await request.get(`/${image}`)).headers()['content-type'], image).toBe('image/png');
  }
});
