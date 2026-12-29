import type { Metadata } from "next";
import Link from "next/link";

import { LegalPage, LegalSection } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Terms of Service · Scribble",
  description: "The terms for using the Scribble fitness PWA.",
};

const CONTACT = "jedidiahonotu@gmail.com";

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service" updated="29 December 2026">
      <p>
        These terms apply when you use Scribble, a free, open-source fitness
        PWA for workouts, food logging, body measurements, and steps. By
        using Scribble you agree to these terms and to the{" "}
        <Link href="/privacy" className="underline">
          Privacy Policy
        </Link>
        .
      </p>

      <LegalSection title="Who provides Scribble">
        <p>
          Scribble is operated by Jedidiah Onotu in London, United Kingdom.
          Contact:{" "}
          <a href={`mailto:${CONTACT}`} className="underline">
            {CONTACT}
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="The service">
        <p>
          Scribble is provided free of charge. You can try it on this device
          without an account (Local Mode), or create an account with email
          and password, Google, or Apple. Features may change as the app is
          improved. We may suspend or stop the service, for example if
          hosting or a free-tier provider is no longer available.
        </p>
      </LegalSection>

      <LegalSection title="Accounts">
        <p>
          You are responsible for the email address and password on your
          account, and for activity under that account. Tell us if you think
          someone else has used it. You must be at least 13 years old to
          create an account.
        </p>
        <p>
          Local Mode data lives only in this browser. If you clear site data
          or sign out of Local Mode, that on-device history is removed and
          cannot be recovered from Scribble&apos;s servers.
        </p>
      </LegalSection>

      <LegalSection title="Your logs">
        <p>
          You keep ownership of the food, workout, measurement, and step
          data you enter. You give Scribble permission to store and process
          that data so the app can show your diary, targets, and history,
          and so signed-in data can sync.
        </p>
        <p>
          Nutrition values from Scribble&apos;s library, USDA FoodData
          Central, and Open Food Facts can be incomplete or wrong. Check
          labels when accuracy matters.
        </p>
      </LegalSection>

      <LegalSection title="Acceptable use">
        <p>You agree not to:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>break the law or interfere with the service;</li>
          <li>try to access another person&apos;s account or data;</li>
          <li>probe, overload, or disrupt Scribble or its providers;</li>
          <li>upload malware or automated traffic that harms the service.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Not medical advice">
        <p>
          Scribble is a logging tool. Calorie targets, macro splits,
          estimated burn, estimated 1RM, and similar figures are estimates.
          They are not medical, dietary, or training advice. Talk to a
          qualified professional before changing how you eat or train,
          especially if you have a health condition.
        </p>
      </LegalSection>

      <LegalSection title="Open source">
        <p>
          The Scribble source code is public. Using the hosted app is still
          subject to these terms. Third-party food data and exercise media
          keep their own licences, as noted on the About page.
        </p>
      </LegalSection>

      <LegalSection title="Disclaimer">
        <p>
          Scribble is provided as-is. To the extent the law allows, we do
          not promise that the service will be uninterrupted, error-free, or
          that every nutrition or training figure will be accurate. Nothing
          in these terms limits liability for death or personal injury
          caused by negligence, fraud, or any other liability that UK law
          does not allow to be limited.
        </p>
      </LegalSection>

      <LegalSection title="Ending use">
        <p>
          You can stop using Scribble at any time. Sign out of Local Mode to
          clear on-device data. There is no in-app delete-account button
          yet; email{" "}
          <a href={`mailto:${CONTACT}`} className="underline">
            {CONTACT}
          </a>{" "}
          to ask us to delete a signed-in account. We may suspend an account
          that breaks these terms.
        </p>
      </LegalSection>

      <LegalSection title="Changes">
        <p>
          If these terms change, we will update the date at the top of this
          page. Continued use after a change means you accept the updated
          terms.
        </p>
      </LegalSection>

      <LegalSection title="Law">
        <p>
          These terms are governed by the laws of England and Wales. Courts
          in England and Wales have jurisdiction, without affecting any
          mandatory consumer rights you have where you live.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
