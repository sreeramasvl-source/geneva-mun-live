/**
 * Prep Hub data module — The Geneva MUN
 *
 * NOTE: All 36 legacy sample portfolios have been cleared.
 * Live country allocations are now stored in Supabase (`country_allocations`)
 * and seeded from the curated 120-country catalog in:
 *   src/data/countriesByTopic.json
 *
 * Background guides remain editable directly below.
 */

import countriesByTopic from './countriesByTopic.json';

export const MATRIX_STATUSES = ['Available', 'Assigned', 'Waitlist', 'Pending'];
export const DELEGATION_TIERS = ['Major Power', 'Regional', 'Emerging', 'Observer'];

// Legacy sample data intentionally removed.
export const COUNTRY_MATRIX = [];

// Reference catalog of 120 real countries grouped logically by committee & topic.
export const COUNTRY_CATALOG = countriesByTopic;


export const BACKGROUND_GUIDES = [
  {
    id: 'guide-disec',
    committee: 'DISEC',
    title: 'Autonomous Weapons Systems & Dual-Use Microelectronics',
    topicSummary:
      'Examining how conventional arms-control norms apply to autonomous targeting software and commercially traded semiconductor components.',
    releaseStatus: 'Draft Preview',
    readTime: '18 min read',
    lastUpdated: 'TBD by Secretariat',
    pdfUrl: null,
    pdfNote: 'PDF layout pending final review by the Secretariat. Structured briefing sections are available to preview below.',
    citation:
      'The Geneva MUN Secretariat. "Background Guide: Autonomous Weapons Systems & Dual-Use Microelectronics (DISEC)." Inaugural Session, Geneva.',
    checklist: {
      wordCount: '800–1,200 words (excluding works cited)',
      citationStyle: 'Chicago (Notes & Bibliography) or UN Document Symbols',
      deadline: 'TBD by Secretariat'
    },
    sections: [
      {
        heading: 'Mandate',
        body: [
          'The Disarmament and International Security Committee (First Committee) considers general principles of cooperation in the maintenance of international peace and security, including disarmament and arms regulation.',
          'Resolutions adopted in DISEC are recommendatory rather than binding under Chapter VII, yet they establish multilateral norms, mandate expert groups, and frame follow-up conferences under treaties such as the Convention on Certain Conventional Weapons (CCW).'
        ]
      },
      {
        heading: 'Historical Context',
        body: [
          'Multilateral export-control arrangements—including the Wassenaar Arrangement—were designed during the late twentieth century to track tangible munitions and specialized manufacturing machinery.',
          'Since the mid-2010s, commercial AI inference chips, open-weight perception models, and low-cost inertial sensors have lowered the barrier to autonomous navigation. States now disagree over whether existing International Humanitarian Law suffices or whether new binding definitions are required.'
        ]
      },
      {
        heading: 'Key Blocs',
        body: [
          'Binding-Treaty Advocates (e.g., Brazil, Austria, regional coalitions) press for explicit prohibitions on systems operating without meaningful human control.',
          'Incremental Regulatory States (e.g., United States, United Kingdom, France) emphasize compliance reviews under Article 36 of Additional Protocol I and targeted transparency measures.',
          'Development & Access Voices (e.g., India, African Group members) caution against broad export controls that impede legitimate civilian electronics manufacturing.'
        ]
      },
      {
        heading: 'Guiding Questions',
        body: [
          'How should committees distinguish between civilian commercial chips and dual-use components without halting legitimate academic or industrial trade?',
          'What constitutes verifiable "meaningful human control" in communications-degraded environments?',
          'Should verification rely on existing UN bodies, voluntary national reporting, or a newly chartered technical secretariat?'
        ]
      }
    ]
  },
  {
    id: 'guide-unhrc',
    committee: 'UNHRC',
    title: 'Civil Liberties, Digital Surveillance & Emergency Decrees',
    topicSummary:
      'Balancing national security derogations under Article 4 of the ICCPR with enforceable safeguards on cross-border surveillance and journalism.',
    releaseStatus: 'Draft Preview',
    readTime: '16 min read',
    lastUpdated: 'TBD by Secretariat',
    pdfUrl: null,
    pdfNote: 'PDF version awaiting Secretariat sign-off. Use the reader preview to review the core briefing.',
    citation:
      'The Geneva MUN Secretariat. "Background Guide: Civil Liberties, Digital Surveillance & Emergency Decrees (UNHRC)." Inaugural Session, Geneva.',
    checklist: {
      wordCount: '800–1,200 words (excluding works cited)',
      citationStyle: 'UN Treaty Citation or OSCOLA',
      deadline: 'TBD by Secretariat'
    },
    sections: [
      {
        heading: 'Mandate',
        body: [
          'Headquartered at the Palais des Nations in Geneva, the Human Rights Council promotes and protects human rights worldwide through dialogue, Special Procedures, and the Universal Periodic Review (UPR).',
          'Delegates may recommend reporting mandates, model oversight guidelines, or joint technical assistance programs, but must respect the Council’s procedural balance between universal norms and state cooperation.'
        ]
      },
      {
        heading: 'Historical Context',
        body: [
          'Following the adoption of the Universal Declaration of Human Rights (1948) and the ICCPR (1966), Article 17 established protections against arbitrary interference with privacy and correspondence.',
          'Commercial spyware exports and cross-border cloud subpoenas have stretched domestic warrant systems past national borders. Emergency decrees invoked during crises have also occasionally normalized temporary surveillance powers into standing law.'
        ]
      },
      {
        heading: 'Key Blocs',
        body: [
          'Privacy-First Sponsors (e.g., Germany, Brazil, France) prioritize judicial authorization, sunset clauses, and independent oversight boards.',
          'Security-Balance Delegations (e.g., United States, United Kingdom) seek language preserving lawful cross-border cooperation for counter-terrorism and serious crime.',
          'Sovereignty-Oriented Delegations (e.g., China, Russia) insist that data governance and public-order rules fall under domestic jurisdiction.'
        ]
      },
      {
        heading: 'Guiding Questions',
        body: [
          'What minimum sunset clauses and parliamentary reviews should accompany emergency surveillance powers?',
          'How can cross-border data requests respect due process for journalists and human rights defenders?',
          'Which remedies remain practical when targeted individuals cannot detect covert intrusion?'
        ]
      }
    ]
  },
  {
    id: 'guide-uncsw',
    committee: 'UNCSW',
    title: 'Closing the Maternal Healthcare Gap in Rural & Post-Conflict Regions',
    topicSummary:
      'Practical financing, midwife training, medical supply chains, and local governance mechanisms to reduce preventable maternal mortality.',
    releaseStatus: 'Draft Preview',
    readTime: '15 min read',
    lastUpdated: 'TBD by Secretariat',
    pdfUrl: null,
    pdfNote: 'Final print-ready PDF is pending copyediting by the Secretariat. Structured briefing text is available below.',
    citation:
      'The Geneva MUN Secretariat. "Background Guide: Closing the Maternal Healthcare Gap (UNCSW)." Inaugural Session, Geneva.',
    checklist: {
      wordCount: '750–1,100 words (excluding works cited)',
      citationStyle: 'APA 7th or UN Document Symbols',
      deadline: 'TBD by Secretariat'
    },
    sections: [
      {
        heading: 'Mandate',
        body: [
          'The Commission on the Status of Women (CSW) is the principal global intergovernmental body under ECOSOC dedicated exclusively to gender equality and the advancement of women.',
          'Rather than issuing punitive directives, UNCSW negotiates agreed conclusions that shape national policy commitments, funding priorities, and coordination with agencies such as WHO and UNFPA.'
        ]
      },
      {
        heading: 'Historical Context',
        body: [
          'Preventable maternal deaths remain heavily concentrated where distance to clinics, shortages of trained midwives, unreliable cold-chain logistics, and post-conflict infrastructure damage overlap.',
          'Experience across South Asia, Sub-Saharan Africa, and Latin America demonstrates that modest investments in community health workers, emergency transport, and essential medicines often outperform centralized capital projects.'
        ]
      },
      {
        heading: 'Key Blocs',
        body: [
          'Financing & Aid Donors (e.g., Norway, United Kingdom, France, United States) emphasize predictable multi-year pledges and transparent outcome metrics.',
          'Field-Implementation States (e.g., India, Nigeria, Colombia) stress rural clinic autonomy, local midwife retention, and transport vouchers.',
          'Infrastructure & Bilateral Partners (e.g., China, Russia) prioritize state-led hospital networks and bilateral medical training teams.'
        ]
      },
      {
        heading: 'Guiding Questions',
        body: [
          'How should international financing prioritize retaining trained midwives in rural districts rather than building understaffed urban facilities?',
          'What safeguards keep cold-chain obstetric supplies moving across post-conflict or disrupted corridors?',
          'How can national ministries track maternal outcomes accurately without burdening small local clinics?'
        ]
      }
    ]
  },
  {
    id: 'guide-ip',
    committee: 'IP',
    title: 'Correspondent Handbook & Broadsheet Style Guide',
    topicSummary:
      'Reporting ethics, treaty citation verification, press-briefing protocol, and deadline standards for the conference closing broadsheet.',
    releaseStatus: 'Outline Ready',
    readTime: '10 min read',
    lastUpdated: 'TBD by Secretariat',
    pdfUrl: null,
    pdfNote: 'Sample broadsheet templates and press credentials will be attached prior to committee kickoff.',
    citation:
      'The Geneva MUN Secretariat. "Correspondent Handbook & Broadsheet Style Guide (IP)." Inaugural Session, Geneva.',
    checklist: {
      wordCount: '400–650 words per dispatch',
      citationStyle: 'AP / Archival Newsroom Style (primary source links)',
      deadline: 'Rolling during committee sessions'
    },
    sections: [
      {
        heading: 'Mandate',
        body: [
          'The International Press documents committee proceedings across DISEC, UNHRC, and UNCSW as independent correspondents, analysts, and fact-checkers.',
          'Press delegates do not vote on resolutions, but their published questions and dispatches directly test the factual accuracy and diplomatic credibility of floor statements.'
        ]
      },
      {
        heading: 'Historical Context',
        body: [
          'Geneva’s diplomatic press corps—operating out of the Palais des Nations since the League of Nations era—established the expectation that multilateral negotiations remain open to plain-language scrutiny.',
          'Our newsroom favors calm, exact reporting over sensationalism: quote exact wording, name the treaty article being cited, and note what delegates declined to answer.'
        ]
      },
      {
        heading: 'Key Blocs',
        body: [
          'Wire Agency Desk: fast, neutral session summaries and vote tallies.',
          'Broadsheet & Analysis Desks: contextual interviews, coalition profiles, and closing essays.',
          'Verification Desk: independent checking of treaty citations, historical dates, and figures spoken on the floor.'
        ]
      },
      {
        heading: 'Guiding Questions',
        body: [
          'Which procedural motions or quiet amendments actually changed the substance of a draft resolution?',
          'Did a delegate’s floor claim align with their country’s published voting record or treaty reservations?',
          'How can a dispatch stay readable to an outsider who has never attended a MUN session?'
        ]
      }
    ]
  }
];
