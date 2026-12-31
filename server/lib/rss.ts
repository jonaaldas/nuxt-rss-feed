import { ofetch } from 'ofetch';
import { parseFeed } from './parse-feed';

export const fetchRssFeed = async (url: string) => {
  let host = 'unknown host';
  let xml: string;
  try {
    const source = new URL(url);
    if (!['http:', 'https:'].includes(source.protocol)) throw new Error();
    host = source.host;
    xml = await ofetch(url, { responseType: 'text', timeout: 30000, retry: 2 });
  } catch {
    // Request errors can contain private subscription URLs.
    throw new Error(`Could not download feed from ${host}`);
  }

  try {
    return await parseFeed(xml, url);
  } catch {
    throw new Error(`Could not parse RSS or Atom feed from ${host}`);
  }
};
