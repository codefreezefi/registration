# registration.codefreeze.fi

[![Renovate](https://img.shields.io/badge/renovate-enabled-brightgreen.svg)](https://renovatebot.com)
[![code style: oxfmt](https://img.shields.io/badge/code_style-oxfmt-32f3e9.svg)](https://oxc.rs/docs/guide/usage/formatter.html)
[![Oxlint](https://img.shields.io/badge/Ox-lint-blue.svg)](https://oxc.rs/docs/guide/usage/linter.html)

Registration frontend for [Codefreeze](https://codefreeze.fi)

## Auto-approval of returning participants

After a registration is stored, a post-registration hook (`lambdas/autoApprove.ts`)
looks up previous editions' participants by the email address of the new
registration. If the email address is found among the participants of a previous
Codefreeze, the new registration is approved by assigning the current
Codefreeze edition to it, just like a manual approval would.

This hook is not inline with the registration flow, it is triggered by the
registrations table stream and cannot delay or fail a registration.
