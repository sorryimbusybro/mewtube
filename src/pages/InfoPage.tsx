import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'

const REPO = 'https://github.com/sorryimbusybro/mewtube'
const ISSUES = `${REPO}/issues`

interface InfoSection {
  heading?: string
  paragraphs?: ReactNode[]
  bullets?: ReactNode[]
}

interface InfoContent {
  title: string
  sections: InfoSection[]
}

const CONTENT: Record<string, InfoContent> = {
  about: {
    title: 'About Mewtube',
    sections: [
      {
        paragraphs: [
          'Mewtube is an open-source video platform inspired by YouTube. It is built and maintained by Manish.',
          'It runs in demo mode with bundled data and browser storage, or connects to your own Supabase project for real accounts, database, and storage.',
          'Mewtube is not affiliated with YouTube or Google. It is an independent open-source project.',
        ],
        bullets: [
          <>Source code: <a href={REPO} target="_blank" rel="noreferrer" className="text-link hover:underline">{REPO}</a></>,
          'No analytics or tracking are included in demo mode.',
          'Data stays in your browser or in your own Supabase project.',
        ],
      },
    ],
  },
  press: {
    title: 'Press',
    sections: [
      {
        paragraphs: [
          'Mewtube is an open-source project. There is no press office or media kit beyond the repository.',
          'Project facts:',
        ],
        bullets: [
          'Name: Mewtube',
          'Type: open-source YouTube-style video platform',
          'Maintainer: Manish',
          <>Repository: <a href={REPO} target="_blank" rel="noreferrer" className="text-link hover:underline">{REPO}</a></>,
          'Stack: React, Vite, TypeScript, Tailwind CSS, optional Supabase',
          'Modes: demo mode without keys; optional Supabase mode',
          'Features: home feed, search, watch page, Shorts, channels, comments, likes, subscriptions, playlists, history, uploads, dark and light themes',
        ],
      },
      {
        paragraphs: ['For screenshots or details, use the GitHub repository. No usage statistics or adoption claims are made.'],
      },
    ],
  },
  copyright: {
    title: 'Copyright',
    sections: [
      {
        paragraphs: [
          'Mewtube is an open-source project maintained by Manish.',
          'Demo videos are sample or public video URLs used for demonstration. If you are a rights holder and believe content in the demo data infringes your copyright, open a GitHub issue with the video id and your contact details. We will review and remove or replace the item.',
          'Uploads belong to the user who uploaded them. Do not upload content you do not have the right to share.',
          'This page is not legal advice.',
        ],
      },
    ],
  },
  contact: {
    title: 'Contact us',
    sections: [
      {
        paragraphs: [
          'Mewtube is maintained by Manish.',
          'The best way to reach the project is through GitHub issues.',
        ],
        bullets: [
          <>Issues and feature requests: <a href={ISSUES} target="_blank" rel="noreferrer" className="text-link hover:underline">{ISSUES}</a></>,
          'Use issues for bug reports, questions, and security concerns.',
          'There is no separate support team or phone number.',
        ],
      },
    ],
  },
  creators: {
    title: 'Creators',
    sections: [
      {
        paragraphs: [
          'Anyone can become a creator by signing in. In demo mode, sign in creates a local session in your browser.',
          'Each signed-in user gets a channel automatically.',
          'You can upload a video file or paste a video URL, add a title, description, tags, category, and thumbnail, and choose visibility (private, unlisted, or public).',
          'Videos can be added to playlists.',
          'In demo mode, uploaded files play from a temporary browser link and may not survive a reload. Use a video URL for durable links. With Supabase, files are stored in your project.',
          'There is no monetization or partner program.',
        ],
      },
    ],
  },
  advertise: {
    title: 'Advertise',
    sections: [
      {
        paragraphs: [
          'Mewtube does not show ads and does not sell advertising space.',
          'There is no ad network, sponsored placement, or promoted video feature.',
          'If you want to support the project, star or contribute on GitHub.',
        ],
      },
    ],
  },
  developers: {
    title: 'Developers',
    sections: [
      {
        paragraphs: [
          'Source code and setup instructions are in the GitHub repository.',
        ],
        bullets: [
          <>Repository: <a href={REPO} target="_blank" rel="noreferrer" className="text-link hover:underline">{REPO}</a></>,
          'Stack: React 19, Vite, TypeScript, Tailwind CSS v4, React Router, optional Supabase',
          'Run locally: npm install, then npm run dev',
          'Build: npm run build. Typecheck: npm run typecheck. Lint: npm run lint',
          'Optional Supabase: set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY. Without them, demo mode works.',
          'Contributions and issues are welcome via GitHub.',
        ],
      },
    ],
  },
  terms: {
    title: 'Terms of Service',
    sections: [
      {
        paragraphs: [
          'Mewtube is a demo and open-source project provided as is, without warranty.',
          'You are responsible for content you upload and for your account credentials.',
          'Do not use Mewtube to upload illegal, harmful, or infringing content.',
          'Demo mode stores data in your browser; clearing site data removes it. Supabase mode stores data in your own Supabase project.',
          'These terms may change as the project changes. They are not legal advice.',
        ],
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    sections: [
      {
        paragraphs: [
          'Mewtube does not include analytics or advertising trackers.',
          'Demo mode stores your session, preferences, upload metadata, and activity in browser localStorage on your device.',
          'Supabase mode stores account and content data in your own Supabase project, controlled by you.',
          'No data is sold. You can remove demo data from Settings or by clearing site data.',
          'This is a project privacy note, not a certified compliance statement.',
        ],
      },
    ],
  },
  policy: {
    title: 'Policy & Safety',
    sections: [
      {
        paragraphs: ['Mewtube is meant for respectful use. Do not upload or share:'],
        bullets: [
          'hate speech or harassment',
          'sexual content involving minors',
          'illegal content or instructions',
          'malware or deceptive links',
          'spam or impersonation',
          'content that infringes copyright',
        ],
      },
      {
        paragraphs: [
          'Reporting from a video menu is available; reports are handled manually through GitHub issues.',
          'These guidelines may change.',
        ],
      },
    ],
  },
  'how-it-works': {
    title: 'How Mewtube works',
    sections: [
      {
        paragraphs: [
          'Mewtube has two modes.',
          'Demo mode uses bundled data and stores your activity in browser localStorage. No keys are needed.',
          'Supabase mode uses your own Supabase project for auth, database, and storage. Set the two VITE_ environment variables to enable it.',
          'The data layer is shared, so features work in both modes.',
          'Features include search, a watch page with up next, Shorts, comments, likes, subscriptions, playlists, history, uploads, and themes.',
        ],
      },
    ],
  },
  'test-features': {
    title: 'Test new features',
    sections: [
      {
        paragraphs: ['Mewtube includes features you can try today:'],
        bullets: [
          'optional email and password auth with Supabase',
          'video upload and channel pages',
          'Shorts vertical player',
          'search with filters',
          'playlists, history, and liked videos',
          'dark and light themes',
          'responsive layout',
        ],
      },
      {
        paragraphs: ['If something breaks, report it on GitHub issues. There are no hidden experiments beyond the features listed here.'],
      },
    ],
  },
}

/** /about, /press, ... — simple YouTube-style info pages. */
export function InfoPage({ slug }: { slug: string }) {
  const content = CONTENT[slug] ?? {
    title: 'Mewtube',
    sections: [{ paragraphs: ['This page is not available.'] }],
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 pb-16 sm:py-10">
      <Link
        to="/"
        className="text-text-secondary hover:text-text mb-6 inline-flex items-center gap-1.5 text-sm font-medium"
      >
        ← Back to Home
      </Link>
      <h1 className="text-text text-2xl font-bold sm:text-3xl">{content.title}</h1>
      <div className="mt-6 flex flex-col gap-6">
        {content.sections.map((section, index) => (
          <section key={index} className="flex flex-col gap-3">
            {section.heading && (
              <h2 className="text-text text-lg font-semibold">{section.heading}</h2>
            )}
            {section.paragraphs?.map((paragraph, paragraphIndex) => (
              <p key={paragraphIndex} className="text-text-secondary text-sm leading-6 sm:text-base">
                {paragraph}
              </p>
            ))}
            {section.bullets && (
              <ul className="text-text-secondary list-disc space-y-1 pl-5 text-sm leading-6 sm:text-base">
                {section.bullets.map((bullet, bulletIndex) => (
                  <li key={bulletIndex}>{bullet}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </div>
  )
}
