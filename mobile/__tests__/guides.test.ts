import {
  buildGuideWebMapUrl,
  buildRewardsWebUrl,
  buildTitleHighlightSegments,
  contributorNameForSpot,
  extractGuideCities,
  filterHubGuides,
  formatContributorNames,
  guideMobileRoute,
  parseInlineMarkdown,
  parseMarkdownBlocks,
  resolveGuideAssetUrl,
  resolveSpotMapUrl,
  type GuideHubItemDto,
} from '@/lib/guides';

const SAMPLE_GUIDES: GuideHubItemDto[] = [
  {
    id: 'g-milan',
    slug: 'milan',
    kind: 'city_guide',
    guideKind: 'city-guide',
    title: 'The IRL Guide to Milan with Andrea Distefano',
    titleHighlightWords: ['Milan'],
    preview: 'Fifteen Milan spots, picked by Andrea Distefano of LINEA.',
    publishedAt: '2026-06-10T00:00:00Z',
    imageSrc: 'https://cdn.example.com/milan.jpg',
    imageAlt: 'Milan',
    readHref: '/city-guides/milan',
    authors: ['Andrea Distefano'],
    city: 'Milan',
  },
  {
    id: 'g-singapore',
    slug: 'singapore',
    kind: 'city_guide',
    guideKind: 'city-guide',
    title: 'Singapore Spots that Daryl knows',
    titleHighlightWords: ['Singapore'],
    preview: 'Late-night listening bars.',
    publishedAt: '2026-06-20T00:00:00Z',
    imageSrc: 'https://cdn.example.com/sg.jpg',
    imageAlt: 'Singapore',
    readHref: '/city-guides/singapore',
    authors: ['Daryl'],
    city: 'Singapore',
  },
  {
    id: 'e-platform9',
    slug: 'platform-9',
    kind: 'editorial',
    guideKind: 'editorial',
    title: 'Venue Highlight: Platform 9',
    titleHighlightWords: ['Platform 9'],
    preview: 'Vancouver listening room.',
    publishedAt: '2026-06-25T00:00:00Z',
    imageSrc: 'https://cdn.example.com/p9.jpg',
    imageAlt: 'Platform 9',
    readHref: '/city-guides/editorial/platform-9',
    authors: [],
    city: 'Vancouver',
  },
  {
    id: 'e-shadowplay',
    slug: 'shadowplay',
    kind: 'editorial',
    guideKind: 'editorial',
    title: 'Venue Highlight: Shadowplay',
    titleHighlightWords: ['Shadowplay'],
    preview: 'Global sound culture.',
    publishedAt: '2026-06-15T00:00:00Z',
    imageSrc: 'https://cdn.example.com/sp.jpg',
    imageAlt: 'Shadowplay',
    readHref: '/city-guides/editorial/shadowplay',
    authors: [],
    city: 'Global',
  },
];

describe('mobile guides helpers', () => {
  it('highlights matched phrases case-insensitively without overlapping', () => {
    expect(
      buildTitleHighlightSegments(
        'The IRL Guide to Miami with Nicholas G. Padilla',
        ['miami']
      )
    ).toEqual([
      { text: 'The IRL Guide to ', highlight: false },
      { text: 'Miami', highlight: true },
      { text: ' with Nicholas G. Padilla', highlight: false },
    ]);
  });

  it('falls back to highlighting the last word when no phrases are configured', () => {
    expect(buildTitleHighlightSegments('Venue Highlight: Shadowplay', [])).toEqual(
      [
        { text: 'Venue Highlight: ', highlight: false },
        { text: 'Shadowplay', highlight: true },
      ]
    );
  });

  it('extracts sorted distinct cities and flags Global entries', () => {
    expect(extractGuideCities(SAMPLE_GUIDES)).toEqual({
      cities: ['Milan', 'Singapore', 'Vancouver'],
      hasGlobal: true,
    });
  });

  it('filters by tab, city, and sorts newest first', () => {
    const guides = filterHubGuides(SAMPLE_GUIDES, {
      tab: 'guides',
      selectedCity: 'all',
    });
    expect(guides.map((g) => g.slug)).toEqual(['singapore', 'milan']);

    const milanOnly = filterHubGuides(SAMPLE_GUIDES, {
      tab: 'guides',
      selectedCity: 'Milan',
    });
    expect(milanOnly.map((g) => g.slug)).toEqual(['milan']);
  });

  it('excludes featured story only when another story of that kind exists', () => {
    const editorials = filterHubGuides(SAMPLE_GUIDES, {
      tab: 'editorial',
      selectedCity: 'all',
      excludeFeaturedId: 'e-platform9',
    });
    expect(editorials.map((g) => g.slug)).toEqual(['shadowplay']);

    const singleEditorial = filterHubGuides([SAMPLE_GUIDES[2]], {
      tab: 'editorial',
      selectedCity: 'all',
      excludeFeaturedId: 'e-platform9',
    });
    expect(singleEditorial.map((g) => g.slug)).toEqual(['platform-9']);
  });

  it('resolves mobile routes, asset URLs, web map URLs, and spot maps links', () => {
    expect(guideMobileRoute('miami', 'city_guide')).toBe('/city-guides/miami');
    expect(guideMobileRoute('platform-9', 'editorial')).toBe(
      '/city-guides/editorial/platform-9'
    );

    expect(
      resolveGuideAssetUrl('/city-guides/user-icon.svg', 'http://localhost:3000/')
    ).toBe('http://localhost:3000/city-guides/user-icon.svg');
    expect(resolveGuideAssetUrl('https://cdn.example.com/a.jpg')).toBe(
      'https://cdn.example.com/a.jpg'
    );

    expect(buildRewardsWebUrl('https://irl.energy/')).toBe(
      'https://irl.energy/rewards?from=city-guide'
    );
    expect(
      buildGuideWebMapUrl('miami', 'miami-spots', 'https://irl.energy')
    ).toBe(
      'https://irl.energy/interactive-map?list=miami-spots&returnTo=%2Fcity-guides%2Fmiami'
    );

    expect(
      resolveSpotMapUrl(
        { name: 'Fruit Fly Records', latitude: 25.79, longitude: -80.19 },
        'ios'
      )
    ).toBe('https://maps.apple.com/?q=Fruit%20Fly%20Records&ll=25.79,-80.19');
  });

  it('resolves contributor credits cleanly', () => {
    expect(
      formatContributorNames([
        'Nicholas G. Padilla',
        {
          name: 'INVT',
          bio: '',
          photoSrc: '',
          photoAlt: '',
          instagramHref: '',
          profileHref: '',
        },
      ])
    ).toBe('Nicholas G. Padilla · INVT');

    expect(
      contributorNameForSpot('p1', { p1: 'Bitter Babe' }, 'INVT', ['Nick'])
    ).toBe('Bitter Babe');
    expect(contributorNameForSpot('p2', {}, 'INVT', ['Nick'])).toBe('INVT');
  });

  it('parses inline markdown and block markdown structures', () => {
    expect(
      parseInlineMarkdown(
        'Visit **[Platform 9](https://irl.energy)** and `vinyl` _spots_.'
      )
    ).toEqual([
      { type: 'text', text: 'Visit ' },
      { type: 'link', text: 'Platform 9', href: 'https://irl.energy' },
      { type: 'text', text: ' and ' },
      { type: 'code', text: 'vinyl' },
      { type: 'text', text: ' ' },
      { type: 'italic', text: 'spots' },
      { type: 'text', text: '.' },
    ]);

    const blocks = parseMarkdownBlocks(
      '## Highlights\n\nFirst paragraph with [link](https://irl.energy).\n\n- Spot one\n- Spot two\n\n> Quoted line'
    );
    expect(blocks.map((b) => b.type)).toEqual([
      'heading',
      'paragraph',
      'list',
      'blockquote',
    ]);
  });
});
