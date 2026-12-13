# Security policy

## Reporting a vulnerability

Please do not open a public issue. Use GitHub's
[private vulnerability reporting](https://github.com/shoebilyas123/threadz/security/advisories/new)
and include what is affected, how to reproduce it and the impact you expect.

Only the latest `main` is supported.

## Areas of particular interest

- Authentication, sessions and one-time codes
- Storage of users' LLM API keys
- The guard that stops bring-your-own-model URLs reaching private networks (SSRF)
- Access to another user's notes, folders or files

## Running your own instance

Generate your own secrets, keep `.env` files out of version control, serve over HTTPS and back up
`BYO_ENCRYPTION_KEY`: stored API keys cannot be decrypted without it.
