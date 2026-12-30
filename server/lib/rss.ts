import { ofetch } from 'ofetch';
import Parser from 'rss-parser';

const parser = new Parser();

const safeHost = (url: string) => {
  try {
    return new URL(url).host;
  } catch {
    return '<invalid url>';
  }
};
export const fetchRssFeed = async (url: string) => {
  try {
    const response = await ofetch(url, {
      responseType: 'text',
      timeout: 30000,
      retry: 2,
    });

    if (!response || typeof response !== 'string') {
      throw new Error('Invalid RSS feed response');
    }

    const result = await parser.parseString(response);

    return {
      items: result.items || [],
      link: result.link || '',
      feedUrl: result.feedUrl || url,
      title: result.title || '',
      lastBuildDate: result.lastBuildDate || new Date().toISOString(),
    };
  } catch (error: any) {
    // Log only the host: private feed URLs often carry access tokens in the
    // path or query string, and those must never end up in logs.
    console.error(
      `Failed to fetch RSS feed from ${safeHost(url)}:`,
      error.message,
    );

    if (
      error.message?.includes('Unexpected close tag') ||
      error.message?.includes('XML')
    ) {
      throw new Error(`Invalid XML format in RSS feed: ${url}`);
    }

    if (
      error.message?.includes('timeout') ||
      error.message?.includes('ETIMEDOUT')
    ) {
      throw new Error(`Connection timeout while fetching RSS feed: ${url}`);
    }

    throw new Error(
      `Failed to fetch RSS feed from ${url}: ${error.message || error}`,
    );
  }
};
