import { useEffect, useState } from 'react';
import { Film, Layers } from 'lucide-react';
import { extractInstagramHandle } from '../../lib/contactLinks';

export interface InstagramSectionProps {
  feedUrl?: string;
  instagramProfileUrl: string;
  postLimit?: 6 | 12;
}

type InstagramMediaType = 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM';

interface InstagramPost {
  id: string;
  permalink: string;
  mediaUrl: string;
  mediaType: InstagramMediaType;
  caption: string;
  timestamp: string;
  artworkKey?: ArtworkKey;
}

type ArtworkKey =
  | 'gavel-dais'
  | 'placard-raised'
  | 'diplomatic-resolution'
  | 'auditorium-semicircle'
  | 'gmunc-blazer-crest'
  | 'ganesha-arch';

const CURATED_POSTS: InstagramPost[] = [
  {
    id: 'curated-worldmun',
    permalink: '',
    mediaUrl: '',
    mediaType: 'CAROUSEL_ALBUM',
    caption:
      'Closing remarks from our delegation at Harvard WorldMUN after four days of committee debate in DISEC and ECOSOC.',
    timestamp: '',
    artworkKey: 'gavel-dais'
  },
  {
    id: 'curated-weekly-training',
    permalink: '',
    mediaUrl: '',
    mediaType: 'VIDEO',
    caption:
      'Bi-weekly council simulation at Ganesha Campus approaching MUN conferences, focusing on moderated caucus strategy and rapid policy framing.',
    timestamp: '',
    artworkKey: 'placard-raised'
  },
  {
    id: 'curated-resolution-clinic',
    permalink: '',
    mediaUrl: '',
    mediaType: 'IMAGE',
    caption:
      'Position paper and operative clause clinic with ITB delegates preparing for the upcoming national circuit.',
    timestamp: '',
    artworkKey: 'diplomatic-resolution'
  },
  {
    id: 'curated-indomun',
    permalink: '',
    mediaUrl: '',
    mediaType: 'CAROUSEL_ALBUM',
    caption:
      'GMUNC ITB delegates representing France in the Security Council during Indonesia MUN committee sessions.',
    timestamp: '',
    artworkKey: 'auditorium-semicircle'
  },
  {
    id: 'curated-cabinet-jacket',
    permalink: '',
    mediaUrl: '',
    mediaType: 'IMAGE',
    caption:
      'Inaugurated GMUNC ITB members wearing the midnight navy half-zip across Ganesha Campus and conference floors.',
    timestamp: '',
    artworkKey: 'gmunc-blazer-crest'
  },
  {
    id: 'curated-sanctuary-night',
    permalink: '',
    mediaUrl: '',
    mediaType: 'VIDEO',
    caption:
      'Bridging orientation workshop welcoming prospective ITB members across engineering, science, art, and business after OHU ITB.',
    timestamp: '',
    artworkKey: 'ganesha-arch'
  }
];

function formatPostDate(timestamp: string): string {
  const parsed = new Date(timestamp);
  if (Number.isNaN(parsed.getTime())) {
    return '';
  }
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(parsed);
}

function MunArtwork({ variant }: { variant: ArtworkKey }) {
  switch (variant) {
    case 'gavel-dais':
      return (
        <svg viewBox="0 0 240 240" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
          <rect width="240" height="240" fill="#FFFFFF" />
          <circle cx="120" cy="112" r="72" fill="none" stroke="#E4E4E7" strokeWidth="1.25" />
          <circle cx="120" cy="112" r="48" fill="none" stroke="#E4E4E7" strokeWidth="1.25" />
          <ellipse cx="120" cy="112" rx="72" ry="26" fill="none" stroke="#D4D4D8" strokeWidth="1" />
          <rect x="62" y="156" width="116" height="14" rx="2" fill="#14234A" />
          <rect x="76" y="148" width="88" height="8" rx="1.5" fill="#F4F1EA" stroke="#14234A" strokeWidth="1.25" />
          <g transform="translate(120 110) rotate(-28)">
            <rect x="-26" y="-12" width="52" height="22" rx="3" fill="#14234A" />
            <rect x="-3" y="10" width="6" height="44" rx="2" fill="#111114" />
            <rect x="-30" y="-14" width="6" height="26" rx="2" fill="#F4F1EA" stroke="#14234A" strokeWidth="1.25" />
            <rect x="24" y="-14" width="6" height="26" rx="2" fill="#F4F1EA" stroke="#14234A" strokeWidth="1.25" />
          </g>
        </svg>
      );
    case 'placard-raised':
      return (
        <svg viewBox="0 0 240 240" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
          <rect width="240" height="240" fill="#F4F1EA" />
          <path d="M28 190 H212" stroke="#14234A" strokeWidth="1.5" />
          <path d="M40 170 H200" stroke="#D4D4D8" strokeWidth="1" />
          <rect x="52" y="76" width="136" height="62" rx="3" fill="#FFFFFF" stroke="#14234A" strokeWidth="2" />
          <rect x="60" y="84" width="120" height="46" fill="none" stroke="#E4E4E7" strokeWidth="1" />
          <rect x="82" y="101" width="76" height="6" rx="1" fill="#14234A" />
          <rect x="98" y="114" width="44" height="3.5" rx="1" fill="#A1A1AA" />
          <path d="M120 138 V190" stroke="#111114" strokeWidth="2.5" />
          <path d="M62 56 A64 64 0 0 1 178 56" fill="none" stroke="#14234A" strokeWidth="1.25" strokeDasharray="3 4" />
        </svg>
      );
    case 'diplomatic-resolution':
      return (
        <svg viewBox="0 0 240 240" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
          <rect width="240" height="240" fill="#FFFFFF" />
          <rect x="58" y="38" width="124" height="164" rx="2" fill="#F7F7F8" stroke="#111114" strokeWidth="1.5" />
          <rect x="74" y="58" width="52" height="5" rx="1" fill="#14234A" />
          <rect x="74" y="74" width="92" height="3" fill="#D4D4D8" />
          <rect x="74" y="86" width="84" height="3" fill="#D4D4D8" />
          <rect x="74" y="98" width="92" height="3" fill="#D4D4D8" />
          <rect x="74" y="116" width="76" height="3" fill="#D4D4D8" />
          <rect x="74" y="128" width="88" height="3" fill="#D4D4D8" />
          <rect x="74" y="140" width="68" height="3" fill="#D4D4D8" />
          <circle cx="148" cy="168" r="16" fill="#14234A" />
          <circle cx="148" cy="168" r="11" fill="none" stroke="#F4F1EA" strokeWidth="1.25" />
          <path d="M142 182 L139 200 L148 194 L157 200 L154 182" fill="#14234A" />
        </svg>
      );
    case 'auditorium-semicircle':
      return (
        <svg viewBox="0 0 240 240" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
          <rect width="240" height="240" fill="#FFFFFF" />
          <path d="M36 172 A84 84 0 0 1 204 172" fill="none" stroke="#14234A" strokeWidth="2.25" />
          <path d="M56 172 A64 64 0 0 1 184 172" fill="none" stroke="#A1A1AA" strokeWidth="1.5" />
          <path d="M76 172 A44 44 0 0 1 164 172" fill="none" stroke="#14234A" strokeWidth="1.5" />
          <path d="M96 172 A24 24 0 0 1 144 172" fill="none" stroke="#D4D4D8" strokeWidth="1.25" />
          <line x1="120" y1="68" x2="120" y2="172" stroke="#E4E4E7" strokeWidth="1" />
          <line x1="60" y1="112" x2="180" y2="172" stroke="#E4E4E7" strokeWidth="1" />
          <line x1="180" y1="112" x2="60" y2="172" stroke="#E4E4E7" strokeWidth="1" />
          <rect x="86" y="178" width="68" height="16" rx="2" fill="#14234A" />
          <circle cx="120" cy="172" r="5" fill="#F4F1EA" stroke="#14234A" strokeWidth="2" />
        </svg>
      );
    case 'gmunc-blazer-crest':
      return (
        <svg viewBox="0 0 240 240" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
          <rect width="240" height="240" fill="#F7F7F8" />
          <path d="M52 212 L68 92 L98 70 H142 L172 92 L188 212 Z" fill="#14234A" />
          <path d="M98 70 L120 112 L142 70 Z" fill="#F4F1EA" />
          <line x1="120" y1="112" x2="120" y2="162" stroke="#F4F1EA" strokeWidth="2.5" />
          <circle cx="120" cy="116" r="3.5" fill="#FFFFFF" />
          <circle cx="150" cy="134" r="13" fill="none" stroke="#F4F1EA" strokeWidth="1.5" />
          <circle cx="150" cy="134" r="7" fill="none" stroke="#F4F1EA" strokeWidth="1" />
          <path d="M138 142 A14 14 0 0 0 162 142" fill="none" stroke="#F4F1EA" strokeWidth="1.25" />
        </svg>
      );
    case 'ganesha-arch':
      return (
        <svg viewBox="0 0 240 240" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
          <rect width="240" height="240" fill="#FFFFFF" />
          <line x1="28" y1="184" x2="212" y2="184" stroke="#111114" strokeWidth="1.5" />
          <path d="M44 184 V98 A26 26 0 0 1 96 98 V184" fill="none" stroke="#D4D4D8" strokeWidth="1.5" />
          <path d="M94 184 V86 A26 26 0 0 1 146 86 V184" fill="#F4F1EA" stroke="#14234A" strokeWidth="2" />
          <path d="M144 184 V98 A26 26 0 0 1 196 98 V184" fill="none" stroke="#D4D4D8" strokeWidth="1.5" />
          <path d="M70 52 H170" stroke="#14234A" strokeWidth="1.5" />
          <circle cx="120" cy="112" r="14" fill="none" stroke="#14234A" strokeWidth="1.5" />
          <ellipse cx="120" cy="112" rx="6" ry="14" fill="none" stroke="#14234A" strokeWidth="1" />
          <line x1="106" y1="112" x2="134" y2="112" stroke="#14234A" strokeWidth="1" />
        </svg>
      );
  }
}

function MediaTypeCornerIcon({ mediaType }: { mediaType: InstagramMediaType }) {
  if (mediaType === 'VIDEO') {
    return (
      <span
        aria-label="Reel"
        className="pointer-events-none absolute top-2.5 right-2.5 inline-flex h-7 w-7 items-center justify-center rounded-[5px] border border-navy/15 bg-white/90 text-navy shadow-xs"
      >
        <Film className="h-4 w-4 stroke-[1.5]" />
      </span>
    );
  }

  if (mediaType === 'CAROUSEL_ALBUM') {
    return (
      <span
        aria-label="Carousel"
        className="pointer-events-none absolute top-2.5 right-2.5 inline-flex h-7 w-7 items-center justify-center rounded-[5px] border border-navy/15 bg-white/90 text-navy shadow-xs"
      >
        <Layers className="h-4 w-4 stroke-[1.5]" />
      </span>
    );
  }

  return null;
}

function firstCaptionLine(caption: string): string {
  const first = caption.split(/\r?\n/).find((line) => line.trim().length > 0) ?? '';
  return first.trim();
}

export function InstagramSection({
  feedUrl,
  instagramProfileUrl,
  postLimit = 6
}: InstagramSectionProps) {
  const safeLimit: 6 | 12 = postLimit === 12 ? 12 : 6;
  const [posts, setPosts] = useState<InstagramPost[]>(CURATED_POSTS);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const igHandle = extractInstagramHandle(instagramProfileUrl);

  useEffect(() => {
    const trimmed = feedUrl?.trim();
    if (!trimmed) {
      setPosts(CURATED_POSTS);
      return;
    }

    const controller = new AbortController();

    async function loadFeed(targetUrl: string) {
      try {
        const res = await fetch(
          `/api/instagram?url=${encodeURIComponent(targetUrl)}&limit=${safeLimit}`,
          {
            signal: controller.signal
          }
        );
        if (!res.ok) {
          return;
        }
        const data = (await res.json()) as { posts?: InstagramPost[] };
        if (Array.isArray(data.posts) && data.posts.length > 0) {
          setPosts(data.posts.slice(0, safeLimit));
          setBrokenImages({});
        }
      } catch {
        // Keep curated @gmunc_itb posts seamlessly if live feed fails or aborts.
      }
    }

    void loadFeed(trimmed);
    return () => controller.abort();
  }, [feedUrl, safeLimit]);

  return (
    <section id="instagram" className="py-12 md:py-20">
      <div className="page-container">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
          <div>
            <span aria-hidden="true" className="mb-3 block h-[2px] w-8 bg-navy" />
            <h2 className="m-0 font-serif text-[32px] leading-tight font-medium text-ink md:text-[38px]">
              Dispatches from @{igHandle}
            </h2>
          </div>
          <a
            href={instagramProfileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-semibold text-navy transition-colors hover:text-navy-hover hover:underline"
          >
            Follow @{igHandle} &rarr;
          </a>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
          {posts.map((post, idx) => {
            const fallbackVariant = CURATED_POSTS[idx % CURATED_POSTS.length].artworkKey ?? 'gavel-dais';
            const showRemoteImage = Boolean(post.mediaUrl) && !brokenImages[post.id];
            const dateText = formatPostDate(post.timestamp);
            const leadCaption = firstCaptionLine(post.caption);

            return (
              <a
                key={post.id}
                href={post.permalink || instagramProfileUrl}
                target="_blank"
                rel="noopener noreferrer"
                title={post.caption || `View @${igHandle} post`}
                className="group flex flex-col"
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[6px] bg-white ring-1 ring-navy/12 transition-colors duration-150 group-hover:ring-navy/45">
                  {showRemoteImage ? (
                    <img
                      src={post.mediaUrl}
                      alt={leadCaption || 'GMUNC ITB Instagram post'}
                      width={400}
                      height={500}
                      loading="lazy"
                      decoding="async"
                      onError={() =>
                        setBrokenImages((prev) => ({
                          ...prev,
                          [post.id]: true
                        }))
                      }
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <MunArtwork variant={post.artworkKey ?? fallbackVariant} />
                  )}
                  <MediaTypeCornerIcon mediaType={post.mediaType} />
                </div>

                <div className="pt-2.5">
                  <p className="m-0 truncate text-[12px] leading-[1.45] text-ink group-hover:text-navy">
                    {leadCaption}
                  </p>
                  {dateText && (
                    <time
                      dateTime={post.timestamp}
                      className="mt-1 block text-[11px] text-ink-muted tabular-nums"
                    >
                      {dateText}
                    </time>
                  )}
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}
