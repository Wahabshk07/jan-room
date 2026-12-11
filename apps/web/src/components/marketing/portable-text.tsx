import { PortableText, type PortableTextComponents } from '@portabletext/react';
import { urlForImage } from '@/lib/sanity/image';

const components: PortableTextComponents = {
  block: {
    h2: ({ children }) => <h2 className="jr-display mt-10 text-3xl">{children}</h2>,
    h3: ({ children }) => <h3 className="mt-8 text-xl font-semibold">{children}</h3>,
    normal: ({ children }) => <p className="mt-4 max-w-2xl text-[15px] leading-7 text-muted-foreground">{children}</p>,
  },
  marks: {
    link: ({ children, value }) => (
      <a href={value?.href} className="font-medium text-primary underline-offset-4 hover:underline" rel="noreferrer">
        {children}
      </a>
    ),
  },
  types: {
    image: ({ value }) => {
      const src = value ? urlForImage(value)?.width(1200).height(675).url() : null;
      if (!src) return null;
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={value?.alt || ''} className="mt-8 w-full border border-border object-cover" />
      );
    },
  },
};

export function CmsPortableText({ value }: { value?: unknown[] | null }) {
  if (!value?.length) return null;
  return <PortableText value={value as never} components={components} />;
}
