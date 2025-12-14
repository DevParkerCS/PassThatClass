import React from "react";
import { Nav } from "../../components/Nav/Nav";

export const PrivacyPolicy = () => {
  return (
    <div>
      <Nav />
      <div
        style={{
          padding: "2rem",
          width: "var(--app-width)",
          margin: "0 auto",
          color: "var(--text-secondary)",
        }}
      >
        <h1 style={{ color: "var(--text-main)" }}>Privacy Policy</h1>
        <p>Last updated: 12/13/2025</p>

        <p style={{ marginTop: "1rem", fontStyle: "italic" }}>
          This Privacy Policy describes how PassThatClass
          (&quot;PassThatClass,&quot; &quot;we,&quot; &quot;us,&quot; or
          &quot;our&quot;) collects, uses, and shares information when you use
          our website and related services (the &quot;Service&quot;). This
          document is provided for general informational purposes and does not
          constitute legal advice. You should review and adapt it with qualified
          legal counsel.
        </p>

        <h2 style={{ color: "var(--text-main)" }}>1. Who we are</h2>
        <p>
          PassThatClass is a study tool that allows students to upload or paste
          their notes, generate AI-powered quizzes and flashcards, and review
          their performance. Our Service is intended primarily for students and
          other learners.
        </p>

        <h2 style={{ color: "var(--text-main)" }}>2. Information we collect</h2>
        <h3 style={{ color: "var(--text-main" }}>
          2.1 Information you provide directly
        </h3>
        <ul>
          <li>
            <strong>Account information:</strong> When you sign up, we may
            collect information such as your email address, password, and basic
            profile details.
          </li>
          <li>
            <strong>Study content:</strong> Notes you upload or paste (including
            text, images, PDFs, and other files), generated quizzes and
            flashcards, your answers, and any edits or annotations you make.
          </li>
          <li>
            <strong>Payment information:</strong> If you purchase a paid plan,
            payment details are processed by our third-party payment processor
            (such as Stripe). We do not store your full credit card number on
            our servers.
          </li>
          <li>
            <strong>Support communications:</strong> Information you provide
            when you contact us for support or feedback.
          </li>
        </ul>

        <h3 style={{ color: "var(--text-main" }}>
          2.2 Information collected automatically
        </h3>
        <ul>
          <li>
            <strong>Usage data:</strong> Information about how you use the
            Service, such as the pages you visit, buttons you click, features
            you use, quiz completion, and time spent.
          </li>
          <li>
            <strong>Device and log information:</strong> IP address, browser
            type, operating system, device identifiers, and error logs.
          </li>
          <li>
            <strong>Cookies and similar technologies:</strong> We may use
            cookies or similar technologies to remember your preferences, keep
            you logged in, and help us understand how the Service is used.
          </li>
        </ul>

        <h2 style={{ color: "var(--text-main)" }}>
          3. How we use your information
        </h2>
        <p>We use the information we collect for purposes including:</p>
        <ul>
          <li>Providing, operating, and maintaining the Service.</li>
          <li>
            Generating quizzes, flashcards, and other study materials from the
            content you upload or enter.
          </li>
          <li>
            Personalizing your experience, such as remembering your progress and
            past activity.
          </li>
          <li>
            Monitoring and improving the Service, including troubleshooting,
            analytics, and feature development.
          </li>
          <li>
            Communicating with you about updates, security notices, and support.
          </li>
          <li>
            Complying with legal obligations and enforcing our Terms of Use,
            including preventing abuse and misuse of the Service.
          </li>
        </ul>

        <h2 style={{ color: "var(--text-main)" }}>
          4. Use of AI providers (OpenAI and others)
        </h2>
        <p>
          PassThatClass uses third-party AI services to power features such as
          quiz and flashcard generation and text understanding (for example,
          taking your notes and turning them into questions).
        </p>

        <h3 style={{ color: "var(--text-main" }}>
          4.1 Content sent to OpenAI and similar providers
        </h3>
        <p>
          When you use our AI features, portions of your content may be sent to
          OpenAI (and, where applicable, other AI providers) via their APIs.
          This may include:
        </p>
        <ul>
          <li>Notes and documents you upload or paste.</li>
          <li>
            Quiz and flashcard prompts, questions, answers, and explanations.
          </li>
          <li>
            Context needed to generate or improve your study materials (for
            example, a brief description of your course or topic).
          </li>
        </ul>

        <h3 style={{ color: "var(--text-main" }}>
          4.2 Participation in OpenAI&apos;s training program
        </h3>
        <p>
          We currently participate in an OpenAI program under which some or all
          content sent through the OpenAI API may be used by OpenAI to{" "}
          <strong>train, improve, and evaluate their models</strong> in exchange
          for more favorable pricing or usage terms.
        </p>
        <p>
          This means that{" "}
          <strong>content you submit through AI-powered features</strong>{" "}
          (including your notes, prompts, and generated outputs) may be stored
          and used by OpenAI according to their own terms and privacy policy.
          OpenAI may also have human reviewers inspect a subset of this data for
          safety and quality purposes.
        </p>
        <p>
          By using PassThatClass while this program is active, you acknowledge
          that your AI-related content may be shared with and used by OpenAI in
          this way. If you do not want your content used to improve
          OpenAI&apos;s models, you should avoid using the AI-powered features
          of PassThatClass until we offer a configuration that does not
          participate in this program.
        </p>

        <h3 style={{ color: "var(--text-main" }}>
          4.3 Other AI/processing providers
        </h3>
        <p>
          For certain features (such as reading text from images or PDFs), we
          may use other cloud services (for example, OCR providers like Google
          Cloud Vision). In these cases, your uploaded files or extracted text
          may be sent to those providers solely for the purpose of processing
          your request, subject to their terms and privacy policies.
        </p>

        <h2 style={{ color: "var(--text-main)" }}>
          5. How we share your information
        </h2>
        <p>We may share your information with:</p>
        <ul>
          <li>
            <strong>Service providers:</strong> Third-party vendors that help us
            with hosting, storage, databases, analytics, payments, customer
            support, email delivery, and AI processing.
          </li>
          <li>
            <strong>Legal and safety:</strong> If required by law, regulation,
            legal process, or government request, or to protect the rights,
            property, or safety of PassThatClass, our users, or others.
          </li>
          <li>
            <strong>Business transfers:</strong> In connection with a merger,
            acquisition, reorganization, sale of assets, or bankruptcy, your
            information may be transferred as part of that transaction.
          </li>
        </ul>
        <p>
          We do <strong>not</strong> sell your personal information to third
          parties in the traditional sense of selling personal data for
          advertising lists.
        </p>

        <h2 style={{ color: "var(--text-main)" }}>6. Data retention</h2>
        <p>
          We retain your information for as long as necessary to provide the
          Service, comply with our legal obligations, resolve disputes, and
          enforce our agreements. If you delete your account or specific
          content, we will take reasonable steps to remove it from active
          systems, but some information may remain in backups or logs for a
          limited period.
        </p>

        <h2 style={{ color: "var(--text-main)" }}>7. Security</h2>
        <p>
          We use reasonable technical and organizational measures to protect
          your information, including secure connections (HTTPS) and access
          controls. However, no system can be completely secure, and we cannot
          guarantee absolute security of your information.
        </p>

        <h2 style={{ color: "var(--text-main)" }}>
          8. Children&apos;s privacy
        </h2>
        <p>
          PassThatClass is not directed to children under the age of 13 (or
          under 16 in certain jurisdictions), and we do not knowingly collect
          personal information from children in those age groups. If you believe
          that a child has provided us with personal information, please contact
          us so we can take appropriate action.
        </p>

        <h2 style={{ color: "var(--text-main)" }}>9. International users</h2>
        <p>
          If you access the Service from outside the country where our servers
          are located, your information may be transferred to, stored in, and
          processed in a country that may have data protection laws that are
          different from those in your country. By using the Service, you
          consent to such transfers.
        </p>

        <h2 style={{ color: "var(--text-main)" }}>
          10. Your rights and choices
        </h2>
        <p>
          Depending on your location, you may have certain rights regarding your
          personal information, such as:
        </p>
        <ul>
          <li>Accessing the information we hold about you.</li>
          <li>
            Requesting correction or deletion of your personal information.
          </li>
          <li>Objecting to or restricting certain processing.</li>
          <li>Exporting your data in a portable format, where applicable.</li>
        </ul>
        <p>
          You can also manage certain preferences directly in your account (for
          example, deleting specific content you&apos;ve uploaded). For other
          requests, please contact us using the details below.
        </p>

        <h2 style={{ color: "var(--text-main)" }}>
          11. Changes to this policy
        </h2>
        <p>
          We may update this Privacy Policy from time to time. When we do, we
          will revise the &quot;Last updated&quot; date at the top of this page.
          If we make material changes, we may provide additional notice (such as
          email or an in-app message). Your continued use of the Service after
          the updated policy becomes effective means you accept the changes.
        </p>

        <h2 style={{ color: "var(--text-main)" }}>12. Contact us</h2>
        <p>
          If you have any questions about this Privacy Policy or our data
          practices, please contact us at:
        </p>
        <p>
          <strong>Email:</strong> support@passthatclass.com
          <br />
          <strong>Subject:</strong> Privacy Policy / Data Request
        </p>
      </div>
    </div>
  );
};
