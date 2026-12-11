import { createImageUrlBuilder } from '@sanity/image-url';

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || '';
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production';
const builder = projectId ? createImageUrlBuilder({ projectId, dataset }) : null;

export function urlForImage(source: Parameters<NonNullable<typeof builder>['image']>[0]) {
  return builder?.image(source);
}
