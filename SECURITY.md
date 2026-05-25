# Security Policy

## Supported versions

Aleph is an early-stage open-source project. Only the latest `main` branch is
supported with security fixes. Older tags or branches do not receive backports.

## Reporting a vulnerability

**Please do not file public GitHub issues for security problems.**

If you discover a vulnerability, please report it privately via one of the
following channels:

- GitHub Security Advisories: open a draft advisory at
  `https://github.com/<owner>/aleph-trading/security/advisories/new` (preferred).
- Email the maintainer listed in `pyproject.toml`.

When reporting, please include:

- A description of the vulnerability and its potential impact.
- Steps to reproduce, including any minimal proof-of-concept.
- Your suggested fix or mitigation, if you have one.
- Whether you would like to be credited in the public advisory.

We aim to acknowledge reports within 72 hours and to publish a fix or
mitigation within 30 days for confirmed issues. High-severity issues will be
prioritized.

## Handling API keys

Aleph integrates with multiple LLM providers (OpenAI, PPIO, Kimi/Moonshot,
Anthropic, DashScope, Zhipu, MiniMax, OpenRouter, and others). Treat all
provider API keys as sensitive secrets:

- **Never commit a real key.** `.env.example` is the only env file tracked by
  git; copy it to `.env` (gitignored) for local use.
- Prefer OS-native secret stores (e.g. macOS Keychain via the
  `run_with_ppio.sh` pattern) over plain env vars when possible.
- If you accidentally commit a key, **revoke it on the provider's console
  immediately** — git history rewriting is secondary; the key must be killed
  first.

## Out of scope

- Vulnerabilities in upstream `TradingAgents` itself should be reported to the
  [upstream project](https://github.com/TauricResearch/TradingAgents).
- Issues in third-party LLM providers should be reported to those vendors.
