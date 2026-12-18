# registration.codefreeze.fi

[![Renovate](https://img.shields.io/badge/renovate-enabled-brightgreen.svg)](https://renovatebot.com)
[![code style: oxfmt](https://img.shields.io/badge/code_style-oxfmt-32f3e9.svg)](https://oxc.rs/docs/guide/usage/formatter.html)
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

The `PR review` workflow runs the `opengeni-pr-review` command from
`@codefreezefi/opengeni-agents` on every pull request. The workflow runs four
Opengeni agents: clarity, documentation, security, and test coverage. Each
agent runs as a separate check and posts its findings as a PR comment. Each
check fails when its agent reports findings.

The command sends the PR description, the diff, the current README, the
dependency report, and relevant existing test files to the agents.

The `PR improvement` workflow runs after a `PR review` run. It runs the
`pr-review-improvement` agent (GLM 5.3 Flash), applies the fixes, and pushes a
commit to the PR branch. The workflow stops after three improvement commits on
a pull request to prevent an endless loop.

Improvement commits are pushed by a GitHub App named `Geni`, not by a personal
access token. The app runs as `geni[bot]`, so its push to the PR branch starts
the `PR review` workflow without manual approval. The same app also receives
the `@geni` command in pull-request comments.

Create the `Geni` GitHub App in the organization, grant these permissions, and
install it on every repository that uses the improvement agent:

- `contents`: read and write
- `issues`: read and write
- `metadata`: read-only
- `packages`: read-only
- `pull_requests`: read and write
- `workflows`: read and write if the app may fix workflows

Store the app client ID in the Actions variable `GENI_APP_CLIENT_ID` and the
app private key in the Actions secret `GENI_APP_PRIVATE_KEY`. Prefer
organization-level configuration so every repository shares one app:

```sh
gh variable set GENI_APP_CLIENT_ID   --org codefreezefi   --visibility all   --body ...

gh secret set GENI_APP_PRIVATE_KEY   --org codefreezefi   --visibility all
```

The `PR improvement` workflow creates an installation token with those
credentials and uses it for checkout and push. It does not use a personal
token. The `geni-command` workflow replies to:

```text
@geni address the PR comments
```

You can mention the app bot account as `@geni`, or use its full user name
`@geni[bot]`. The command lets the improvement agent run once more, even after
three automatic attempts. The bot reacts to the command with the eyes reaction
and then applies the fixes as one or more commits from the app installation.

Configure the repository with:

- Secret `OPENGENI_API_KEY`: an organization API key with `workspace:read`,
  `agents:read`, `sessions:create`, `sessions:read`, `sessions:control` and
  `stream:view`.
- Variable `OPENGENI_WORKSPACE_ID`: the Codefreeze workspace id
  `c91a0b0c-09fc-42f4-9ab3-59539e598f34`.

## Auto-approval of returning participants

After a registration is stored, a post-registration hook (`lambdas/autoApprove.ts`)
looks up previous editions' participants by the email address of the new
registration. If the email address is found among the participants of a previous
Codefreeze, the new registration is approved by assigning the current
Codefreeze edition to it, just like a manual approval would.

This hook is not inline with the registration flow, it is triggered by the
registrations table stream and cannot delay or fail a registration.
