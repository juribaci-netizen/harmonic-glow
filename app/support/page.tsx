import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Support — Worktime EPČ',
  description: 'Support for Worktime EPČ, an independent work-records app for orchestra musicians.',
}

const SUPPORT_EMAIL = 'juribaci@gmail.com'

export default function SupportPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-16 text-neutral-900">
      <p className="text-sm font-medium uppercase tracking-widest text-neutral-500">Worktime EPČ</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight">Support</h1>

      <div className="mt-10 space-y-8 leading-7">
        <p>
          Worktime EPČ helps orchestra musicians keep their service plan, play / don&apos;t play
          choices and monthly EPČ timesheet in one place, with PDF export.
        </p>

        <section>
          <h2 className="text-xl font-semibold">Contact us</h2>
          <p className="mt-2">
            Questions, problems signing in, or a request to delete your account and data? Write to{' '}
            <a className="font-medium underline underline-offset-4" href={`mailto:${SUPPORT_EMAIL}`}>
              {SUPPORT_EMAIL}
            </a>{' '}
            and we will get back to you.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">Common questions</h2>
          <div className="mt-4 space-y-5">
            <div>
              <h3 className="font-semibold">How do I mark whether I play a service?</h3>
              <p className="mt-1">
                Open the work plan and choose Hrám or Nehrám for a whole programme or for
                individual services. Past services from the start of the current month stay
                visible so you can complete them.
              </p>
            </div>
            <div>
              <h3 className="font-semibold">How is individual preparation planned?</h3>
              <p className="mt-1">
                Preparation is planned in 4-hour morning and evening blocks, aiming at a
                40-hour week together with your services.
              </p>
            </div>
            <div>
              <h3 className="font-semibold">How do I export my EPČ timesheet?</h3>
              <p className="mt-1">
                Open the EPČ section, check the form, add your signature and use the print /
                send action to generate the PDF.
              </p>
            </div>
            <div>
              <h3 className="font-semibold">How do I delete my account?</h3>
              <p className="mt-1">
                Email us at the address above from your account email and we will delete your
                account and all related data.
              </p>
            </div>
          </div>
        </section>

        <p className="text-sm text-neutral-500">
          Worktime EPČ is an independent tool and is not an official app of the Slovak
          Philharmonic.
        </p>
      </div>

      <nav className="mt-14 flex gap-6 border-t border-neutral-200 pt-6 text-sm">
        <Link className="underline underline-offset-4" href="/privacy">
          Privacy Policy
        </Link>
        <Link className="underline underline-offset-4" href="/">
          Worktime EPČ
        </Link>
      </nav>
    </main>
  )
}
