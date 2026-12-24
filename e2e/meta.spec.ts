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

test('the preview images are served', async ({ request }) => {
  for (const path of ['/social.png', '/nyc25.png']) {
    expect((await request.get(path)).headers()['content-type'], path).toBe('image/png');
  }
});
