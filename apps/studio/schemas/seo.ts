import { defineField } from 'sanity';

export const seoFields = [
  defineField({ name: 'seoTitle', type: 'string', title: 'SEO title' }),
  defineField({ name: 'seoDescription', type: 'text', title: 'SEO description', rows: 3 }),
];
