# #BuildHybridAI 2026 official requirements

This note extracts requirements only. It does not assess this repository.

## Key dates

All times are Pacific Time (PT); entrants must convert them to their local time zone.

- Submission period: **November 11, 2026 at 1:30 PM through November 30, 2026 at 2:00 PM**.
- Submission deadline: **November 30, 2026 at 2:00 PM PT**. The FAQ says this is fixed. The submission locks afterward, and later repository commits are not evaluated unless Google or Devpost permits a limited correction in writing.
- Judging: **December 10, 2026 at 9:00 AM through December 16, 2026 at 2:00 PM**.
- Winners announced: **on or around December 21, 2026 at 12:00 PM**.

Sources: [official dates](https://firebasehybridaihackathon.devpost.com/details/dates), [official rules, sections 4 and 7](https://firebasehybridaihackathon.devpost.com/rules), [official FAQ](https://firebasehybridaihackathon.devpost.com/details/faqs).

## Eligibility constraints

An entrant must:

- Be above the age of majority in their jurisdiction of residence at entry, or at least 20 years old in Taiwan. Minors cannot enter with consent or as team members.
- Have internet access as of November 11, 2026.
- Not reside in, and for organizations not be domiciled in, Brazil, Italy, Quebec, Crimea, Cuba, Iran, Syria, North Korea, Sudan, Belarus, Russia, or another OFAC-designated country. Eligibility follows residence rather than citizenship.
- Not be subject to US export controls or sanctions.
- Not be an employee, intern, contractor, office-holder, immediate-family member, or household member covered by the Contest Entities exclusion. Government-agency employees and entrants whose participation creates a real or apparent conflict are also excluded.
- If entering for an employer or organization, have its knowledge and consent and comply with its policies and work-for-hire obligations.

Individuals, teams, and organizations may enter. Every team member must be eligible and listed on the Devpost project; a team or organization must appoint a representative. Projects funded, developed under contract, commercially licensed, or otherwise given financial or preferential support by Google or Devpost are ineligible. No purchase is necessary.

Source: [official rules, sections 3, 5, and 6](https://firebasehybridaihackathon.devpost.com/rules); clarified in the [official FAQ](https://firebasehybridaihackathon.devpost.com/details/faqs).

## Required implementation

- Build a generative-AI application with **Firebase AI Logic hybrid inference**, combining on-device and cloud inference. The FAQ states that **all app AI inference must go through Firebase AI Logic**, with no direct calls to other model APIs.
- Target at least one eligible platform:
  - Web in Chrome, as a web app or Chrome extension, using Gemini Nano 4 through Firebase AI Logic.
  - Android using Gemini Nano 4 through Firebase AI Logic.
  - iOS using Apple Foundation Models for local execution through Firebase AI Logic.
- The app must use Firebase App Check because Firebase AI Logic requires it. Debug tokens are accepted, but secrets and debug tokens must not be committed.
- Other Firebase products, including Remote Config, Firestore, and Authentication, are encouraged but optional.
- The project must install and run consistently on its target platform and behave as shown or described.
- A pre-existing project is allowed only if significantly updated after the submission period began. The entrant must disclose pre-existing work and summarize work completed during the period.
- Third-party tools and open-source components are allowed when authorized and license-compliant, but the project must build upon rather than merely repackage them.
- The app must support English at minimum and be available to judges free of charge through the judging period.
- The work must be original, entrant-owned, rights-compliant, and lawful. Multiple entries are allowed only when unique and substantially different.

Firebase defines hybrid inference as using on-device models when available with fallback to cloud-hosted models, or vice versa. Its supported hybrid guides cover Apple, Android, and Web: [Firebase AI Logic hybrid documentation](https://firebase.google.com/docs/ai-logic/hybrid).

Sources: [official overview, Requirements](https://firebasehybridaihackathon.devpost.com/), [official rules, section 6](https://firebasehybridaihackathon.devpost.com/rules), [official FAQ, Submissions and What To Build](https://firebasehybridaihackathon.devpost.com/details/faqs).

## Mandatory submission artifacts

Submit through Devpost before the deadline with all required fields completed and:

- At least one selected target platform.
- An English text description covering Firebase AI Logic usage, features and functionality, and the value proposition.
- For an existing app, a summary of work built during the submission period, plus disclosure of pre-existing code. If it already has public usage, describe the existing app's core value to the new project; usage numbers are optional.
- A **public GitHub or GitLab repository** containing all source code, assets, and instructions needed to run the project. It must visibly demonstrate Firebase AI Logic imported and called at runtime, not merely mention it in documentation.
- An open-source license file detectable in the repository's About section. Apache is preferred, but any open-source license is accepted.
- A publicly visible **YouTube demo video**, linked in the submission, showing the project functioning on every submitted platform. It must be in English or have English subtitles. It should be no longer than three minutes; only the first three minutes may be evaluated.
- English versions or translations of all submission material and testing instructions.

A hosted project URL or test build is **strongly encouraged but not listed as mandatory**. If provided, it must remain free and unrestricted through judging; private projects must include testing credentials. Judges need not test the app and may rely only on the description, images, and video. Do not put production API keys, live cloud secrets, confidential data, or PII in the repository, form, or test instructions.

Sources: [official overview, What to Submit](https://firebasehybridaihackathon.devpost.com/), [official rules, sections 5–7](https://firebasehybridaihackathon.devpost.com/rules), [official FAQ](https://firebasehybridaihackathon.devpost.com/details/faqs).

## Judging criteria and weights

Stage 1 is pass/fail: the entry must include every submission requirement, reasonably address the challenge, and reasonably apply its requirements.

Stage 2 scores each surviving entry from 1 to 5 on **four equally weighted criteria (25% each)**:

1. **Technological Implementation:** build quality and effective use of Firebase AI Logic hybrid inference.
2. **Design:** a complete, coherent product experience rather than only a technical proof of concept.
3. **Potential Impact:** a credible, specific solution to a real problem for a real audience, supported by what is demonstrated.
4. **Quality of the Idea:** a creative, non-obvious Firebase AI Logic use showing genuine understanding of the problem.

Scores are averaged. Ties are broken in the criterion order above, then by a judges' vote. Judging may use expert panels, peer review, automated AI-driven analysis, or a combination.

Source: [official rules, section 8](https://firebasehybridaihackathon.devpost.com/rules); summarized in the [official FAQ](https://firebasehybridaihackathon.devpost.com/details/faqs).

## Ambiguous or inconsistent official wording

- The rules say to build with Firebase AI Logic “along with supported Firebase products such as” App Check, Remote Config, Firestore, and Authentication. The overview and FAQ clarify that **App Check is required**, while Remote Config, Firestore, and Authentication are optional.
- The overview says local inference falls back to cloud when unavailable. The rules do not prescribe a particular inference mode. The FAQ more broadly requires both on-device and cloud inference and says judges score effective hybrid use. A cloud-only implementation therefore does not satisfy the stated challenge, but the exact feature-level split is left to the entrant.
- Multi-platform entries are “preferred” or receive “strong consideration,” but one eligible platform is explicitly sufficient.
- The rules describe providing working-project access for testing as “should,” while the artifact list and FAQ call a hosted URL strongly encouraged and optional. It should not be treated as a mandatory artifact, although functionality itself is mandatory.
- The rules say the repository license should be visible in the repository “About section.” GitHub/GitLab license detection and the About presentation differ, so the safest literal reading is to include a root license file and ensure the host recognizes/displays it.
- The official quota schedule conflicts for Sprint 1: the rules and overview state **November 11 at 12:00 AM PT**, while the FAQ states **November 11 at 2:00 PM PT**. Quota access is optional, discretionary, and not an entry requirement. The submission deadline itself is consistent across the official pages.
