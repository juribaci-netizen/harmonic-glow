import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Privacy Policy — Worktime EPČ',
  description: 'Privacy policy for Worktime EPČ, an independent work-records app for orchestra musicians.',
}

const SUPPORT_EMAIL = 'juribaci@gmail.com'

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-16 text-neutral-900">
      <p className="text-sm font-medium uppercase tracking-widest text-neutral-500">Worktime EPČ</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight">Privacy Policy</h1>
      <p className="mt-3 text-sm text-neutral-500">Last updated: 14 December 2026</p>

      <div className="mt-10 space-y-8 leading-7">
        <p>
          Worktime EPČ is an independent work-records app for orchestra musicians. This policy
          explains what data the app handles.
        </p>

        <section>
          <h2 className="text-xl font-semibold">Data you enter</h2>
          <p className="mt-2">
            The app stores the data you enter to make it work: your profile (name, instrument,
            section), your play / don&apos;t play choices, preparation preferences, timesheet
            entries and your signature image. This data is stored in your account on the
            app&apos;s server so it is available when you sign in.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">Account data</h2>
          <p className="mt-2">
            If you create an account, we store your email address and a securely hashed password.
            We use them only to sign you in.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">What we do not do</h2>
          <ul className="mt-2 list-disc space-y-1 pl-6">
            <li>We do not sell your data.</li>
            <li>We do not use your data for advertising.</li>
            <li>We do not track you across other apps or websites.</li>
            <li>We do not collect location, contacts, photos or health data.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold">Sharing</h2>
          <p className="mt-2">
            Your timesheet PDF is shared only when you choose to send or export it. We do not
            share your data with third parties except the hosting provider that runs the
            app&apos;s server and database.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">Retention and deletion</h2>
          <p className="mt-2">
            Your data stays in your account until you delete it. To delete your account and all
            related data, contact us at the support address below and we will delete it.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">Contact</h2>
          <p className="mt-2">
            Support and privacy questions:{' '}
            <a className="font-medium underline underline-offset-4" href={`mailto:${SUPPORT_EMAIL}`}>
              {SUPPORT_EMAIL}
            </a>
          </p>
        </section>
      </div>

      <nav className="mt-14 flex gap-6 border-t border-neutral-200 pt-6 text-sm">
        <Link className="underline underline-offset-4" href="/support">
          Support
        </Link>
        <Link className="underline underline-offset-4" href="/">
          Worktime EPČ
        </Link>
      </nav>
    </main>
  )
}
