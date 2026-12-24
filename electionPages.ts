import fs from 'node:fs';
import path from 'node:path';
import type { RsbuildPlugin } from '@rsbuild/core';

// GitHub Pages serves <tag>.html at /<tag>. Without such a file, /<tag> falls
// through to 404.html, whose redirect works for people but not for link-preview
// crawlers, which see a 404 status.
//
// Titles are repeated here because the election content imports images and JSX,
// which this build config can't load. elections.test.ts keeps the two in sync.
export const electionPages: Record<string, { title: string; squareImage?: { file: string; alt: string } }> = {
  alaska22general: { title: 'Alaska 2022 US Representative General Election' },
  alaska22: { title: 'Alaska 2022 US Representative Special Election' },
  aspen09: { title: 'Aspen 2009 Council Election' },
  burlington09: { title: 'Burlington 2009 Mayor Election' },
  minneapolis21: { title: 'Minneapolis 2021 Ward 2 City Council Election' },
  moab21: { title: 'Moab 2021 City Council Election' },
  nyc21: { title: 'New York City 2021 Democratic Mayor Election' },
  nyc25: {
    title: 'New York City 2025 Democratic Mayor Election',
    squareImage: {
      file: 'nyc25.png',
      alt: 'Simulation of the 2025 New York City Democratic mayoral primary with Lander, Mamdani, and Cuomo',
    },
  },
  oakland22: { title: 'Oakland 2022 School Director Election' },
  pierce08: { title: 'Pierce County WA 2008 County Executive Election' },
  'san-francisco20': { title: 'San Francisco 2020 District 7 Board of Supervisors Election' },
};

export const renderElectionPage = (indexHtml: string, tag: string): string => {
  const { title, squareImage } = electionPages[tag];
  let html = indexHtml;

  const replace = (pattern: RegExp, value: string) => {
    // Fail the build rather than silently ship a page with the generic tags.
    if (!pattern.test(html)) throw new Error(`${tag}.html: no match for ${pattern}`);
    html = html.replace(pattern, (_match, before, after) => before + value + after);
  };
  const setMeta = (key: string, value: string) =>
    replace(new RegExp(`(<meta\\s+(?:name|property)="${key}"\\s+content=")[^"]*(")`), value);

  const description = `Explore an interactive simulation of the ${title} and see how ranked choice voting (RCV) played out.`;
  replace(/(<title>)[^<]*(<\/title>)/, `${title} | Real World RCV`);
  setMeta('description', description);
  setMeta('og:title', title);
  setMeta('og:description', description);
  if (squareImage) {
    setMeta('og:image', `https://realrcv.equal.vote/${squareImage.file}`);
    setMeta('og:image:width', '800');
    setMeta('og:image:height', '800');
    setMeta('og:image:alt', squareImage.alt);
    // The large card would crop a square image.
    setMeta('twitter:card', 'summary');
  }
  return html;
};

export const pluginElectionPages = (): RsbuildPlugin => ({
  name: 'election-pages',
  setup(api) {
    api.onAfterBuild(() => {
      const { distPath } = api.context;
      const indexHtml = fs.readFileSync(path.join(distPath, 'index.html'), 'utf8');
      Object.keys(electionPages).forEach((tag) =>
        fs.writeFileSync(path.join(distPath, `${tag}.html`), renderElectionPage(indexHtml, tag)),
      );
    });
  },
});
