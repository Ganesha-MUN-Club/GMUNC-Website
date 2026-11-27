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
    instagram: 'https://www.instagram.com/gmunc_itb/',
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

/**
 * Intentionally empty: verified GMUNC ITB awards are stored exclusively in Firebase Firestore,
 * never hardcoded into source code or pushed to GitHub.
 */
export const DEFAULT_AWARDS: Award[] = [];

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
