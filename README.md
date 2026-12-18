# registration.codefreeze.fi

[![Renovate](https://img.shields.io/badge/renovate-enabled-brightgreen.svg)](https://renovatebot.com)
[![code style: oxfmt](https://img.shields.io/badge/code_style-oxfmt-32f3f9.svg)](https://oxc.rs/docs/guide/usage/formatter.html)
[![Oxlint](https://img.shields.io/badge/Ox-lint-blue.svg)](https://oxc.rs/docs/guide/usage/linter.html)

Registration frontend for [Codefreeze](https://codefreeze.fi)

## Local setup

The project depends on `@codefreezefi/opengeni-agents` from GitHub Packages.
Create a GitHub token with `read:packages` and make it available as
`NODE_AUTH_TOKEN`. With the [GitHub CLI](https://cli.github.com/) installed,
you can authenticate and export the token from the shell:

```sh
gh auth login --scopes read:packages
export NODE_AUTH_TOKEN=$(gh auth token)
```

If you are already logged in to `gh`, add the scope to your existing token
instead:

```sh
gh auth refresh --scopes read:packages
export NODE_AUTH_TOKEN=$(gh auth token)
```

The project `.npmrc` points the `@codefreezefi` scope at
`https://npm.pkg.github.com` and reads the token from `NODE_AUTH_TOKEN`, so
both `npm ci` and `ncu -i` authenticate as long as the variable is exported.

## PR review

The `PR review` workflow runs five Opengeni agents: clarity, documentation,
security, test coverage, and domain-rules. The agents use DeepSeek V4 Flash.
Each agent runs as a separate check and posts its findings to a PR comment. A
check fails when its agent reports findings.

The command sends the PR description, the diff, the current README, the
dependency report, and relevant existing test files to the agents.

The `PR improvement` workflow runs after a `PR review` run. It runs the
`pr-review-improvement` agent (GLM 5.3). The runner makes one commit for each
review finding. The agent also addresses the review comments that people write
on the pull request diff.

An improvement attempt can make several commits. Improvement commits show
`codefreeze-geni[bot]` as the author. The workflow stops after three
improvement attempts.

A GitHub App named `codefreeze-geni` authenticates the improvement pushes. Its
bot account, `codefreeze-geni[bot]`, replaces a personal-access token. One app
can serve every repository in the organization.

Create the app. Store `GENI_APP_CLIENT_ID` and `GENI_APP_PRIVATE_KEY`. The
[Codefreeze Geni GitHub App setup guide](https://github.com/codefreezefi/opengeni-agents/blob/saga/README.md#create-the-codefreeze-geni-github-app)
in the `@codefreezefi/opengeni-agents` repository describes the steps.

Each workflow creates its own Geni installation token in the same job. The
`geni-improve` composite action runs the same agent step in both workflows.

Mention the bot in a PR comment to send an instruction:

```text
@codefreeze-geni focus only on the tests
```

The runner passes any text after `@codefreeze-geni` to the agent, and the agent
decides what to do. Trusted collaborators can use the command. If no text
follows the mention, the agent addresses the review comments. The command
bypasses the three-attempt limit. The bot reacts with the eyes emoji and then
applies the fixes. It only processes pull requests from this repository.

Configure the repository with:

- Secret `OPENGENI_API_KEY`: an organization API key with `workspace:read`,
  `agents:read`, `sessions:create`, `sessions:read`, `sessions:control` and
  `stream:view`.
- Variable `OPENGENI_WORKSPACE_ID`: the Codefreeze workspace id
  `c91a0b0c-09fc-42f4-9ab3-59539e598f34`.

## Workflow lint

The `Actionlint` workflow checks the GitHub Actions workflow files in
`.github/workflows` with actionlint. The workflow runs on every pull request
and on every push to `saga`. The check fails when actionlint reports an error.

## Auto-approval of returning participants

After a registration is stored, a post-registration hook (`lambdas/autoApprove.ts`)
looks up previous editions' participants by the email address of the new
registration. If the email address is found among the participants of a previous
Codefreeze, the new registration is approved by assigning the current
Codefreeze edition to it, just like a manual approval would.

This hook is not inline with the registration flow, it is triggered by the
registrations table stream and cannot delay or fail a registration.

## Confirmation email

The confirmation email includes the details of the registration. It lists the name, the email address, the pronouns, the profile links, the profile visibility, the Code of Conduct confirmations, and the invitation letter choice.
