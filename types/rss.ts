import { z } from 'zod';
export type NavItem = {
  title: string;
  url: string;
  items?: NavItem[];
  isActive?: boolean;
  id: string;
};

export const RssFeedItemSchema = z.object({
  content: z.string(),
  contentEncoded: z.string().optional(),
  contentEncodedSnippet: z.string().optional(),
  'content:encoded': z.string().optional(),
  contentSnippet: z.string().optional(),
  creator: z.string(),
  dcCreator: z.string().optional(),
  enclosure: z
    .object({
      length: z
        .union([z.number(), z.string()])
        .transform((val) =>
          typeof val === 'string' ? parseInt(val, 10) || 0 : val,
        ),
      type: z.string(),
      url: z.string(),
    })
    .optional(),
  guid: z.string(),
  isoDate: z.string(),
  link: z.string(),
  pubDate: z.string(),
  title: z.string(),
});

export type RssFeedItem = z.infer<typeof RssFeedItemSchema>;
