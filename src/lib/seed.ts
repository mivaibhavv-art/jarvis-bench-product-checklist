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

const wf = (w: Omit<Workflow, 'id' | 'createdAt' | 'updatedAt'>): Workflow => ({
  ...w,
  id: uid(),
  createdAt: Date.now(),
  updatedAt: Date.now(),
})

export const makeSeed = (): State => ({
  version: 1,
  projects: [],
  workflows: [
    wf({
      name: 'Model Integration',
      description: 'Bring a new speech-to-speech / TTS model into our stack, end to end.',
      accent: 'violet',
      icon: 'cpu',
      sections: [
        sec('Scoping & access', [
          ['Define model, version & provider', 'Exact model ID / checkpoint and why we are adding it.'],
          ['API keys stored in secrets manager', 'Never in code, notebooks or Slack.'],
          'Check rate limits, quotas & pricing',
          'Confirm supported languages & locales',
          ['Document audio I/O formats', 'Sample rate, codec, channels, bit depth, streaming vs batch.'],
        ]),
        sec('Integration', [
          'Implement adapter behind the common model interface',
          ['Streaming & latency handling', 'Measure time-to-first-audio.'],
          'Error handling, retries & timeouts',
          'Map voices / speakers & generation parameters',
          'Log request IDs & metadata for every call',
        ]),
        sec('Validation', [
          'Smoke test across all target languages',
          ['Measure latency (TTFA, RTF)', 'Record p50 / p95.'],
          ['Audio quality sanity check', 'Clipping, silences, truncation, sample-rate mismatch.'],
          'Run the standard eval set',
          'Compare against the current baseline model',
        ]),
        sec('Launch', [
          'Add model to the eval & rating pipeline config',
          'Update model registry & docs',
          'Cost estimate approved',
          'Stakeholder sign-off',
          'Monitoring & alerts set up',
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
  ],
})
