import type { Metadata } from "next";
import Link from "next/link";

import { LegalPage, LegalSection } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy · Scribble",
  description:
    "How Scribble handles account, food, workout, and body data.",
};

const CONTACT = "jedidiahonotu@gmail.com";

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="2 January 2027">
      <p>
        This policy explains what Scribble collects, where it is stored, and
        the choices you have. Scribble is a free, open-source fitness PWA for
        workout logging, food logging, body measurements, and steps.
      </p>

      <LegalSection title="Who is responsible">
        <p>
          Scribble is operated by Jedidiah Onotu in London, United Kingdom.
          For privacy questions or requests, email{" "}
          <a href={`mailto:${CONTACT}`} className="underline">
            {CONTACT}
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="Local Mode and accounts">
        <p>
          You can use Scribble without an account. Local Mode keeps your
          profile, food logs, workouts, measurements, and steps on this device
          in the browser&apos;s IndexedDB. That data is not uploaded to
          Scribble&apos;s servers. Clearing site data, or signing out of Local
          Mode, removes the on-device copy.
        </p>
        <p>
          If you create an account, Scribble stores your data in Supabase in
          the EU (eu-west-1) so you can sign in on another device. The app
          still keeps a local copy so logging can work offline, then syncs
          when you are back online.
        </p>
      </LegalSection>

      <LegalSection title="What we collect">
        <p>Depending on how you use Scribble, this can include:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Account details:</strong> email address and password, or
            the name and email Google or Apple share when you sign in with
            those services.
          </li>
          <li>
            <strong>Profile:</strong> display name, sex, date of birth,
            height, units, activity level, goal, and calorie and macro
            targets.
          </li>
          <li>
            <strong>Where you live:</strong> if you have an account, your
            country, and your state or region worked out from your internet
            connection. Scribble shows foods from your country first and counts
            how many people are in each place. It does not save your address,
            your exact location, or your IP address with this.
          </li>
          <li>
            <strong>Logs you enter:</strong> foods and meals (calories and
            macros are copied at the time you log them), custom foods and
            recipes, workouts and sets, body measurements such as weight,
            waist, chest, arm, and body fat, and daily step counts.
          </li>
          <li>
            <strong>Steps from Apple Health:</strong> if you use the Apple
            Health shortcut, Scribble receives the step count and date you
            send. Scribble does not connect to Apple Health or Google Fit
            directly.
          </li>
          <li>
            <strong>Technical data:</strong> essential cookies that keep you
            signed in, and standard hosting logs such as IP address and
            browser type that Vercel processes to run the site.
          </li>
          <li>
            <strong>Visit counts:</strong> which page was opened, the site
            you came from, your country, and your device and browser type.
            This sets no cookies, and never includes your name, your email,
            or anything you log or search for.
          </li>
        </ul>
        <p>
          Food, workout, measurement, and step logs can reveal information
          about your health. Scribble uses that data only to run the features
          you asked for.
        </p>
      </LegalSection>

      <LegalSection title="How we use it">
        <ul className="list-disc space-y-2 pl-5">
          <li>To provide logging, targets, history, and sync.</li>
          <li>To sign you in and send account emails such as confirmation or password reset.</li>
          <li>To look up nutrition facts when you search or scan a barcode.</li>
          <li>
            To keep the service running, including daily aggregate counts
            (for example how many people logged food). Admins cannot open
            another person&apos;s diary.
          </li>
        </ul>
        <p>
          Scribble does not show ads and does not sell your personal data.
        </p>
      </LegalSection>

      <LegalSection title="Services we use">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Supabase</strong> stores accounts and signed-in app data
            in the EU (eu-west-1) and handles email, Google, and Apple
            sign-in.
          </li>
          <li>
            <strong>Google</strong> and <strong>Apple</strong> process
            sign-in if you choose those buttons. Their own privacy policies
            apply to that step.
          </li>
          <li>
            <strong>Vercel</strong> hosts the website and counts visits to it.
          </li>
          <li>
            <strong>Resend</strong> delivers account emails (confirmation and
            password reset) through Supabase. Scribble does not send
            marketing email.
          </li>
          <li>
            <strong>USDA FoodData Central</strong> receives the food search
            text you submit from Scribble&apos;s server. Your diary is not
            sent with that lookup.
          </li>
          <li>
            <strong>Open Food Facts</strong> receives barcode lookups, and
            search text when Scribble looks up packaged foods, from your
            browser. Those requests include a Scribble User-Agent with a
            contact address, as Open Food Facts asks.
          </li>
        </ul>
        <p>
          If you use voice logging, your browser&apos;s speech recognition
          turns speech into text. That processing is done by the browser or
          device maker, not by a Scribble server.
        </p>
        <p>
          Some of these providers may process data outside the UK. Where that
          happens, they do so under their own terms and transfer safeguards.
        </p>
      </LegalSection>

      <LegalSection title="Cookies">
        <p>
          Scribble uses essential cookies only: a session cookie when you
          sign in, and Local Mode cookies that remember the on-device
          session. There are no advertising or analytics cookies.
        </p>
      </LegalSection>

      <LegalSection title="How long we keep data">
        <p>
          Local Mode data stays on your device until you sign out of Local
          Mode or clear the site data.
        </p>
        <p>
          Account data stays until you delete it. Open Me and tap Delete my
          account to remove your account and everything saved with it. If you
          can&apos;t sign in, email{" "}
          <a href={`mailto:${CONTACT}`} className="underline">
            {CONTACT}
          </a>{" "}
          from the address on the account and ask for deletion. We will
          delete the account and the personal data stored with it, unless we
          must keep something to meet a legal duty.
        </p>
      </LegalSection>

      <LegalSection title="Your UK GDPR rights">
        <p>
          If UK GDPR applies to you, you can ask to access, correct, delete,
          or restrict your personal data, object to certain processing, or
          receive a copy of data you provided. Email{" "}
          <a href={`mailto:${CONTACT}`} className="underline">
            {CONTACT}
          </a>
          . You can also complain to the UK Information Commissioner&apos;s
          Office at{" "}
          <a
            href="https://ico.org.uk"
            className="underline"
            target="_blank"
            rel="noreferrer"
          >
            ico.org.uk
          </a>
          .
        </p>
        <p>
          We process account and log data to provide the service you signed
          up for, and hosting logs to keep the site secure and available.
          Health-related logs are processed because you choose to enter them
          to use Scribble.
        </p>
      </LegalSection>

      <LegalSection title="Children">
        <p>
          Scribble is not directed at children under 13. We do not knowingly
          collect personal data from children under 13. If you believe a
          child has created an account, email us and we will delete it.
        </p>
      </LegalSection>

      <LegalSection title="Not medical advice">
        <p>
          Calorie, macro, burn, and training figures in Scribble are
          estimates for personal logging. They are not medical advice,
          diagnosis, or treatment.
        </p>
      </LegalSection>

      <LegalSection title="Changes">
        <p>
          If this policy changes, we will update the date at the top of this
          page. Continued use of Scribble after a change means you accept
          the updated policy.
        </p>
        <p>
          See also the{" "}
          <Link href="/terms" className="underline">
            Terms of Service
          </Link>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
