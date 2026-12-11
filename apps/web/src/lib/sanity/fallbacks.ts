import type { CmsPage, CmsPost, SiteSettings } from './types';

export const fallbackSettings: SiteSettings = {
  siteName: 'Orpheo',
  tagline: 'Listen together',
  seoTitle: 'Orpheo — Listen together',
  seoDescription: 'Create a room, invite your people, and experience music in sync.',
  navLinks: [
    { label: 'Discover', href: '/rooms' },
    { label: 'Features', href: '/features' },
    { label: 'Blog', href: '/blog' },
    { label: 'About', href: '/about' },
  ],
  footerText: 'Made for the moments music brings us together.',
};

export const fallbackHome: CmsPage = {
  _id: 'fallback-home',
  title: 'Home',
  slug: 'home',
  eyebrow: 'A shared frequency',
  headline: 'The good stuff sounds better together.',
  intro: 'A listening room for the tracks you can’t keep to yourself. Bring your people, make a space, and set the tone for the next session.',
  primaryCta: { label: 'Start a listening room', href: '/register' },
  secondaryCta: { label: 'Explore the rooms', href: '/rooms' },
  highlights: [
    { label: 'Create', title: 'Make the room', body: 'Set the mood, choose who gets in, and give your session a name.' },
    { label: 'Connect', title: 'Bring your people', body: 'Share a private invite or leave the door open for new listeners.' },
    { label: 'Gather', title: 'Start the session', body: 'You host the space. Your people bring the music and the conversation.' },
  ],
  seoTitle: 'Orpheo — Listen together',
  seoDescription: 'Create a room, invite your people, and experience music in sync.',
};

const legalBody = (paragraphs: string[]) => paragraphs.map((text) => ({
  _type: 'block',
  style: 'normal',
  markDefs: [],
  children: [{ _type: 'span', text, marks: [] }],
}));

export const fallbackPages: Record<string, CmsPage> = {
  home: fallbackHome,
  about: {
    _id: 'fallback-about',
    title: 'About',
    slug: 'about',
    eyebrow: 'About Orpheo',
    headline: 'Built for listening, not scrolling.',
    intro: 'Orpheo is an artist-first space for synchronized listening rooms—private when you need them, open when you want company.',
    body: legalBody([
      'We focus on host-led sessions, clear invites, and playback that stays under the room’s control.',
      'Each listener plays provider-authorized audio on their own client. The platform coordinates timing and membership—not copyrighted media files.',
    ]),
    seoTitle: 'About — Orpheo',
    seoDescription: 'Why Orpheo exists and how collaborative listening works.',
  },
  features: {
    _id: 'fallback-features',
    title: 'Features',
    slug: 'features',
    eyebrow: 'Product',
    headline: 'Everything a listening room needs.',
    intro: 'Rooms, invites, host playback, shared queues, and live chat—kept calm and intentional.',
    highlights: [
      { label: 'Rooms', title: 'Public and private', body: 'Open discovery rooms or invitation-only sessions with capacity controls.' },
      { label: 'Sync', title: 'Host-led playback', body: 'The host sets the session; listeners stay aligned without media relay.' },
      { label: 'Catalog', title: 'Providers and uploads', body: 'Search licensed catalogs and bring rights-cleared uploads into the queue.' },
    ],
    primaryCta: { label: 'Create an account', href: '/register' },
    secondaryCta: { label: 'Browse rooms', href: '/rooms' },
    seoTitle: 'Features — Orpheo',
    seoDescription: 'Rooms, invites, synchronized listening, and music catalogs in Orpheo.',
  },
  privacy: {
    _id: 'fallback-privacy',
    title: 'Privacy',
    slug: 'privacy',
    eyebrow: 'Legal',
    headline: 'Privacy policy',
    intro: 'How Orpheo handles account and session data.',
    body: legalBody([
      'We store account credentials and session tokens needed to keep you signed in securely.',
      'Room activity and messages are associated with your membership so the product can function.',
      'Replace this fallback copy with your published policy in Sanity before production launch.',
    ]),
    seoTitle: 'Privacy — Orpheo',
    seoDescription: 'Orpheo privacy policy.',
  },
  terms: {
    _id: 'fallback-terms',
    title: 'Terms',
    slug: 'terms',
    eyebrow: 'Legal',
    headline: 'Terms of use',
    intro: 'Ground rules for using Orpheo.',
    body: legalBody([
      'You are responsible for the rights to any audio you upload or share in a room.',
      'Do not abuse invitations, harass other members, or attempt to bypass host controls.',
      'Replace this fallback copy with your published terms in Sanity before production launch.',
    ]),
    seoTitle: 'Terms — Orpheo',
    seoDescription: 'Orpheo terms of use.',
  },
};

export const fallbackPosts: CmsPost[] = [
  {
    _id: 'fallback-post-1',
    title: 'Why listening rooms still matter',
    slug: 'why-listening-rooms-still-matter',
    excerpt: 'Shared attention is rare online. A room gives music a place to land together.',
    publishedAt: '2026-01-15T12:00:00.000Z',
    body: legalBody([
      'Playlists are personal. Rooms are social. Orpheo is for the nights when you want both the track and the company.',
      'Publish real posts from Sanity Studio to replace this sample article.',
    ]),
    seoTitle: 'Why listening rooms still matter — Orpheo',
    seoDescription: 'A short note on collaborative listening.',
  },
];
