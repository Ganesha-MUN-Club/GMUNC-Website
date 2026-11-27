import type { Award, CabinetProfile, FaqItem, SiteSettings } from '../types/domain';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  heroTitle: 'Ganesha Model United Nations Club',
  heroSubtitle: 'ITB',
  locationName: 'Ganesha Campus',
  universityFullName: 'Institut Teknologi Bandung',
  locationAddress:
    'Jl. Ganesa No. 10, Lebak Siliwangi, Coblong, Bandung 40132, Jawa Barat. Weekly council training and institutional partnerships open to all faculties.',
  locationCoordinates: '-6.8915°, 107.6107°',
  locationMapUrl: 'https://maps.google.com/?q=Institut+Teknologi+Bandung+Ganesha',
  secretariatLabel: 'Student Center, Ganesha Campus',
  contactEmail: 'gmunc_itb@km.itb.ac.id',
  b2oSummary:
    'GMUNC ITB partners with corporations, NGOs, and policy institutions for CSR alignment, diplomatic workshops, and international delegation sponsorships.',
  instagramFeedUrl: '',
  socialLinks: {
    instagram: 'https://instagram.com/gmunc.itb',
    linkedin: 'https://linkedin.com/company/ganesha-mun-club-itb'
  },
  memberGatewayLinks: [
    {
      id: 'notion',
      label: 'Notion Executive Hub',
      url: 'https://www.notion.so',
      description: 'Internal cabinet SOPs, training schedules, and delegation trackers.'
    },
    {
      id: 'forms',
      label: 'Delegation Forms',
      url: 'https://docs.google.com/forms',
      description: 'Conference sign-ups, training attendance, and internal submissions.'
    },
    {
      id: 'assets',
      label: 'Club Asset Repository',
      url: 'https://drive.google.com',
      description: 'Official GMUNC templates, MUN study guides, and club media assets.'
    }
  ]
};

export const DEFAULT_ADMINISTRATION: CabinetProfile = {
  tenureLabel: '2026 / 2027 ADMINISTRATION',
  headline: 'Built for Continuity Across Every Tenure',
  summary:
    'Our monochrome and midnight-navy identity stays evergreen while each ITB cabinet brings its portrait, executive leadership, and delegation milestones.',
  groupPhotoUrl: '/images/cabinet-2026-2027.jpg',
  pillars: [
    {
      number: '01',
      title: 'Sanctuary',
      description:
        'A psychologically safe entry point welcoming ITB freshmen with zero prior MUN experience.'
    },
    {
      number: '02',
      title: 'Substance',
      description:
        'Objective, multi-dimensional geopolitical depth backed by competitive circuit achievements.'
    },
    {
      number: '03',
      title: 'Agility',
      description:
        'Lightweight CMS tools built for frictionless annual handovers without coding overhead.'
    }
  ]
};

export const DEFAULT_AWARDS: Award[] = [
  {
    id: 'worldmun-2026-alya',
    fullName: 'Alya Rahmawati',
    delegates: ['Alya Rahmawati'],
    awardTitle: 'Best Delegate',
    countryOrRole: 'Delegate of Japan',
    conference: 'Harvard WorldMUN 2026',
    year: 2026,
    eventDate: '2026-03',
    council: 'DISEC • General Assembly',
    scope: 'International',
    featured: true,
    orderWeight: 1
  },
  {
    id: 'indomun-2026-raka-nadia',
    fullName: 'Raka Pratama & Nadia Kusuma',
    delegates: ['Raka Pratama', 'Nadia Kusuma'],
    awardTitle: 'Outstanding Delegate',
    countryOrRole: 'Delegates of France',
    conference: 'Indonesia MUN 2026',
    year: 2026,
    eventDate: '2026-02',
    council: 'UN Security Council',
    scope: 'National',
    featured: true,
    orderWeight: 2
  },
  {
    id: 'smun-2025-bagas',
    fullName: 'Bagas Wijaya',
    delegates: ['Bagas Wijaya'],
    awardTitle: 'Honorable Mention',
    countryOrRole: 'Delegate of Germany',
    conference: 'Singapore MUN 2025',
    year: 2025,
    eventDate: '2025-06',
    council: 'ECOSOC',
    scope: 'International',
    featured: true,
    orderWeight: 3
  },
  {
    id: 'apmun-2025-clarissa',
    fullName: 'Clarissa Tan',
    delegates: ['Clarissa Tan'],
    awardTitle: 'Best Position Paper',
    countryOrRole: 'Delegate of Switzerland',
    conference: 'Asia-Pacific MUN 2025',
    year: 2025,
    eventDate: '2025-10',
    council: 'UNHRC',
    scope: 'International',
    featured: false,
    orderWeight: 4
  },
  {
    id: 'padmun-2025-dimas',
    fullName: 'Dimas Nugroho',
    delegates: ['Dimas Nugroho'],
    awardTitle: 'Verbal Commendation',
    countryOrRole: 'Delegate of Brazil',
    conference: 'Padjadjaran MUN 2025',
    year: 2025,
    eventDate: '2025-04',
    council: 'UNDP',
    scope: 'National',
    featured: false,
    orderWeight: 5
  },
  {
    id: 'jmun-2024-delegation',
    fullName: 'GMUNC ITB Delegation',
    delegates: ['GMUNC ITB Delegation'],
    awardTitle: 'Best Delegation',
    countryOrRole: 'Head Delegation Team',
    conference: 'Jakarta MUN 2024',
    year: 2024,
    eventDate: '2024-09',
    council: 'Joint Delegation',
    scope: 'National',
    featured: false,
    orderWeight: 6
  }
];

export const DEFAULT_FAQS: FaqItem[] = [
  {
    id: 'no-experience',
    question: 'Do I need prior Model UN or debate experience to join GMUNC ITB?',
    answer:
      'Not at all. Under our Sanctuary pillar, GMUNC ITB is designed as a welcoming space for first-time freshmen from any engineering, science, art, or business faculty at ITB.'
  },
  {
    id: 'training',
    question: 'What happens during weekly training sessions?',
    answer:
      'Members practice structured policy research, diplomatic negotiation, public speaking, and resolution drafting in supportive mock-council simulations.'
  },
  {
    id: 'conferences',
    question: 'How do members join national and international MUN conferences?',
    answer:
      'Once you feel ready, you can apply for subsidized club delegations to Indonesian and overseas conferences alongside experienced chairs and mentors.'
  },
  {
    id: 'partnerships',
    question: 'How can companies or NGOs collaborate with Ganesha MUN?',
    answer:
      'External partners can reach our cabinet directly at gmunc_itb@km.itb.ac.id for CSR sponsorship, speaker invitations, and policy event collaborations.'
  }
];
