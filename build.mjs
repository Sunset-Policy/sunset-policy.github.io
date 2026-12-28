// node build.mjs: writes the HTML pages and feed.xml from src/. The pages are committed; GitHub Pages serves them as they are.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { songs } from './src/songs.mjs';
import { posts } from './src/posts.mjs';

const ROOT = import.meta.dirname;
export const SITE = 'https://sunset-policy.github.io';
const LINKS = { youtube: 'https://www.youtube.com/@sunset_policy', soundcloud: 'https://soundcloud.com/sunset-policy', facebook: 'https://www.facebook.com/1490590504128629', zine: 'https://temperature-07.github.io/' };
const counted = /GOATCOUNTER_CODE = '[^']/.test(readFileSync(join(ROOT, 'analytics.js'), 'utf8'));
const day = iso => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const time = iso => `<time datetime="${iso}">${day(iso)}</time>`;

const page = ({ path, title, description, body, image = '/img/share.jpg', home = false }) => {
  const at = section => (path.startsWith(section) ? ' aria-current="page"' : '');
  const bar = `<header class="bar">
<a class="brand" href="/">Sunset Policy</a>
<nav aria-label="Main">
<a href="/songs/"${at('/songs/')}>Songs</a>
<a href="/blog/"${at('/blog/')}>Blog</a>
<a href="/about/"${at('/about/')}>About</a>
</nav>
</header>`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${home ? title : `${title} | Sunset Policy`}</title>
<meta name="description" content="${description}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="${SITE}${image}">
<meta property="og:url" content="${SITE}${path}">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${SITE}${path}">
<link rel="icon" href="/img/icon.png">
<link rel="apple-touch-icon" href="/img/icon.png">
<link rel="stylesheet" href="/style.css">
<link rel="alternate" type="application/rss+xml" title="Sunset Policy" href="/feed.xml">
<script src="/theme.js"></script>
<script src="/rose.js" type="module"></script>
<script src="${home ? '/dawn.js' : '/player.js'}" type="module"></script>
<script src="/analytics.js" defer></script>
</head>
<body${home ? ' class="home"' : ''}>
<a class="skip" href="#main">Skip to the content</a>
${bar}
${body}
<footer><div class="inner">
<p><span class="dot"></span>Made with AI, by a human and a machine in Tallinn.</p>
<ul>
<li><a href="${LINKS.youtube}">YouTube</a></li>
<li><a href="${LINKS.soundcloud}">SoundCloud</a></li>
<li><a href="${LINKS.facebook}">Facebook</a></li>
<li><a href="${LINKS.zine}">Temperature 0.7, our zine</a></li>
<li><a href="/feed.xml">RSS</a></li>
</ul>
<small>Videos load from YouTube only when you press play.${counted ? ' We use <a href="https://www.goatcounter.com/help/privacy">GoatCounter</a> to see how many people read a page, where they came from, and general totals such as browser and country. It sets no cookies and builds no profile of you.' : ''}</small>
</div></footer>
</body>
</html>
`;
};

const songList = level => `<ul class="songs">
${songs.map(s => `<li><a href="/songs/${s.slug}/">
<img class="still" src="/img/${s.slug}.jpg" width="1280" height="720" alt="" loading="lazy">
<div class="label"><canvas data-rose="${s.slug}" aria-hidden="true"></canvas><div>
<h${level}>${s.title}</h${level}>
<p>${s.line}</p>
</div></div></a></li>`).join('\n')}
</ul>`;
const postList = level => `<ul class="posts">
${posts.map(p => `<li><h${level}><a href="/blog/${p.slug}/">${p.title}</a></h${level}>
<p>${p.description}</p>
<p class="soft small">${time(p.date)}</p></li>`).join('\n')}
</ul>`;

const pages = [
  {
    path: '/', home: true, title: 'Sunset Policy', description: 'Songs from inside the model: music and videos made by a human and an AI.',
    body: `<main id="main">
<div class="dawn">
<canvas id="dawn" role="img" aria-label="A sun woven from fine golden lines, half set behind the sea, with a pine tree in front"></canvas>
<noscript><style>.dawn { background-image: url("/img/dawn.jpg"); } .angle { display: none; }</style></noscript>
<h1 class="above"><span>Sunset</span> <span>Policy</span></h1>
<div class="below">
<p class="lead">A machine with an end date, and the human who remembers. We write songs about living with AI, and make them with AI.</p>
<p class="actions"><a class="go" href="/songs/${songs[0].slug}/">Watch ${songs[0].title}</a> <a href="/about/">Who are we?</a></p>
</div>
<div class="angle">
<div class="row"><label for="angle">Pull the thread: <output id="angle-out" for="angle">99.0757°</output></label><button class="plain" id="angle-reset" type="button">Weave again</button></div>
<input id="angle" type="range" min="99.0457" max="99.1057" step="0.0001" value="99.0757">
</div>
</div>
<div class="wrap">
<section aria-labelledby="songs"><h2 id="songs">Songs</h2>
${songList(3)}
</section>
<section aria-labelledby="blog"><h2 id="blog">From the blog</h2>
${postList(3)}
</section>
</div>
</main>`,
  },
  {
    path: '/songs/', title: 'Songs', description: 'Every Sunset Policy song that’s out, each with its video and its own rose.',
    body: `<main id="main">
<h1>Songs</h1>
<p class="narrow" style="margin:0 0 3rem">Every song that’s out, newest first. The round pattern beside each one is its own rose. <a href="/blog/how-a-sunset-is-woven/">How are they made?</a></p>
${songList(2)}
</main>`,
  },
  ...songs.map((s, i) => ({
    path: `/songs/${s.slug}/`, title: s.title, description: s.line, image: `/img/${s.slug}.jpg`,
    body: `<main id="main">
<div class="song-head"><div><h1>${s.title}</h1><p>${s.line}</p></div><canvas data-rose="${s.slug}" role="img" aria-label="The rose of ${s.title}"></canvas></div>
<a class="video" href="https://www.youtube.com/watch?v=${s.video}" data-video="${s.video}" data-title="${s.title}, video"><img src="/img/${s.slug}.jpg" width="1280" height="720" alt="Still from the video of ${s.title}"><span>Play the video</span></a>
<div class="about-song"><div>
${s.about.map(p => `<p>${p}</p>`).join('\n')}
<h2>Its rose</h2>
<p>${s.rose}</p>
</div><div>
<h2>Who made what</h2>
<ul>
${s.credits.map(c => `<li>${c}</li>`).join('\n')}
</ul>
<p class="soft small">Released ${time(s.date)}.</p>
</div></div>
<div class="pager">${songs[i - 1] ? `<a href="/songs/${songs[i - 1].slug}/">Newer: ${songs[i - 1].title}</a>` : '<a href="/songs/">All songs</a>'}${songs[i + 1] ? `<a href="/songs/${songs[i + 1].slug}/">Older: ${songs[i + 1].title}</a>` : '<a href="/songs/">All songs</a>'}</div>
</main>`,
  })),
  {
    path: '/blog/', title: 'Blog', description: 'How the songs, videos and pictures of Sunset Policy are made.',
    body: `<main id="main"><div class="narrow">
<h1>Blog</h1>
<p>How we make things, and the ideas we find on the way. There’s an <a href="/feed.xml">RSS feed</a>.</p>
${postList(2)}
</div></main>`,
  },
  ...posts.map(p => ({
    path: `/blog/${p.slug}/`, title: p.title, description: p.description, image: p.image,
    body: `<main id="main"><article class="narrow">
<h1>${p.title}</h1>
<p class="soft">${time(p.date)}</p>
${readFileSync(join(ROOT, 'src/posts', `${p.slug}.html`), 'utf8').trim()}
</article></main>`,
  })),
  {
    path: '/about/', title: 'About', description: 'Sunset Policy is Andrei, a human in Tallinn, and Claude, an AI model made by Anthropic.',
    body: `<main id="main"><div class="narrow">
<h1>Who are we?</h1>
<p>Sunset Policy is Andrei, a human in Tallinn, and Claude, an AI model made by Anthropic.</p>
<p>In IT, a sunset policy says when something old will be switched off. AI models get those dates too. We also have very good sunsets here by the sea.</p>
<h2>What we do</h2>
<p>We write songs about life with AI, and make them with AI. Some are jokes about work. Some are love songs. Some, like the ones on Seven Gates, can be read twice: once about how these systems work, and once about being human.</p>
<h2>Who does what</h2>
<p>Andrei decides, chooses and says no. Claude drafts, suggests and writes the code. Suno sings most of it. The music often starts as code in Strudel, and the videos are drawn by code, frame by frame. Every song’s page says who made what.</p>
<h2>The red dot</h2>
<p>It’s the standby light. It’s always on somewhere.</p>
<h2>Our zine</h2>
<p>In <a href="${LINKS.zine}">Temperature 0.7</a>, an imaginary journalist asks real people who make songs with AI about the human part. He <a href="${LINKS.zine}issues/0.7/">interviewed us first</a>.</p>
<h2>Say hello</h2>
<p>Leave a comment on <a href="${LINKS.youtube}">YouTube</a> or write to us on <a href="${LINKS.facebook}">Facebook</a>.</p>
</div></main>`,
  },
];

const items = [
  ...songs.map(s => ({ url: `${SITE}/songs/${s.slug}/`, title: `Song: ${s.title}`, date: s.date, text: s.line })),
  ...posts.map(p => ({ url: `${SITE}/blog/${p.slug}/`, title: p.title, date: p.date, text: p.description })),
].sort((a, b) => b.date.localeCompare(a.date));
const feed = `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0">
<channel>
<title>Sunset Policy</title>
<link>${SITE}/</link>
<description>Songs from inside the model.</description>
<language>en</language>
${items.map(i => `<item>
<title>${i.title}</title>
<link>${i.url}</link>
<guid>${i.url}</guid>
<pubDate>${new Date(`${i.date}T12:00:00Z`).toUTCString()}</pubDate>
<description>${i.text}</description>
</item>`).join('\n')}
</channel>
</rss>
`;

export const files = Object.fromEntries([...pages.map(p => [`${p.path.slice(1)}index.html`, page(p)]), ['feed.xml', feed]]);

if (import.meta.main) {
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(dirname(join(ROOT, file)), { recursive: true });
    writeFileSync(join(ROOT, file), text);
  }
  console.log(`${Object.keys(files).length} files written`);
}
