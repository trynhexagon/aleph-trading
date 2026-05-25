# Contributing to Aleph

Thanks for your interest in Aleph. This project is a downstream derivative of
[TradingAgents](https://github.com/TauricResearch/TradingAgents) that adds a
FastAPI backend, a web UI, and several LLM-provider integrations (PPIO, Kimi,
DashScope, Zhipu, MiniMax, etc.). Contributions of any size are welcome.

## TL;DR

1. Fork the repo, create a feature branch.
2. Set up a local dev environment (`uv sync` or `pip install -e .`).
3. Copy `.env.example` to `.env` and fill in **your own** API keys — never
   commit real credentials.
4. Run the test suite (`pytest`) before opening a PR.
5. Open a PR against `main` with a description of what changed and why.

## Where to start

| Area | Path | Notes |
|------|------|-------|
| Agent graph & dataflows | `tradingagents/` | Inherited from upstream; coordinate with upstream where possible. |
| Aleph backend | `aleph_backend/` | FastAPI app, REST contract in `API_CONTRACT.md`. |
| Aleph web UI | `aleph/` | Static frontend (HTML / JSX atoms / screens). |
| CLI extensions | `cli/` | Click-based commands wrapping the graph. |
| Tests | `tests/`, `aleph_backend/tests/` | pytest. |

## Coding conventions

- Python ≥ 3.10. Format with `ruff format`; lint with `ruff check`.
- Keep functions small and well-named; default to no docstrings unless a hidden
  invariant or constraint needs to be captured.
- New LLM-provider clients go under `tradingagents/llm_clients/` and follow the
  existing interface (lazy import, env-var key lookup, base-URL override).
- Never hardcode API keys. Read them from environment variables or from
  user-supplied config files that live outside the repo.

## Commit messages

Short, present-tense, scoped. Examples:

```
feat(backend): add /runs streaming endpoint
fix(cli): respect TRADINGAGENTS_OUTPUT_LANGUAGE env var
docs(readme): clarify PPIO setup
```

Aleph-specific commits may be prefixed with `[Aleph]` to make the boundary
between upstream-shaped changes and Aleph-only changes obvious in git history.

## Tests

- Unit tests live next to the code they cover.
- Integration tests that hit live LLMs should be marked with
  `@pytest.mark.live` and are excluded from default runs.
- For new agents or graph nodes, add at least one offline test using the
  existing fixtures.

## Reporting bugs / requesting features

Use the issue templates under `.github/ISSUE_TEMPLATE/`. Please include:

- What you ran, what you expected, what happened instead.
- Your provider preset and model name (not the key).
- Relevant logs with secrets redacted.

## Disclosure

Security issues should not be filed publicly — see `SECURITY.md`.

## License

By contributing you agree your contributions will be licensed under the
Apache License 2.0. See `LICENSE`.
