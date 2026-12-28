import { useEffect } from "react";
import { Link } from "react-router-dom";
import { FadeIn } from "../components/AnimationWrappers";
import { BAKERY_ADDRESS } from "../data/bakeryLocation";

const PRIVACY_EMAIL = "info@tovasbakery.com";

export default function Privacy() {
  useEffect(() => {
    document.title = "Privacy Policy — Grodzinski Bakery, Toronto";
    return () => {
      document.title = "Grodzinski Bakery — Toronto's Heritage Kosher Bakery Since 1888";
    };
  }, []);

  return (
    <div className="group-page">
      <header className="group-page__header">
        <FadeIn delay={0.1}>
          <h1 className="group-page__title">Privacy Policy</h1>
        </FadeIn>
      </header>

      <div className="privacy-policy">
        <p className="privacy-policy__updated">Last updated: December 28, 2026</p>

        <p>
          This policy explains what personal information Grodzinski Bakery
          (&ldquo;we&rdquo;) collects through this website, why we collect it,
          and the choices you have. In short: we use what you send us to reply
          to you, and nothing else.
        </p>

        <h2>What we collect</h2>
        <p>When you send us a message through our contact form, we receive:</p>
        <ul>
          <li>your name and email address;</li>
          <li>your phone number, if you choose to give it;</li>
          <li>the type of enquiry you choose, if any; and</li>
          <li>whatever you write in your message.</li>
        </ul>
        <p>
          Web3Forms, the service that delivers the form, may also record
          technical details such as your IP address, browser, the time you sent
          the message and the page you came from.
        </p>
        <p>
          Please don&rsquo;t include payment card numbers or other sensitive
          information. This website does not take orders or payments, and it has
          no customer accounts.
        </p>

        <h2>How we use it</h2>
        <p>
          We use your information only to answer your message and help with your
          enquiry. We do not add you to a mailing list, and we do not sell or
          rent your information.
        </p>
        <p>
          By sending the form, you agree to us collecting, using and sharing
          your information as this policy describes.
          If you would rather not use it, call us at{" "}
          <a href="tel:9058821350">(905) 882-1350</a> or visit the bakery. You
          can withdraw your consent at any time by contacting us, subject to
          legal limits and reasonable notice. If you do, we may not be able to
          finish helping with your enquiry.
        </p>

        <h2>Services that help run this website</h2>
        <p>We rely on a few outside companies, which handle some information for us:</p>
        <ul>
          <li>
            <strong>Web3Forms</strong> delivers contact form messages to our
            email inbox and stores a copy. Its spam-filtering providers may
            receive your email address and IP address.
          </li>
          <li>
            <strong>Cloudflare and Railway</strong> deliver and host the website.
            Like most web hosts, they process technical details such as your IP
            address to load pages and keep the site secure.
          </li>
          <li>
            <strong>Cloudflare Web Analytics</strong> gives us overall visitor
            statistics, such as which pages are viewed. It does not use cookies.
          </li>
          <li>
            <strong>Google</strong> provides the map and the fonts on our pages.
            When these load, Google receives your IP address and browser details,
            and the map may set cookies. See{" "}
            <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">
              Google&rsquo;s privacy policy
            </a>
            .
          </li>
        </ul>
        <p>
          We may also share information if the law requires it.
        </p>

        <h2>Information handled outside Canada</h2>
        <p>
          Some of these companies store or process information outside Canada,
          including in the United States, the European Union and India. While it
          is there, it is subject to the laws of that country and may be
          accessible to its courts, law enforcement and national security
          authorities.
        </p>

        <h2>How long we keep it</h2>
        <p>
          We keep your message only as long as we need it to deal with your
          enquiry or to meet a legal requirement. Web3Forms keeps its copy
          for up to three years, then deletes it automatically. You can ask us to
          delete your information sooner.
        </p>

        <h2>How we protect it</h2>
        <p>
          The website and contact form use an encrypted (HTTPS) connection, and
          messages are read only by people who need them to help you. No website
          or email is completely secure, but we take reasonable steps to protect
          your information.
        </p>

        <h2>Your rights</h2>
        <p>
          You can ask to see the personal information we hold about you, how we
          have used it and who we have shared it with. You can also ask us to
          correct or delete it. Write to the contact below and we will reply
          within 30 days. We may need to confirm who you are first. If the law
          prevents us from doing what you ask, we will tell you why.
        </p>

        <h2>Questions or complaints</h2>
        <p>
          Chris Placencia is responsible for privacy at Grodzinski Bakery:
        </p>
        <address>
          Chris Placencia
          <br />
          Grodzinski Bakery, {BAKERY_ADDRESS}
          <br />
          <a href={`mailto:${PRIVACY_EMAIL}`}>{PRIVACY_EMAIL}</a>
        </address>
        <p>
          This address is an inbox at Tova&rsquo;s Bakery, which Chris also owns.
        </p>
        <p>
          If we can&rsquo;t resolve your concern, you can contact the{" "}
          <a href="https://www.priv.gc.ca/en/report-a-concern/" target="_blank" rel="noopener noreferrer">
            Office of the Privacy Commissioner of Canada
          </a>{" "}
          at <a href="tel:18002821376">1-800-282-1376</a>.
        </p>

        <h2>Links and changes</h2>
        <p>
          Our site links to other websites, such as Tova&rsquo;s Bakery, which
          have their own privacy practices. If we change this policy, we will
          post the new version here and update the date at the top.
        </p>

        <p>
          <Link to="/visit">Back to Visit Us</Link>
        </p>
      </div>
    </div>
  );
}
