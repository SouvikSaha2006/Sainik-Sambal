/**
 * @fileoverview Situation-to-Action Life-Event Playbooks engine for SAINIK SAMBAL.
 * Maps major military family life events into sequenced, verified action steps
 * backed by the canonical welfare schemes knowledge base.
 */

import { getSchemeById } from './retrievalEngine.js';

const RAW_PLAYBOOKS = [
  {
    id: 'transition-to-veteran',
    title: 'Retiring / Transitioning to Veteran Life',
    description:
      'Step-by-step documentation, pension, healthcare, and canteen transition checklist for retiring personnel and their families.',
    steps: [
      {
        stepOrder: 1,
        title: 'Zila Sainik Board (ZSB) Registration & ESM Identity Card',
        schemeId: 'esm-id-zsb',
        actionSummary:
          'Register with your local Zila Sainik Board immediately after discharge with your original Discharge Book and PPO to obtain your official ESM Identity Card.',
        estimatedTimeline: 'Within 2–4 weeks of retirement',
      },
      {
        stepOrder: 2,
        title: 'Verify SPARSH Pension Profile & Download e-PPO',
        schemeId: 'sparsh-pension',
        actionSummary:
          'Log in to the SPARSH portal to complete Pensioner Data Verification (PDV), download your e-PPO, and note your annual Digital Life Certificate schedule.',
        estimatedTimeline: 'Within 30 days of discharge',
      },
      {
        stepOrder: 3,
        title: 'Apply for 64 KB ECHS Smart Card for Family Healthcare',
        schemeId: 'echs-healthcare',
        actionSummary:
          'Submit your online ECHS Smart Card application for yourself and eligible dependents, and complete verification at your parent ECHS Polyclinic.',
        estimatedTimeline: '3–6 weeks for Smart Card issuance',
      },
      {
        stepOrder: 4,
        title: 'Activate Veteran & Dependent CSD Smart Cards',
        schemeId: 'csd-smart-card',
        actionSummary:
          'Submit the ZSB/URC-attested CSD Smart Card form at your nearest Unit Run Canteen (URC) to transition from serving to ESM canteen privileges.',
        estimatedTimeline: '2–3 weeks',
      },
    ],
  },
  {
    id: 'child-higher-education',
    title: 'Child Entering College / Higher Education',
    description:
      'Coordinated scholarship, grant, and priority admission roadmap for wards of Armed Forces personnel pursuing degrees and school transitions.',
    steps: [
      {
        stepOrder: 1,
        title: "Apply for Prime Minister's Scholarship Scheme (PMSS)",
        schemeId: 'pmss-ksb',
        actionSummary:
          'Submit an online PMSS application on the KSB portal in the first year of an approved professional degree course (B.Tech, MBBS, BBA, BCA, Nursing).',
        estimatedTimeline: 'Annual application window (typically Aug–Nov)',
      },
      {
        stepOrder: 2,
        title: 'Check KSB Financial Assistance Education Grant',
        schemeId: 'ksb-financial-assistance',
        actionSummary:
          'For eligible non-pensioner ESM families (Havildar/equivalent and below), apply for the KSB Education Grant through your Zila Sainik Board.',
        estimatedTimeline: '4–8 weeks via ZSB verification',
      },
      {
        stepOrder: 3,
        title: 'Leverage AWES & Kendriya Vidyalaya Priority Seats',
        schemeId: 'awes-kv-admission',
        actionSummary:
          'Use Defence Priority Category I for Kendriya Vidyalayas or reserved quota seats in AWES professional colleges with unit/ZSB-attested service records.',
        estimatedTimeline: 'During annual admission cycle',
      },
    ],
  },
  {
    id: 'veer-nari-support',
    title: 'Veer Nari (War Widow) Immediate Support & Rehabilitation',
    description:
      'Compassionate, sequenced action plan for Veer Naris covering pension initiation, special rehabilitation, financial grants, and family welfare cells.',
    steps: [
      {
        stepOrder: 1,
        title: 'Initiate Special / Liberalised Family Pension on SPARSH',
        schemeId: 'sparsh-pension',
        actionSummary:
          'Coordinate with the Record Office and Defence Pension Disbursing Office / SPARSH Service Centre to initiate uninterrupted family pension.',
        estimatedTimeline: 'Immediate priority (1–4 weeks)',
      },
      {
        stepOrder: 2,
        title: 'Claim Veer Nari Rehabilitation & Ex-Gratia Package',
        schemeId: 'veer-nari-rehabilitation',
        actionSummary:
          'Obtain the Veer Nari Identity Card from the Zila Sainik Board and process Ex-Gratia, housing, and compassionate employment entitlements.',
        estimatedTimeline: '2–8 weeks',
      },
      {
        stepOrder: 3,
        title: 'Apply for KSB Penury, Education & Marriage Grants',
        schemeId: 'ksb-financial-assistance',
        actionSummary:
          'Submit applications on the KSB portal for monthly penury support, dependent children education grants, and daughter marriage assistance.',
        estimatedTimeline: '4–6 weeks via ZSB',
      },
      {
        stepOrder: 4,
        title: 'Connect with AWWA / AFWWA / NWWA Veer Nari Cell',
        schemeId: 'awwa-afwwa-nwwa',
        actionSummary:
          'Reach out to your service welfare association station cell for vocational skill training, hostel support, and dedicated family mentorship.',
        estimatedTimeline: 'Ongoing station support',
      },
    ],
  },
  {
    id: 'medical-and-wellbeing',
    title: 'Family Healthcare & Mental Well-being',
    description:
      'Complete healthcare access guide spanning routine ECHS polyclinic visits, emergency hospitalization rules, tele-consultation, and confidential counseling.',
    steps: [
      {
        stepOrder: 1,
        title: 'Access Cashless Care via ECHS Polyclinic & Empanelled Hospitals',
        schemeId: 'echs-healthcare',
        actionSummary:
          'Carry your 64 KB ECHS Smart Card for outpatient consultations, medicines, and referrals to empanelled specialist hospitals.',
        estimatedTimeline: 'Immediate with active ECHS Card',
      },
      {
        stepOrder: 2,
        title: 'Use E-Sehat Tele-consultation & 48-Hour Emergency Protocol',
        schemeId: 'e-sehat-teleconsultation',
        actionSummary:
          'Book remote consultations via e-Sanjeevani / ECHS, and in life-threatening emergencies admit to the nearest hospital and notify your ECHS Polyclinic within 48 hours.',
        estimatedTimeline: 'Immediate / within 48 hours of emergency admission',
      },
      {
        stepOrder: 3,
        title: 'Reach 24x7 Confidential Tele-MANAS & Station Counseling',
        schemeId: 'tele-manas-counseling',
        actionSummary:
          'Call toll-free 14416 (Tele-MANAS) anytime in your preferred language or contact your local Station Health Organisation for confidential family counseling.',
        estimatedTimeline: '24x7 immediate access',
      },
    ],
  },
];

/**
 * Resolves a raw playbook into a hydrated playbook with verified scheme URLs.
 * @param {object} playbook - Raw playbook definition.
 * @returns {object} Hydrated playbook object.
 */
function hydratePlaybook(playbook) {
  return {
    id: playbook.id,
    title: playbook.title,
    description: playbook.description,
    steps: playbook.steps.map((step) => {
      const scheme = getSchemeById(step.schemeId);
      return {
        stepOrder: step.stepOrder,
        title: step.title,
        schemeId: step.schemeId,
        actionSummary: step.actionSummary,
        estimatedTimeline: step.estimatedTimeline,
        officialSourceUrl: scheme?.officialSourceUrl || 'https://ksb.gov.in/',
      };
    }),
  };
}

const HYDRATED_PLAYBOOKS = RAW_PLAYBOOKS.map(hydratePlaybook);

/**
 * Returns all curated Life-Event Action Playbooks with verified scheme links.
 * @returns {object[]} Array of all life-event playbooks.
 */
export function getAllPlaybooks() {
  return HYDRATED_PLAYBOOKS;
}

/**
 * Retrieves a single Life-Event Action Playbook by its unique identifier.
 * @param {string} id - Playbook identifier.
 * @returns {object | null} Matching playbook or null if not found.
 */
export function getPlaybookById(id) {
  if (typeof id !== 'string') return null;
  const cleanId = id.trim();
  return HYDRATED_PLAYBOOKS.find((playbook) => playbook.id === cleanId) || null;
}
