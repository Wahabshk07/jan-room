import { defineField, defineType } from 'sanity';
import { seoFields } from './seo';

export const siteSettings = defineType({
  name: 'siteSettings',
  title: 'Site settings',
  type: 'document',
  fields: [
    defineField({ name: 'siteName', type: 'string', validation: (rule) => rule.required() }),
    defineField({ name: 'tagline', type: 'string' }),
    defineField({
      name: 'navLinks',
      type: 'array',
      of: [{
        type: 'object',
        fields: [
          defineField({ name: 'label', type: 'string', validation: (rule) => rule.required() }),
          defineField({ name: 'href', type: 'string', validation: (rule) => rule.required() }),
        ],
      }],
    }),
    defineField({ name: 'footerText', type: 'string' }),
    ...seoFields,
  ],
});
