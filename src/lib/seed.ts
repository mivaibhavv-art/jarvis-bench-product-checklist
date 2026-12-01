import type { Section, State, Workflow } from '../types'
import { uid } from './utils'

type S = string | [string, string]

const sec = (title: string, steps: S[]): Section => ({
  id: uid(),
  title,
  steps: steps.map((s) =>
    typeof s === 'string' ? { id: uid(), title: s } : { id: uid(), title: s[0], description: s[1] },
  ),
})

let order = 0 // keeps the default stages in this order even when created in the same millisecond
const wf = (w: Omit<Workflow, 'id' | 'createdAt' | 'updatedAt'>): Workflow => ({
  ...w,
  id: uid(),
  createdAt: Date.now() + order++,
  updatedAt: Date.now(),
})

export const makeSeed = (): State => ({
  version: 1,
  projects: [],
  workflows: [
    wf({
      name: 'Model Integration',
      description: 'Take a new speech-to-speech model from its official docs to live on the Play Store.',
      accent: 'violet',
      icon: 'cpu',
      sections: [
        sec('Understand the model', [
          'Read the official docs for the model',
          ['Understand the model architecture', 'For example native speech-to-speech, real-time, or a cascaded system.'],
          'Understand how integration will work on our app side',
        ]),
        sec('Decide', [
          'Check if the architecture is a fit for Jarvis',
          'Decide how we will evaluate the model',
          'Pick the model\'s default female voice',
          'Finalize the voice',
        ]),
        sec('PRD', [
          ['Write the PRD to add the model to the platform', 'Covers how the integration will work and everything the tech team needs.'],
          'PRD shared with the tech team',
        ]),
        sec('Test after integration', [
          'Tech team has integrated the model',
          'Test the model in the app',
          'Model performs well',
          'Model responds properly',
        ]),
        sec('Launch', [
          'Tech team has published the app to the Play Store',
          'App is live on the Play Store and ready to share',
        ]),
      ],
    }),
    wf({
      name: 'Recordings',
      description: 'Plan, record, QC and deliver a voice recording drive.',
      accent: 'rose',
      icon: 'mic',
      sections: [
        sec('Planning', [
          'Define objective & target hours',
          'Finalize script / prompt set',
          'Languages, dialects & speaker demographics locked',
          ['Recording spec agreed', '48 kHz, 16-bit, mono WAV unless stated otherwise.'],
          'Consent form & compensation finalized',
        ]),
        sec('Speaker onboarding', [
          'Recruit & screen speakers',
          'Signed consent collected from every speaker',
          'Mic & room environment check',
          'Guidelines + sample recording shared',
          'Pilot session recorded & reviewed',
        ]),
        sec('Recording', [
          'Room noise-floor check',
          ['Level check', 'No clipping, peaks around −6 dBFS.'],
          'Files follow the naming convention',
          'Raw files backed up the same day',
          'Progress updated in tracker',
        ]),
        sec('QC & delivery', [
          ['Automated QC', 'SNR, clipping, leading/trailing silence, duration.'],
          'Manual spot-check of 10% of files',
          'Transcript alignment verified',
          'Metadata sheet complete',
          'Uploaded to storage & handed off',
          'Speaker payments processed',
        ]),
      ],
    }),
    wf({
      name: 'Ratings',
      description: 'Run a human rating study (MOS, CMOS, A/B) cleanly and reproducibly.',
      accent: 'emerald',
      icon: 'star',
      sections: [
        sec('Setup', [
          'Define rating goal & hypothesis',
          'Select models / systems to compare',
          'Finalize test sentences & prompts',
          ['Choose method', 'MOS, CMOS, A/B preference or MUSHRA.'],
          'Rater guidelines written with examples',
        ]),
        sec('Sample prep', [
          'Generate audio for every system',
          'Loudness-normalize all samples',
          'Anonymize system names & randomize order',
          'Add attention checks / anchors',
          'Verify samples play correctly on the platform',
        ]),
        sec('Raters', [
          'Recruit native-speaker raters',
          'Qualification / calibration round',
          'Tasks configured per rater',
          'Payment set up',
        ]),
        sec('Run & analyze', [
          'Launch & monitor progress',
          'Filter raters who failed attention checks',
          'Compute scores with confidence intervals',
          'Inter-rater agreement checked',
          'Report written & shared',
          'Raw ratings archived',
        ]),
      ],
    }),
    wf({
      name: 'Leaderboard',
      description: 'Build the leaderboard entry for the new model and get it live.',
      accent: 'amber',
      icon: 'trophy',
      sections: [
        sec('Leaderboard', [
          'Add the new model to the leaderboard',
          'Update all the values on the leaderboard',
          'Leaderboard is live',
        ]),
      ],
    }),
    wf({
      name: 'Release',
      description: 'Update the website, post on social media, then the final release.',
      accent: 'sky',
      icon: 'rocket',
      sections: [
        sec('Website', ['Update all the numbers on the website']),
        sec('Social media', ['Create the social media post']),
        sec('Final release', ['Final release done']),
      ],
    }),
  ],
})
