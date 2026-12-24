import fs from 'node:fs';
import path from 'node:path';
import type { RsbuildPlugin } from '@rsbuild/core';

// Link-preview crawlers don't run JavaScript, so each election needs its own HTML
// file with its own meta tags. serve.json maps /<tag> and /<tag>/... to it.
//
// Titles are repeated here because the election content imports images and JSX,
// which this build config can't load. elections.test.ts keeps the two in sync.
// Images are 1200x630 captures of each simulation's first-round tally, apart from
// the two that were made by hand.
export const electionPages: Record<
  string,
  { title: string; candidates: string; image: string; isSquare?: boolean }
> = {
  alaska22general: {
    title: 'Alaska 2022 US Representative General Election',
    candidates: 'Begich, Peltola, and Palin',
    image: 'social/alaska22general.png',
  },
  alaska22: {
    title: 'Alaska 2022 US Representative Special Election',
    candidates: 'Begich, Peltola, and Palin',
    image: 'social.png',
  },
  aspen09: {
    title: 'Aspen 2009 Council Election',
    candidates: 'Johnson, Torre, and Behrendt',
    image: 'social/aspen09.png',
  },
  burlington09: {
    title: 'Burlington 2009 Mayor Election',
    candidates: 'Montroll, Kiss, and Wright',
    image: 'social/burlington09.png',
  },
  minneapolis21: {
    title: 'Minneapolis 2021 Ward 2 City Council Election',
    candidates: 'Gordon, Worlobah, and Arab',
    image: 'social/minneapolis21.png',
  },
  moab21: {
    title: 'Moab 2021 City Council Election',
    candidates: 'Wojciechowski, Taylor, and Kovash',
    image: 'social/moab21.png',
  },
  nyc21: {
    title: 'New York City 2021 Democratic Mayor Election',
    candidates: 'Wiley, Adams, and Garcia',
    image: 'social/nyc21.png',
  },
  nyc25: {
    title: 'New York City 2025 Democratic Mayor Election',
    candidates: 'Lander, Mamdani, and Cuomo',
    image: 'nyc25.png',
    isSquare: true,
  },
  oakland22: {
    title: 'Oakland 2022 School Director Election',
    candidates: 'Manigo, Hutchinson, and Resnick',
    image: 'social/oakland22.png',
  },
  pierce08: {
    title: 'Pierce County WA 2008 County Executive Election',
    candidates: 'Goings, McCarthy, and Bunney',
    image: 'social/pierce08.png',
  },
  'san-francisco20': {
    title: 'San Francisco 2020 District 7 Board of Supervisors Election',
    candidates: 'Nguyen, Melgar, and Engardio',
    image: 'social/san-francisco20.png',
  },
};

export const renderElectionPage = (indexHtml: string, tag: string): string => {
  const { title, candidates, image, isSquare } = electionPages[tag];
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
  setMeta('og:image', `https://realrcv.equalvote.org/${image}`);
  setMeta('og:image:alt', `Simulation of the ${title} with ${candidates}`);
  if (isSquare) {
    setMeta('og:image:width', '800');
    setMeta('og:image:height', '800');
    // The large card would crop a square image.
    setMeta('twitter:card', 'summary');
  }
  return html;
};

// This replaces `serve -s`, whose catch-all rewrite sends every path to index.html
// before any other rule. serve applies rewrites repeatedly to their own output, so
// the patterns exclude dots to keep /<tag>.html from being rewritten again.
export const serveConfig = {
  cleanUrls: false,
  rewrites: [
    ...Object.keys(electionPages).flatMap((tag) => [
      { source: `/${tag}`, destination: `/${tag}.html` },
      { source: `/${tag}/:rest([^.]+)`, destination: `/${tag}.html` },
    ]),
    { source: '/', destination: '/index.html' },
    { source: '/:path([^.]+)', destination: '/index.html' },
  ],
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
      fs.writeFileSync(path.join(distPath, 'serve.json'), JSON.stringify(serveConfig, null, 2));
    });
  },
});
