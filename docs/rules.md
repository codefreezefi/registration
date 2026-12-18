# Registration rules

This document gives the rules that the registration system for Codefreeze
implements. The registration system is the website at
registration.codefreeze.fi and its backend.

The rules use the style of ASD-STE100 (Simplified Technical English):

- Each rule is a short sentence.
- Each rule tells only one thing.
- Requirement statements use "shall".
- Conditions on input from users use "must".
- The name of the source file is printed after each rule.

## Email address verification

- **EV1** The user must give a name and an email address before the system
  sends a verification code. _(src/registration/Email.tsx)_
- **EV2** The email address must match this pattern: `.+@.+`
  _(src/registration/Email.tsx, lambdas/requestToken.ts)_
- **EV3** The system shall not accept an email address that ends with
  `@example.com`. _(lambdas/requestToken.ts)_
- **EV4** The system shall generate a verification code of 6 characters. The
  characters are capital letters and digits (A to Z, 0 to 9).
  _(src/registration/code.ts)_
- **EV5** The system shall store the verification code with the email address
  in lowercase form as the key. _(lambdas/registerEmailToken.ts)_
- **EV6** A verification code shall be valid for 5 minutes.
  _(lambdas/registerEmailToken.ts)_
- **EV7** The user must wait at least 1 minute between two code requests. The
  system shall answer with status 409 when the user does not wait.
  _(lambdas/registerEmailToken.ts, src/registration/Email.tsx)_
- **EV8** The user interface shall tell the user to wait 5 minutes between two
  code requests. This message is intentionally more cautious than the limit
  of rule EV7. _(src/registration/Email.tsx)_
- **EV9** The verification code that the user gives must match this pattern:
  `^\w{6}$`. This acceptance pattern is intentionally wider than the codes
  that rule EV4 generates. _(src/registration/Email.tsx)_
- **EV10** The system shall answer with status 400 when the given code and
  the stored code are not the same. _(lambdas/confirmEmail.ts,
  lambdas/getEmailByToken.ts)_
- **EV11** The user interface shall mark the email address as verified when
  the system accepts the code. _(src/registration/Email.tsx)_
- **EV12** The system shall use the email address only to send information
  about the conference. The organizers do not give the email address to a
  third party. _(src/registration/Email.tsx)_

## Registration

- **RG1** The name of the user must have at least 1 character.
  _(src/registration/Name.tsx)_
- **RG2** The user can give pronouns. Pronouns are optional.
  _(src/registration/Name.tsx)_
- **RG3** The user must accept the Code of Conduct.
  _(src/registration/CodeOfConduct.tsx)_
- **RG4** The user must confirm that they will tell their travel party about
  the Code of Conduct. _(src/registration/CodeOfConduct.tsx)_
- **RG5** The user must not ask for an invitation letter. The system does not
  give invitation letters for visa applications.
  _(src/registration/InvitationLetter.tsx, src/registration/Submit.tsx)_
- **RG6** The email address of the user must be verified.
  _(src/registration/Submit.tsx)_
- **RG7** The submit control shall stay inactive until the system fulfills all
  rules of this section. _(src/registration/Submit.tsx)_
- **RG8** The registration API shall accept only a request with a valid email
  address and a 6-character code. Otherwise it shall answer with status 400.
  _(lambdas/register.ts)_
- **RG9** The registration API shall accept only an email address and code
  pair that the verification store contains. Otherwise it shall answer with
  status 400. _(lambdas/register.ts, lambdas/getEmailByToken.ts)_
- **RG10** The system shall make a new, unique registration ID (ULID) for
  each registration. _(lambdas/register.ts)_
- **RG11** The system shall store the registration ID, the email address, and
  all other values from the registration form. _(lambdas/register.ts)_
- **RG12** The system shall send a confirmation email after each
  registration. _(lambdas/register.ts)_
- **RG13** The registration API shall answer with status 201 and the
  registration ID. _(lambdas/register.ts)_

## Auto-approval of returning participants

- **AA1** The system shall run the auto-approval after it stores the
  registration. The auto-approval cannot delay or fail a registration.
  _(cdk/AutoApprove.ts, lambdas/autoApprove.ts)_
- **AA2** The system shall process only new registrations that have an email
  address and no Codefreeze edition. _(cdk/AutoApprove.ts)_
- **AA3** The system shall look for earlier participation from the year 2024.
  Registrations are in this system since the 2024 edition.
  _(lambdas/autoApprove.ts)_
- **AA4** The system shall not approve a registration when the email address
  already belongs to a participant of the current edition.
  _(lambdas/autoApprove.ts)_
- **AA5** The system shall compare email addresses without case sensitivity.
  _(lambdas/autoApprove.ts)_
- **AA6** The system shall approve a registration when the email address
  belongs to a participant of an earlier edition. The system shall assign the
  current edition to this registration. _(lambdas/autoApprove.ts)_
- **AA7** The system shall assign the edition only to a registration without
  an edition. Repeated deliveries do not change approved registrations.
  _(lambdas/autoApprove.ts)_

## Public profile

- **PP1** The system shall publish the participant profile by default. The
  user can turn off the public profile. _(src/registration/Profile.tsx)_
- **PP2** The system shall hide all profile link fields when the user turns
  off the public profile. _(src/registration/Profile.tsx)_
- **PP3** The user can give these profile links: photo, homepage, Mastodon,
  LinkedIn, Matrix, and GitHub. _(src/registration/Profile.tsx)_
- **PP4** Each profile link must be a valid URL that matches the pattern for
  its type:
  - photo, homepage: `^http?s://.+` (the web browser reads these as `https://` links)
  - Mastodon: `^https://<server>/@<user>`
  - LinkedIn: `^https://www.linkedin.com/in/<user>`
  - Matrix: `^https://matrix.to/#/@<user>:<server>`
  - GitHub: `^https://github.com/<user>`

  In the patterns, `<server>` and `<user>` are placeholders for the server
  name and the username. _(src/registration/Profile.tsx)_

- **PP5** The system shall ignore a profile link field that is empty.
  _(src/registration/Profile.tsx)_
- **PP6** The system shall download the photo when a new registration has a
  photo URL. _(lambdas/generateThumbnail.ts)_
- **PP7** The system shall make from each photo a square thumbnail: 250 by
  250 pixels, center crop, WebP format, quality 80. _(lambdas/generateThumbnail.ts)_
- **PP8** The system shall remove the metadata (EXIF) from each thumbnail.
  _(lambdas/generateThumbnail.ts)_
- **PP9** The system shall store each thumbnail in the public images bucket.
  _(lambdas/generateThumbnail.ts)_
- **PP10** The system shall tell the browser to cache each thumbnail for one
  year. _(lambdas/generateThumbnail.ts)_
- **PP11** The system shall store the thumbnail URL in the registration as
  `photoThumbnail`. _(lambdas/generateThumbnail.ts)_
- **PP12** The public profiles API shall give the public profiles of one
  edition. The default edition is the current year. _(lambdas/listPublicProfiles.ts)_
- **PP13** The public profiles API shall not send records where the user
  turned off the public profile. _(lambdas/listPublicProfiles.ts)_
- **PP14** The public profiles API shall send only these fields: name,
  pronouns, photoThumbnail, homepage, Mastodon, LinkedIn, Matrix, and GitHub.
  _(lambdas/listPublicProfiles.ts)_
- **PP15** The public profiles API shall send the number of registrations
  without a public profile. _(lambdas/listPublicProfiles.ts)_
- **PP16** The public profiles API shall tell the browser to cache the answer
  for 10 minutes. _(lambdas/listPublicProfiles.ts)_
- **PP17** The system shall send an email when a registration gets a Codefreeze
  edition and has a public profile. The email tells that the public profile is
  now live. _(lambdas/onPublish.ts, cdk/PublicProfiles.ts)_
- **PP18** The system shall not send this email when the edition did not
  change. _(lambdas/onPublish.ts)_

## Participants list

- **PL1** The participants list API shall give the names and email addresses
  of the participants of one edition. The default edition is the current
  year. _(lambdas/listParticipantEmails.ts)_

## Registration deletion

- **DL1** The system shall send a deletion email when a registration with an
  email address is deleted. _(cdk/DeletionNotification.ts, lambdas/onDelete.ts)_
- **DL2** The deletion email shall tell the user that the system removed all
  data of the registration. _(lambdas/onDelete.ts)_
- **DL3** The deletion email shall tell the user to cancel a hotel
  reservation. _(lambdas/onDelete.ts)_

## Data storage and access

- **DA1** The system shall keep the registrations table and the emails table
  with point-in-time recovery. _(cdk/Registrations.ts)_
- **DA2** The system shall retain both tables when the infrastructure is
  removed. _(cdk/Registrations.ts)_
- **DA3** The system shall stream the old and the new record image of each
  change. _(cdk/Registrations.ts)_
- **DA4** Each API shall set the `Access-Control-Allow-Origin` header to the
  origin of the request. _(lambdas/register.ts, lambdas/requestToken.ts,
  lambdas/confirmEmail.ts, lambdas/listPublicProfiles.ts)_

## Rules for the source code

- **SC1** Commit messages must follow the Conventional Commits format.
  _(commitlint.config.cjs)_
- **SC2** The linter (oxlint) and the formatter (oxfmt) shall check the code
  before each commit. _(.husky/pre-commit, lint-staged)_
- **SC3** The commit message check and the type check (tsc) shall run on each
  commit. _(.husky/commit-msg, .husky/pre-commit)_
