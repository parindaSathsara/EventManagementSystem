import type { Metadata } from 'next';
import Link from 'next/link';
import { BellRing, CreditCard, EyeOff, Mail, ShieldCheck, UserRound } from 'lucide-react';

/**
 * Privacy & Refund Policy.
 *
 * Plain server component — no data fetching, so it renders statically and
 * stays readable even if the API is down. Every statement here describes what
 * the platform actually does today (guest follows on a device id, anonymous
 * view beacons, local + remote notifications, third-party ticketing). If that
 * behaviour changes, change this page in the same commit and bump UPDATED.
 */

const UPDATED = '16 December 2026';
const CONTACT_EMAIL = 'support@eventsstage.com';
const SITE = 'eventsstage.com';

export const metadata: Metadata = {
  title: 'Privacy & Refund Policy',
  description: 'How Stage collects, uses and protects your information, and how tickets, refunds and cancellations work for events listed on Stage.',
};

const SECTIONS = [
  { id: 'who-we-are', label: 'Who we are' },
  { id: 'scope', label: 'What this policy covers' },
  { id: 'collect', label: 'Information we collect' },
  { id: 'use', label: 'How we use it' },
  { id: 'legal-basis', label: 'Why we are allowed to' },
  { id: 'notifications', label: 'Alerts & notifications' },
  { id: 'sharing', label: 'Who we share it with' },
  { id: 'refunds', label: 'Tickets, payments & refunds' },
  { id: 'retention', label: 'How long we keep it' },
  { id: 'security', label: 'Keeping it safe' },
  { id: 'rights', label: 'Your rights & choices' },
  { id: 'children', label: 'Children' },
  { id: 'transfers', label: 'Where data is stored' },
  { id: 'third-party', label: 'Links to other sites' },
  { id: 'changes', label: 'Changes to this policy' },
  { id: 'contact', label: 'Contact us' },
];

const HIGHLIGHTS = [
  { icon: UserRound, title: 'No account needed to browse', copy: 'Discover events and follow organizers without signing up. Follows live on your device.' },
  { icon: CreditCard, title: 'We never take your payment', copy: 'Tickets are sold by organizers through their ticketing partners. Stage never sees your card.' },
  { icon: EyeOff, title: 'We never sell your data', copy: 'No data brokers, no advertising networks, no selling your information to anyone.' },
  { icon: BellRing, title: 'You control alerts', copy: 'Turn event reminders and announcements on or off at any time from the Alerts page.' },
];

const REFUND_CASES = [
  { situation: 'Event is cancelled', outcome: 'You should get a full refund of the ticket price from the organizer or ticketing platform. We mark the event as cancelled and tell its followers.' },
  { situation: 'Event is postponed or rescheduled', outcome: 'Your ticket usually stays valid for the new date. If you can’t make the new date, the organizer’s refund policy decides whether you can get your money back.' },
  { situation: 'Venue or time changes', outcome: 'Usually not a reason for a refund on its own, unless the organizer says so or the change is significant (for example, a different city).' },
  { situation: 'Lineup changes or “Revealed Soon” acts', outcome: 'Lineups can change. Artist changes are usually not a reason for a refund, unless the organizer’s terms say otherwise.' },
  { situation: 'You can no longer attend', outcome: 'This depends entirely on the organizer’s and ticketing platform’s policy. Some allow refunds or transfers; many tickets are non-refundable.' },
  { situation: 'Free reservation in the Stage app', outcome: 'No payment is taken, so there is nothing to refund. You can simply skip it, and the organizer may release your spot.' },
];

export default function PrivacyPage() {
  return (
    <div className="page-shell legal-shell">
      <header className="page-heading legal-heading">
        <p className="eyebrow">Legal</p>
        <h1>Privacy &amp; Refund Policy</h1>
        <p>
          Stage helps you discover live events in Sri Lanka and follow the people who put them on. This policy
          explains, in plain language, what information we collect, why, and what you can do about it. It also
          explains how tickets, refunds and cancellations work for events you find on Stage.
        </p>
        <p className="legal-updated"><ShieldCheck size={15} /> Last updated {UPDATED}</p>
      </header>

      <section className="legal-highlights" aria-label="Policy at a glance">
        {HIGHLIGHTS.map(({ icon: Icon, title, copy }) => (
          <article className="legal-highlight" key={title}>
            <span className="legal-highlight-icon"><Icon size={18} /></span>
            <h2>{title}</h2>
            <p>{copy}</p>
          </article>
        ))}
      </section>

      <div className="legal-layout">
        <nav className="legal-toc" aria-label="On this page">
          <p className="eyebrow">On this page</p>
          <ol>
            {SECTIONS.map((section, index) => (
              <li key={section.id}>
                <a href={`#${section.id}`}><span>{String(index + 1).padStart(2, '0')}</span>{section.label}</a>
              </li>
            ))}
          </ol>
        </nav>

        <article className="legal-body">
          <section id="who-we-are">
            <h2><span>01</span>Who we are</h2>
            <p>
              Stage (&ldquo;Stage&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;) runs the website at {SITE}, the
              Stage mobile app, and the organizer studio where event companies and artists publish their events.
              We are responsible for the personal information described in this policy, and we handle it in line
              with Sri Lanka&apos;s Personal Data Protection Act, No. 9 of 2022, and other laws that apply to us.
            </p>
          </section>

          <section id="scope">
            <h2><span>02</span>What this policy covers</h2>
            <p>This policy applies when you:</p>
            <ul>
              <li>browse events, organizers and artists on our website or app, with or without an account;</li>
              <li>follow an organizer, save an event or turn on alerts;</li>
              <li>create an account, or run an organizer profile and publish events in the studio;</li>
              <li>contact us for help.</li>
            </ul>
            <p>
              It does not cover the websites of ticketing platforms, organizers or social networks that we link to.
              They have their own policies, which we encourage you to read.
            </p>
          </section>

          <section id="collect">
            <h2><span>03</span>Information we collect</h2>
            <h3>Information you give us</h3>
            <ul>
              <li><strong>Account details</strong>: your name, email address and password if you create an account. We store passwords only in a securely hashed form and can never see them. You may also add a phone number, city and profile photo.</li>
              <li><strong>Organizer profiles and events</strong>: if you publish on Stage, we collect the profile name, photo, bio, category and social media links you add, along with event details, flyers, images, lineups, venues, ticket prices and ticket links.</li>
              <li><strong>Messages</strong>: what you tell us when you email or contact us for support.</li>
            </ul>
            <h3>Information collected automatically</h3>
            <ul>
              <li><strong>A random device or visitor ID</strong>: when you first visit or install the app, your browser or device creates a random ID. It is not linked to your name, and it lets you follow organizers and receive alerts without an account.</li>
              <li><strong>Follows and saves</strong>: which organizers you follow and which events you save, linked to that ID (or to your account if you are signed in).</li>
              <li><strong>Usage information</strong>: which pages, events and organizer profiles are opened, when, from which website you arrived (the referrer), and whether you used the website or the app. We use this to count views and unique visitors.</li>
              <li><strong>Security and activity logs</strong>: when you sign in or take actions such as creating or editing events, we record the action, time, IP address and browser or device type. This protects accounts and helps us investigate misuse.</li>
              <li><strong>Notification details</strong>: if you allow notifications in the app, we store a push token issued by Apple or Google, along with your platform, app version, alert preference and when the app was last opened.</li>
            </ul>
            <h3>Information stored on your device</h3>
            <p>
              We use your browser&apos;s local storage and the app&apos;s on-device storage, not advertising cookies,
              to remember your visitor ID, your follows, which alerts you have already seen, your notification choice
              and, if you are signed in, your sign-in session. We do not use third-party advertising or cross-site
              tracking cookies.
            </p>
            <h3>Information we do not collect</h3>
            <p>
              We do not collect or store payment card details, bank details or ticket payment records. These go
              directly to the ticketing platform you choose to buy from (see{' '}
              <a href="#refunds">Tickets, payments &amp; refunds</a>). We do not collect your precise location.
            </p>
          </section>

          <section id="use">
            <h2><span>04</span>How we use your information</h2>
            <ul>
              <li>To run Stage: show events, remember your follows and saves, and keep you signed in.</li>
              <li>To send the alerts you asked for, such as countdown reminders for followed events and announcements when an organizer you follow publishes, updates or cancels an event.</li>
              <li>To let organizers publish and manage their events and profiles.</li>
              <li>To show organizers totals such as follower counts and how many people viewed their events. These are counts only and never identify you.</li>
              <li>To understand which features and events people use, so we can improve Stage.</li>
              <li>To keep Stage safe: prevent fraud, spam and abuse, review content, and secure accounts.</li>
              <li>To answer your questions and support requests.</li>
              <li>To meet our legal obligations.</li>
            </ul>
            <p>We do not use your information for targeted advertising, and we do not make automated decisions about you that have legal or similarly significant effects.</p>
          </section>

          <section id="legal-basis">
            <h2><span>05</span>Why we are allowed to use it</h2>
            <p>We only process personal information when we have a lawful reason to, namely:</p>
            <ul>
              <li><strong>To provide the service you asked for</strong>: your account, follows, alerts and organizer tools.</li>
              <li><strong>Your consent</strong>: for example, push notifications, which you can withdraw at any time.</li>
              <li><strong>Our legitimate interests</strong>: keeping Stage secure, preventing abuse and measuring usage in aggregate, in ways that do not override your rights.</li>
              <li><strong>Legal obligations</strong>: when the law requires us to keep or disclose information.</li>
            </ul>
          </section>

          <section id="notifications">
            <h2><span>06</span>Alerts &amp; notifications</h2>
            <p>
              When you follow an organizer, the app may ask permission to send notifications. Event reminders (for
              example five days and one day before an event you follow) are scheduled on your own device. Announcements
              about new, updated or cancelled events are sent through Apple&apos;s and Google&apos;s push services.
            </p>
            <p>
              You can turn alerts off at any time from the <Link href="/alerts">Alerts</Link> page or your device
              settings. When you do, we stop sending announcements to your device and the app cancels any reminders it
              has scheduled. We do not send marketing messages through notifications.
            </p>
          </section>

          <section id="sharing">
            <h2><span>07</span>Who we share it with</h2>
            <p><strong>We do not sell, rent or trade your personal information.</strong> We share it only in these situations:</p>
            <ul>
              <li><strong>Service providers</strong> who help us run Stage, under contracts that limit how they can use the data: cloud hosting (Google Cloud) and push delivery (Expo, Google Firebase Cloud Messaging and Apple Push Notification service).</li>
              <li><strong>Organizers</strong> receive aggregate figures such as follower counts and event views. They do not receive your name, email or device ID through Stage.</li>
              <li><strong>Public content</strong>: organizer profiles, events, lineups and flyers are published so anyone can see them.</li>
              <li><strong>Legal reasons</strong>: when we are required to by law, a court order or a lawful request from authorities, or when it is necessary to protect the rights, safety or property of our users, the public or Stage.</li>
              <li><strong>Business changes</strong>: if Stage is merged, acquired or reorganised, your information may be transferred under the same protections described here, and we will let you know.</li>
            </ul>
            <p>When you tap <em>Buy Now</em> on an event, you leave Stage for the ticketing platform. We do not send them your personal information. Anything you provide there is governed by their privacy policy.</p>
          </section>

          <section id="refunds" className="legal-callout">
            <h2><span>08</span>Tickets, payments &amp; refunds</h2>
            <h3>Stage is where you find events, not where you pay for them</h3>
            <p>
              Stage lists events and links to the ticketing platform the organizer has chosen. Tickets are sold by
              the <strong>event organizer</strong>, usually through a <strong>third-party ticketing platform</strong>.
              Stage is not the seller of tickets, does not process payments and never holds your money. Your purchase
              is an agreement between you, the organizer and the ticketing platform.
            </p>
            <p>
              <strong>This means refunds, exchanges and transfers are handled by the organizer or the ticketing
              platform you bought from, under their terms.</strong> Stage cannot issue refunds for tickets bought
              elsewhere. Please read the organizer&apos;s and platform&apos;s refund terms before you buy.
            </p>

            <h3>What usually happens</h3>
            <div className="legal-table" role="table" aria-label="Common refund situations">
              <div className="legal-table-row legal-table-head" role="row">
                <span role="columnheader">Situation</span>
                <span role="columnheader">What to expect</span>
              </div>
              {REFUND_CASES.map((item) => (
                <div className="legal-table-row" role="row" key={item.situation}>
                  <strong role="cell">{item.situation}</strong>
                  <span role="cell">{item.outcome}</span>
                </div>
              ))}
            </div>
            <p className="legal-note">
              This table is a general guide. The organizer&apos;s and ticketing platform&apos;s published terms always
              decide the outcome. Booking, service or payment fees charged by a ticketing platform may not be
              refundable.
            </p>

            <h3>How to request a refund</h3>
            <ol>
              <li>Find your ticket confirmation email or receipt. It shows which platform sold the ticket.</li>
              <li>Contact that ticketing platform or the organizer directly, using the details on your receipt or the event page, and include your order number.</li>
              <li>Refunds are returned to your original payment method on the platform&apos;s timeline. This often takes 7 to 14 working days, depending on your bank.</li>
            </ol>

            <h3>Our commitment</h3>
            <ul>
              <li>We expect every organizer on Stage to offer a full refund of the ticket price when an event is cancelled, and to keep event details accurate and up to date.</li>
              <li>When an organizer cancels or changes an event, we update the listing and alert people who follow them.</li>
              <li>If an organizer does not respond or will not honour a cancellation, <a href={`mailto:${CONTACT_EMAIL}`}>tell us</a>. We cannot refund you ourselves, but we will contact the organizer, help where we can, and may remove organizers who repeatedly fail to honour their obligations.</li>
              <li>If you paid by card and cannot resolve a problem with the seller, you may also be able to dispute the charge with your bank or card issuer.</li>
            </ul>

            <h3>Stage&apos;s own services</h3>
            <p>
              Browsing, following organizers and receiving alerts on Stage is free, so there is nothing to refund. If
              we introduce paid features for organizers in the future, their pricing and refund terms will be shown
              clearly before you pay.
            </p>
          </section>

          <section id="retention">
            <h2><span>09</span>How long we keep it</h2>
            <ul>
              <li><strong>Account and organizer data</strong>: for as long as your account is active. When you ask us to delete your account, we delete or anonymise it within 30 days, except where we must keep certain records by law.</li>
              <li><strong>Guest follows and notification details</strong>: until you unfollow, turn alerts off, clear your browser storage or uninstall the app. Devices that stop using Stage for a long period are removed.</li>
              <li><strong>Security and activity logs</strong>: kept for up to 12 months, then deleted.</li>
              <li><strong>Usage information</strong>: kept for up to 24 months. After that we keep only totals that cannot identify anyone.</li>
              <li><strong>Published events</strong>: past events may stay visible as part of an organizer&apos;s history unless the organizer removes them.</li>
            </ul>
          </section>

          <section id="security">
            <h2><span>10</span>Keeping it safe</h2>
            <p>
              We protect your information with encryption in transit (HTTPS), hashed passwords, access controls that
              limit staff access to what their role requires, and monitoring of administrative activity. No online
              service can be completely secure, but we work to protect your data. If a breach affects your personal
              information, we will tell you and the relevant authorities as the law requires.
            </p>
          </section>

          <section id="rights">
            <h2><span>11</span>Your rights &amp; choices</h2>
            <p>Subject to applicable law, you have the right to:</p>
            <ul>
              <li><strong>Access</strong> the personal information we hold about you;</li>
              <li><strong>Correct</strong> information that is inaccurate or incomplete;</li>
              <li><strong>Delete</strong> your account and personal information;</li>
              <li><strong>Withdraw consent</strong>, for example for notifications, at any time;</li>
              <li><strong>Object to or restrict</strong> certain processing;</li>
              <li><strong>Receive a copy</strong> of your information in a commonly used format.</li>
            </ul>
            <p>Things you can do right away:</p>
            <ul>
              <li>Edit your profile from <Link href="/account">My account</Link>.</li>
              <li>Turn alerts on or off from <Link href="/alerts">Alerts</Link>.</li>
              <li>Clear your guest follows and visitor ID by clearing this site&apos;s data in your browser, or by uninstalling the app.</li>
            </ul>
            <p>
              For anything else, including deleting your account, email{' '}
              <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. We may need to verify your identity first, and
              we will respond within 21 working days. If you are not satisfied with our response, you can complain
              to Sri Lanka&apos;s Data Protection Authority.
            </p>
          </section>

          <section id="children">
            <h2><span>12</span>Children</h2>
            <p>
              Stage is not intended for children under 16, and we do not knowingly collect their personal information.
              Many events are age-restricted, and organizers set and enforce their own entry rules. If you believe a
              child has given us personal information, contact us and we will delete it.
            </p>
          </section>

          <section id="transfers">
            <h2><span>13</span>Where data is stored</h2>
            <p>
              Stage is hosted on Google Cloud, and our service providers may process data in countries outside Sri
              Lanka. When information is transferred abroad, we rely on providers that keep it protected to a standard
              consistent with this policy and with Sri Lankan law.
            </p>
          </section>

          <section id="third-party">
            <h2><span>14</span>Links to other sites</h2>
            <p>
              Event pages link to ticketing platforms, and organizer profiles link to Instagram, Facebook, TikTok and
              other sites. We are not responsible for how those services handle your information, so please check
              their privacy policies before you share anything with them.
            </p>
          </section>

          <section id="changes">
            <h2><span>15</span>Changes to this policy</h2>
            <p>
              We may update this policy as Stage changes or the law changes. We will change the &ldquo;last
              updated&rdquo; date above, and if the changes are significant, we will let you know on the website or in
              the app before they take effect.
            </p>
          </section>

          <section id="contact">
            <h2><span>16</span>Contact us</h2>
            <p>Questions about privacy, your data, or a ticket problem you cannot resolve with an organizer? We are happy to help.</p>
            <a className="legal-contact" href={`mailto:${CONTACT_EMAIL}`}>
              <span className="legal-highlight-icon"><Mail size={18} /></span>
              <span><strong>{CONTACT_EMAIL}</strong><small>We usually reply within 2 working days.</small></span>
            </a>
          </section>
        </article>
      </div>
    </div>
  );
}
