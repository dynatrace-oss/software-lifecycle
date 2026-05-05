# Architecture

## Data Flow

### Overview

```
assets/eol-data.json (static EoL database)
│
▼
[create-lookup-table.function]
├─ DQL → fetch unique OS versions from dt.entity.host
├─ DQL → fetch unique software technologies from dt.entity.process_group
├─ Match each against eol-data.json (+ heuristics + string similarity)
└─ Save matched results as a Grail lookup table (/lookups/eol-data)
│
▼
[EOLContext] (frontend)
├─ On load: checks if lookup table exists and is fresh (< 3 days old)
└─ If missing or stale: auto-triggers create-lookup-table.function
│
▼
[React pages]
└─ DQL queries JOIN against /lookups/eol-data to display coverage, lists, etc.
│
▼
[create-bizevents.function]
├─ DQL → finds hosts and process groups with expired/expiring EoL entries
└─ Uploads a BizEvent per bad entity (idempotent, SHA256-based IDs)
```

## API Layer (`/api`)

### `create-lookup-table.function.ts`

This is the core data-building step. It runs as a Dynatrace serverless function:

1. **Fetch OS versions** — DQL query against `dt.entity.host`, parsing the `osVersion` field into a normalized OS name and version number.
2. **Match OSes** — Each OS is matched against `assets/eol-data.json` using:
   - Direct name lookup (e.g. `windows`, `ubuntu`)
   - Keyword heuristics from `assets/heuristics.json`
   - String-similarity fallback via `findMostSimilarTech`
3. **Fetch process technologies** — DQL query against `dt.entity.process_group`, expanding `softwareTechnologies`.
4. **Match technologies** — Same matching pipeline as OSes, using version similarity when an exact version isn't found.
5. **Save lookup table** — Merged OS + technology EoL data is written to Grail as `/lookups/eol-data`, which other DQL queries can `JOIN` against.
6. **Return stats** — Matched vs. unmatched counts per category are returned to the frontend.

### `create-bizevents.function.ts`

Runs after the lookup table is built (manually or auto-triggered):

1. **Find bad hosts** — DQL joins `dt.entity.host` against the lookup table, filters for matched entities, then cross-joins open security vulnerabilities per host.
2. **Find bad technologies** — Same for `dt.entity.process_group_instance`.
3. **Upload BizEvents** — One CloudEvent-formatted BizEvent per bad entity is uploaded via `uploadBizEvents`. IDs are SHA256-hashed from entity ID + name + tech/OS fields, making uploads idempotent.

### `assets/eol-data.json`

The static source of truth for all EoL dates. It is a flat array of technology objects where each entry contains release cycles with fields like `eol`, `support`, `lts`, `releaseDate`, and `latestReleaseDate`. This file is bundled at build time — it does not call any external API at runtime.
