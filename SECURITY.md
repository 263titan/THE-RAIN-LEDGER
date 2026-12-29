# Security Policy

## Supported scope

Security reports are welcome for the software, build configuration, deployment workflows and other technical components maintained in this repository.

The project is in active development. No service-level response time or security support guarantee is offered.

## Reporting a vulnerability

Please do not disclose suspected vulnerabilities in a public issue, pull request, discussion or social post.

Use GitHub's **Report a vulnerability** / private vulnerability reporting feature for this repository if it is enabled. If that option is unavailable, contact the project maintainers privately using a contact route published by the repository owner. Do not include exploit details or sensitive data in a public request asking for contact.

A useful report includes, where safe and practical:

- The affected component, file or workflow.
- The version, commit or environment affected.
- A concise description of the security impact.
- Reproduction steps or a proof of concept that does not access, alter or expose another person's data.
- Any suggested mitigation.

Please allow maintainers a reasonable opportunity to investigate and prepare a fix before making a vulnerability public. We will endeavour to acknowledge reports, keep the reporter informed where possible, and coordinate disclosure.

## Scope and limitations

Do not conduct testing that disrupts services, damages data, compromises accounts, accesses information that is not yours, or violates applicable law.

This policy does not promise a particular response time, bounty, or supported-version window. Reports may be closed if they are out of scope, cannot be reproduced, or do not represent a security issue.

## Secrets and accidental exposure

Never commit credentials, access tokens, private keys, personal information or production secrets. If a secret is exposed, revoke or rotate it immediately and notify maintainers privately. Removing a secret from a later commit does not make the exposed credential safe again.
