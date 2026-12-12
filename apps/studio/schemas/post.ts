import { defineField, defineType } from 'sanity';
import { seoFields } from './seo';

export const post = defineType({
  name: 'post',
  title: 'Blog post',
  type: 'document',
  fields: [
    defineField({ name: 'title', type: 'string', validation: (rule) => rule.required() }),
    defineField({
      name: 'slug',
      type: 'slug',
      options: { source: 'title', maxLength: 96 },
      validation: (rule) => rule.required(),
    }),
    defineField({ name: 'excerpt', type: 'text', rows: 3 }),
    defineField({ name: 'coverImage', type: 'image', options: { hotspot: true } }),
    defineField({ name: 'publishedAt', type: 'datetime' }),
    defineField({
      name: 'contentPillar',
      title: 'Content pillar',
      type: 'string',
      options: {
        list: [
          { title: 'Discover Pakistan', value: 'discover-pakistan' },
          { title: 'Behind the Track', value: 'behind-the-track' },
          { title: 'Orpheo Sessions', value: 'orpheo-sessions' },
          { title: 'Artist Stories', value: 'artist-stories' },
          { title: 'New Music Radar', value: 'new-music-radar' },
          { title: 'Inside the Industry', value: 'inside-the-industry' },
        ],
        layout: 'radio',
      },
    }),
    defineField({
      name: 'paidDisclosure',
      title: 'Paid / sponsored disclosure',
      type: 'boolean',
      description: 'Enable when the piece includes paid placement. Body must also state the disclosure clearly.',
      initialValue: false,
    }),
    defineField({
      name: 'body',
      type: 'array',
      of: [{ type: 'block' }, { type: 'image', options: { hotspot: true } }],
    }),
    ...seoFields,
  ],
  orderings: [{ title: 'Published', name: 'publishedAtDesc', by: [{ field: 'publishedAt', direction: 'desc' }] }],
});
