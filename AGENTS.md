# web-push-web-library: agent guide

Read the workspace guide first, [`../sharadox-tool/AGENTS.md`](https://github.com/Sharadox/sharadox-tool/blob/index/AGENTS.md): its rules are never broken, and its topic files in `../sharadox-tool/agent/topic/` (`library.md` and `engineering-standard.md` here) hold the details. This file holds only what is particular to this repository.

## What it is for

Web Push for any application: VAPID keys and signatures, aes128gcm payload encryption, sending, browser subscription and a service-worker notification helper, on WebCrypto.

## Layout

The standard layout (see `engineering-standard.md`), and:

- `source/<module>/`: one module per folder. Server: `vapid-key-create`, `vapid-key-export`, `vapid-key-import`,
  `vapid-token-create`, `vapid-token-verify`, `payload-encrypt`, `payload-decrypt`, `subscription-check`,
  `notification-send`. Browser: `permission-read`, `permission-request`, `push-subscribe`, `push-unsubscribe`. Service
  worker: `push-listen`, `notification-payload-read`. Building blocks: `content-key-derive`, `p-256-private-key-import`,
  `point-check`, `byte-decode`.
- `source/test-fixture/rfc-8291-vector/`: RFC 8291's example keys, salt, plaintext and message, verbatim (not built,
  not measured)

## Commands

`pnpm install`, then `pnpm verify` runs every quick check (format, lint, type check, unit tests, build); `ship` runs it before pushing. Also:

- **Test:** `pnpm test:unit` (Vitest, 100% coverage), `pnpm test:benchmark`.
- **Build:** `pnpm build`.
- **Documentation:** `pnpm documentation:build` (`documentation-generate`: `documentation.json`, `llms.txt` and the README from the JSDoc and `source/guide/index.md`; never edit those three by hand, `pnpm lint` fails while they are stale).

## Rules of this library

- **Only WebCrypto** (ECDH P-256, HKDF, AES-GCM, ECDSA): no home-made cryptography and no `web-push` package. If
  WebCrypto ever lacks something, an audited library (`@noble`) comes before writing anything.
- **The RFC vectors stay verbatim.** `payload-encrypt` must give RFC 8291's example message byte for byte; a change
  that breaks it is wrong, whatever else passes.
- **No network in tests:** `sendNotification` takes an injectable `fetch`.
- Generic and unbranded: no product's words, addresses or styles; an application passes its own (fallback title,
  icon, subject).

## Specialist

An agent opened here is this repository's specialist (the workspace guide's "Agents and worktrees"): it changes only this repository, ships with `ship`, `check` and `merge`, and reports back to the orchestrator.

## License

Sharadox Open Source License (Licença de Código Aberto Sharadox), version 0.3.0 (`LICENSE.md`; see `license.md`).
