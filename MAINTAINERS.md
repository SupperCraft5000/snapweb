# Maintainers

[Deutsch](doc/maintainers.de.md)

This applies to the [fork of SupperCraft5000](https://github.com/SupperCraft5000/snapweb), not to the original project.

| Name | Task |
|---|---|
| [@SupperCraft5000](https://github.com/SupperCraft5000) | Owner, releases |
| **You?** | see below |

## Maintainers wanted

At the moment this fork depends on one person. We are looking for people who would like to help regularly, for example with

- reviewing and testing pull requests
- testing on real devices (iPhone, Android, tablets, different browsers)
- answering issues
- TypeScript, React, or [Snapcast](https://github.com/SupperCraft5000/snapcast) itself

You don't need to know everything. Please open an [issue](https://github.com/SupperCraft5000/snapweb/issues) and tell us what you would like to do.

How to become a maintainer:

1. Help with a few pull requests, reviews or tests first.
2. After that you can get the right to review and merge. Rights are given step by step and only as far as they are needed.
3. Two-factor authentication is required for your GitHub account.
4. Rights that are not used for six months are removed. You can get them back at any time.

## Rules for all code

Nobody should be able to add malicious code unnoticed. That's why these rules apply to **everybody, including maintainers**:

1. **Only with a pull request.** Nobody pushes directly to `eigener-release`.
2. **Four eyes.** Somebody other than the author has to review and approve the change. New commits need a new approval.
3. **All checks have to pass:** the [tests](.github/workflows/tests.yml) in Chrome and WebKit, and the [security check](.github/workflows/security.yml), which searches for known kinds of vulnerabilities.
4. **Sensitive parts need the approval of the owner:** build instructions, dependencies, packages, the installation script, and login and connection to the server. See [CODEOWNERS](.github/CODEOWNERS).
5. **Everything has to be readable.** Only text and images are allowed. Programs, libraries, archives and hidden characters are [rejected automatically](.github/check_files.py), before anything else is checked for security problems. Obfuscated code is not accepted. New dependencies and downloads need a reason and a fixed version.
6. **Releases are only built by GitHub** from the reviewed code, never on a private computer. Checksums are published with each release. This applies to every release after 0.10.0-fork.2, the first two were built on the computer of the owner.

**Exception:** As long as there is only one maintainer, nobody else can approve their changes. Until then, the owner may merge without a second person. This exception ends with the second maintainer.

Automatic checks find many mistakes, but not every hidden attack. The review by a second person is therefore the most important rule.

### What to look for in a review

- Does the change do only what the description says?
- Are there new network connections, downloads, started programs or file accesses? Are they needed?
- Is data from the network checked before it's used?
- Are build instructions or tests changed or switched off?
- If something is unclear: ask, and don't approve it.

## Reporting a vulnerability

Please don't open a public issue, see [SECURITY.md](SECURITY.md).
