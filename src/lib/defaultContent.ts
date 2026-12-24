import type { Award, CabinetProfile, FaqItem, SiteSettings } from '../types/domain';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  heroTitle: 'Ganesha Model United Nations Club',
  heroSubtitle: 'ITB',
  locationName: 'Ganesha Campus',
  universityFullName: 'Institut Teknologi Bandung',
  locationAddress:
    'Jl. Ganesa No. 10, Lebak Siliwangi, Coblong, Bandung 40132, Jawa Barat. Bi-weekly council training approaching MUN conferences and institutional partnerships open to all faculties.',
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
  memberGatewayLinks: []
};

export const DEFAULT_ADMINISTRATION: CabinetProfile = {
  tenureLabel: '2026 / 2027 Administration',
  headline: 'Principled Diplomacy Across Every Faculty',
  summary:
    'Led by ITB undergraduates from across faculties, the 2026/2027 cabinet runs bi-weekly council training approaching MUN conferences, delegation preparation, and diplomatic workshops.',
  groupPhotoUrl: '/images/cabinet-2026-2027.jpg',
  pillars: [
    {
      number: '01',
      title: 'Sanctuary',
      description:
        'A welcoming entry point where ITB students with zero prior MUN experience build fundamentals together through our semester-long Bridging orientation.'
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
        'Adaptable leadership and fast-moving committee training that prepares delegates to think on their feet in crisis councils, shifting blocs, and real-world policy debates.'
    }
  ],
  pastCabinets: [
    {
      id: 'cabinet_2025_2026',
      tenureLabel: '2025 / 2026 Administration',
      headline: 'Expanding ITB’s Voice Across Regional & Global Circuits',
      summary:
        'Strengthened bi-weekly conference preparation and guided GMUNC ITB delegations across national and international Model UN circuits.',
      groupPhotoUrl: ''
    },
    {
      id: 'cabinet_2024_2025',
      tenureLabel: '2024 / 2025 Administration',
      headline: 'Deepening Research Rigour & Freshman Mentorship',
      summary:
        'Built structured mentorship pairing first-time ITB delegates with seasoned chairs ahead of national and regional MUN conferences.',
      groupPhotoUrl: ''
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
    id: 'official-ukm',
    question: 'Is GMUNC ITB an official student club (UKM) at ITB?',
    answer:
      'Yes. Established on August 14, 2011, Ganesha Model United Nations Club (GMUNC ITB / ITB MUN) is an official student activity unit (UKM) operating under KM ITB and Direktorat Kemahasiswaan ITB (Ditmawa ITB), focused on Model United Nations, diplomacy, public speaking, and international affairs.',
    questionId: 'Apakah GMUNC ITB merupakan UKM resmi di ITB?',
    answerId:
      'Ya. Berdiri sejak 14 Agustus 2011, Ganesha Model United Nations Club (GMUNC ITB / MUN ITB) adalah Unit Kegiatan Mahasiswa (UKM) resmi di bawah naungan KM ITB dan Direktorat Kemahasiswaan ITB (Ditmawa ITB) yang berfokus pada Model United Nations, diplomasi, public speaking, dan isu internasional.'
  },
  {
    id: 'no-experience',
    question: 'Do I need prior Model UN, debate, or English-competition experience to join GMUNC ITB?',
    answer:
      'No prior MUN or debate experience is required. Through Bridging — our semester-long orientation covering MUN fundamentals, speech and research skills, organizational skills, and simulations — beginners learn from the ground up. English proficiency is helpful to have, but not required to join.',
    questionId: 'Apakah perlu pengalaman MUN, debat, atau lomba bahasa Inggris untuk bergabung ke GMUNC ITB?',
    answerId:
      'Tidak perlu pengalaman MUN atau debat sebelumnya. Melalui Bridging — masa orientasi satu semester yang mencakup dasar-dasar MUN, kemampuan pidato dan riset, keorganisasian, serta simulasi sidang — pemula belajar dari nol. Kemampuan bahasa Inggris menjadi nilai tambah, tetapi bukan syarat wajib.'
  },
  {
    id: 'recruitment',
    question: 'When does open recruitment happen, and who can apply?',
    answer:
      'Open recruitment usually takes place after OSKM ITB in August or September during Open House Unit (OHU ITB). Freshmen, sophomores, and older cohorts across all faculties register and enter Bridging, our semester-long orientation period. Everyone must pass Bridging first to be inaugurated as an official member of GMUNC ITB.',
    questionId: 'Kapan open recruitment (pendaftaran UKM) GMUNC ITB dibuka, dan siapa saja yang boleh mendaftar?',
    answerId:
      'Open recruitment biasanya dibuka setelah OSKM ITB pada bulan Agustus atau September saat Open House Unit (OHU ITB). Mahasiswa baru, tingkat dua, hingga angkatan atas dari semua fakultas dapat mendaftar dan mengikuti Bridging selama satu semester. Setiap pendaftar wajib lulus Bridging terlebih dahulu untuk dilantik sebagai anggota resmi GMUNC ITB.'
  },
  {
    id: 'training',
    question: 'What happens during bi-weekly training sessions approaching MUN conferences?',
    answer:
      'Prospective members first complete Bridging throughout their orientation semester, learning MUN fundamentals, speech and research skills, organizational skills, and simulations. Once inaugurated, members continue with general training and bi-weekly conference-specific simulations approaching the MUN circuits and councils they are joining.',
    questionId: 'Apa saja kegiatan saat latihan rutin dua mingguan menjelang konferensi MUN?',
    answerId:
      'Calon anggota terlebih dahulu menyelesaikan Bridging selama satu semester orientasi untuk mempelajari dasar MUN, riset, public speaking, keorganisasian, dan simulasi sidang. Setelah dilantik, anggota mengikuti latihan umum serta simulasi khusus dua mingguan menjelang konferensi dan council MUN yang akan diikuti.'
  },
  {
    id: 'conferences',
    question: 'How do members join national and international MUN delegations, and is funding available?',
    answer:
      'Registrations are coordinated through GMUNC so members can compete together as a delegation group or as individual delegates. ITB Ditmawa occasionally provides post-conference reimbursement upon submission of a full expense report, and additional fee or expense support can be discussed with GMUNC for eligible delegates.',
    questionId: 'Bagaimana cara anggota mengikuti delegasi MUN nasional dan internasional, dan apakah ada dukungan dana?',
    answerId:
      'Pendaftaran dikoordinasikan melalui GMUNC agar anggota dapat berangkat bersama sebagai satu delegasi maupun delegasi individu. Ditmawa ITB terkadang memberikan bantuan penggantian biaya pascakonferensi setelah penyerahan laporan pertanggungjawaban lengkap, dan dukungan biaya tambahan dapat didiskusikan dengan GMUNC bagi delegasi yang memenuhi syarat.'
  },
  {
    id: 'campuses',
    question: 'Can students from any ITB faculty or campus (Ganesha, Jatinangor, or Cirebon) join?',
    answer:
      'Yes. GMUNC ITB is open to undergraduates across all faculties and all ITB campuses — Ganesha, Jatinangor, and Cirebon — from freshmen and sophomores to older cohorts.',
    questionId: 'Apakah mahasiswa dari semua fakultas dan kampus ITB (Ganesha, Jatinangor, Cirebon) bisa bergabung?',
    answerId:
      'Ya. GMUNC ITB terbuka bagi mahasiswa sarjana dari seluruh fakultas dan semua kampus ITB — Ganesha, Jatinangor, maupun Cirebon — mulai dari mahasiswa baru hingga angkatan atas.'
  },
  {
    id: 'partnerships',
    question: 'How can companies, NGOs, or other universities collaborate with or sponsor GMUNC ITB?',
    answer:
      'External partners can sponsor GMUNC delegations competing at national and international MUN conferences, or partner as sponsors for our flagship conference, ITBMUN. Reach our cabinet directly at gmunc_itb@km.itb.ac.id or via @gmunc_itb.',
    questionId: 'Bagaimana perusahaan, LSM, atau universitas lain dapat bekerja sama atau mensponsori GMUNC ITB?',
    answerId:
      'Mitra eksternal dapat mensponsori delegasi GMUNC ITB yang berlaga di konferensi MUN nasional dan internasional, atau menjadi sponsor konferensi unggulan kami, ITBMUN. Hubungi kabinet kami langsung melalui gmunc_itb@km.itb.ac.id atau Instagram @gmunc_itb.'
  }
];
