import { fetchRssFeed } from '../server/lib/rss';
import { expect, test } from 'bun:test';
import { parseFeed } from '../server/lib/parse-feed';
import { RssFeedItemSchema } from '../types/rss';

const url = 'https://example.org/news/feed.xml';
const rss = (
  items: string,
) => `<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/">
<channel><title>News &amp; Notes</title><link>https://example.org/</link>
<lastBuildDate>invalid</lastBuildDate>${items}</channel></rss>`;

test('full RSS body, preview, byline and links survive favorite validation', async () => {
  const feed = await parseFeed(
    rss(`<item>
    <guid isPermaLink="false">post-1</guid><title> One </title>
    <link>/posts/one</link><dc:creator>Ada</dc:creator>
    <pubDate>Fri, 10 May 2024 12:00:00 GMT</pubDate>
    <description><![CDATA[<p>Short &amp; sweet</p>]]></description>
    <content:encoded><![CDATA[<p>Full text</p><a href="two">Next</a><img src="/pic.jpg">]]></content:encoded>
  </item>`),
    url,
  );
  expect(feed.title).toBe('News & Notes');
  expect(Date.parse(feed.lastBuildDate)).toBeFinite();
  const item = RssFeedItemSchema.parse(
    JSON.parse(JSON.stringify(feed.items[0])),
  );
  expect(item).toMatchObject({
    guid: 'post-1',
    creator: 'Ada',
    title: 'One',
    link: 'https://example.org/posts/one',
    isoDate: '2024-05-10T12:00:00.000Z',
    contentSnippet: 'Short & sweet',
  });
  expect(item.content).toContain('<p>Full text</p>');
  expect(item.content).toContain('href="https://example.org/posts/two"');
  expect(item.content).toContain('src="https://example.org/pic.jpg"');
});

test('Atom handles invalid dates, summary-only entries and alternate links', async () => {
  const feed = await parseFeed(
    `<feed xmlns="http://www.w3.org/2005/Atom"><title>Posts</title>
    <entry><id>tag:post:1</id><author><name>Sam</name></author>
    <published>bad</published><updated>2025-02-01T00:00:00Z</updated>
    <link rel="self" href="/api/1"/><link rel="alternate" href="/posts/1"/>
    <summary type="html">&lt;p&gt;Summary only&lt;/p&gt;</summary></entry>
    <entry><id>post-two</id><updated>bad</updated><content type="html">&lt;b&gt;Body&lt;/b&gt;</content></entry>
  </feed>`,
    url,
  );
  expect(feed.items).toHaveLength(2);
  expect(feed.items[0]).toMatchObject({
    guid: 'tag:post:1',
    creator: 'Sam',
    link: 'https://example.org/posts/1',
    title: 'Summary only',
    content: '<p>Summary only</p>',
    isoDate: '2025-02-01T00:00:00.000Z',
  });
  expect(feed.items[1]).toMatchObject({ pubDate: '', contentSnippet: 'Body' });
});

test('missing IDs are stable, empty items are skipped and repeated IDs collapse', async () => {
  const xml =
    rss(`<item/><item><title>No link</title><pubDate>no date</pubDate></item>
    <item><link>next</link></item><item><link>next</link></item>`);
  const { items } = await parseFeed(xml, url);
  expect(items).toHaveLength(2);
  expect(items[0]?.guid).toBeTruthy();
  expect(items[0]?.guid).toBe((await parseFeed(xml, url)).items[0]?.guid);
  expect(items[1]?.guid).toBe('https://example.org/news/next');
});

test('encoded-only posts have readable bounded previews, never script text', async () => {
  const { items } = await parseFeed(
    rss(`<item><link>javascript:alert(1)</link>
    <content:encoded><![CDATA[<script>hidden</script><p>One</p><p>Two</p><a href="javascript:void(0)">${'x'.repeat(500)}</a>]]></content:encoded>
  </item>`),
    url,
  );
  expect(items[0]?.link).toBe('');
  expect(items[0]?.contentSnippet?.startsWith('One Two ')).toBe(true);
  expect(items[0]?.contentSnippet).toHaveLength(320);
  expect(items[0]?.content).not.toContain('javascript:');
});

test('incomplete RSS enclosures do not invalidate favorites', async () => {
  const feed = await parseFeed(
    rss('<item><enclosure url="/episode.mp3"/></item>'),
    url,
  );
  expect(feed.items[0]?.enclosure).toEqual({
    url: 'https://example.org/episode.mp3',
    length: 0,
    type: '',
  });
});

test('rejects non-feed HTML and broken XML', async () => {
  for (const xml of [
    '<html><body>Article</body></html>',
    '<rss><channel></rss>',
  ]) {
    await expect(parseFeed(xml, url)).rejects.toThrow();
  }
});

test('falls back to description when encoded content contains only markup', async () => {
  const { items } = await parseFeed(
    rss(`<item><description>Readable</description>
    <content:encoded><![CDATA[<div><br></div>]]></content:encoded></item>`),
    url,
  );
  expect(items[0]?.content).toBe('Readable');
});

test('one malformed feed does not poison subsequent parses', async () => {
  await expect(parseFeed('<rss><channel>', url)).rejects.toThrow();
  const { items } = await parseFeed(
    rss('<item><description>Next</description></item>'),
    url,
  );
  expect(items[0]?.contentSnippet).toBe('Next');
});

test('downloads XML and keeps private paths and tokens out of errors', async () => {
  const server = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch(request) {
      const path = new URL(request.url).pathname;
      if (path === '/feed')
        return new Response(rss('<item><title>Downloaded</title></item>'));
      return new Response('<html/>', {
        status: path === '/missing' ? 404 : 200,
      });
    },
  });
  try {
    const { items } = await fetchRssFeed(new URL('/feed', server.url).href);
    expect(items[0]?.title).toBe('Downloaded');
    for (const [path, reason] of [
      ['/missing', 'download feed'],
      ['/private', 'parse RSS or Atom feed'],
    ] as const) {
      await expect(
        fetchRssFeed(new URL(path + '?token=private', server.url).href),
      ).rejects.toThrow(
        new Error('Could not ' + reason + ' from ' + server.url.host),
      );
    }
  } finally {
    server.stop(true);
  }
});
