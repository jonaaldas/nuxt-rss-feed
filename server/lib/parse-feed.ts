import { createHash } from 'node:crypto';
import { load } from 'cheerio/slim';
import Parser from 'rss-parser';
import { RssFeedItemSchema } from '../../types/rss';

const parser = new Parser<
  { lastBuildDate?: string; pubDate?: string },
  {
    id?: string;
    author?: string;
    'content:encoded'?: string;
    'dc:creator'?: string;
    'rdf:about'?: string;
  }
>({
  defaultRSS: 2,
  xml2js: {
    // rss-parser calls toISOString on Atom dates before returning the entry.
    valueProcessors: [
      (value: string, name: string) =>
        (name === 'published' || name === 'updated') && !isoDate(value)
          ? ''
          : value,
    ],
  },
});

function text(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function isoDate(value: unknown) {
  const time = Date.parse(text(value));
  return Number.isFinite(time) ? new Date(time).toISOString() : '';
}

function webUrl(value: unknown, base?: string) {
  const raw = text(value);
  if (!raw) return '';
  try {
    const url = new URL(raw, base);
    return ['http:', 'https:'].includes(url.protocol) &&
      !url.username &&
      !url.password
      ? url.href
      : '';
  } catch {
    return '';
  }
}

// Resolve publisher-relative resources before rendering in the app's WebView.
// The reader still sanitizes the resulting HTML with DOMPurify.
function articleBody(html: string, base: string) {
  const $ = load(html, {}, false);
  $(
    'script, style, noscript, template, iframe, object, embed, base, link, meta',
  ).remove();
  $('[srcset]').removeAttr('srcset');
  for (const attr of ['href', 'src', 'poster']) {
    $('[' + attr + ']').each((_, node) => {
      const value = $(node).attr(attr);
      if (attr === 'href' && value?.startsWith('#')) return;
      $(node).attr(attr, webUrl(value, base) || null);
    });
  }
  const content = $.html().trim();
  $('p, div, br, li, h1, h2, h3, h4, h5, h6, blockquote, tr').after(' ');
  const plain = $.root().text().replace(/\s+/g, ' ').trim();
  return {
    content,
    plain,
    hasMedia: $('img[src], audio[src], video[src], source[src]').length > 0,
  };
}

export async function parseFeed(xml: string, url: string) {
  const feed = await parser.parseString(xml.trim());
  const site = webUrl(feed.link, url);
  const items = [];
  const seen = new Set<string>();

  for (const item of feed.items) {
    const id = text(item.guid) || text(item.id) || text(item['rdf:about']);
    const link = webUrl(item.link, url) || webUrl(id);
    const base = link || site || url;
    const summary = text(item.summary);
    const description = text(item.content);
    const encoded = text(item['content:encoded']);
    const primary = encoded || description || summary;
    const preview = summary || (encoded && description);
    const full = articleBody(primary, base);
    const short =
      preview && preview !== primary ? articleBody(preview, base) : full;
    const body = full.plain || full.hasMedia ? full : short;
    const snippet = short.plain || body.plain;
    const title = text(item.title);
    const media = webUrl(item.enclosure?.url, base);
    if (!title && !link && !snippet && !body.hasMedia && !media) continue;

    const date = isoDate(item.isoDate) || isoDate(item.pubDate);
    const guid =
      id ||
      link ||
      media ||
      createHash('sha256')
        .update(JSON.stringify([url, title, date, body.content]))
        .digest('hex');
    if (seen.has(guid)) continue;
    seen.add(guid);

    const length = Number(item.enclosure?.length);
    items.push(
      RssFeedItemSchema.parse({
        guid,
        link,
        title: title || snippet.slice(0, 100) || link || 'Untitled',
        creator:
          text(item['dc:creator']) || text(item.creator) || text(item.author),
        pubDate: date,
        isoDate: date,
        content: body.content,
        contentSnippet: snippet.slice(0, 320),
        enclosure: media
          ? {
              url: media,
              type: text(item.enclosure?.type),
              length: Number.isSafeInteger(length) && length > 0 ? length : 0,
            }
          : undefined,
      }),
    );
  }
  return {
    items,
    link: site,
    feedUrl: webUrl(feed.feedUrl, url) || url,
    title: text(feed.title) || new URL(url).hostname,
    lastBuildDate:
      isoDate(feed.lastBuildDate) ||
      isoDate(feed.pubDate) ||
      new Date().toISOString(),
  };
}
