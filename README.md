# Software Lifecycle

A [Dynatrace App](https://developer.dynatrace.com) that tracks **End-of-Life (EoL) and support dates** for operating systems and software technologies running inside your Dynatrace-monitored environment. It helps teams stay ahead of EOL risks before they become compliance or security issues.

---

## What It Does

| Feature                  | Description                                                                              |
| ------------------------ | ---------------------------------------------------------------------------------------- |
| **Coverage Dashboard**   | High-level EoL coverage stats across hosts and process technologies                      |
| **Process Technologies** | Lists software tech versions discovered in process groups with their EoL status          |
| **OS Versions**          | Lists OS versions found on monitored hosts with support and EoL dates                    |
| **EoL Data Table**       | Browsable lookup of all technology and OS EoL entries                                    |
| **Custom DQL Query**     | Write and run custom Dynatrace Query Language queries against your environment           |
| **BizEvents**            | Automatically generates Dynatrace business events for expired or soon-to-expire entities |
| **Auto Refresh**         | Lookup table is refreshed automatically every 3 days when stale or missing               |

---

## Getting Started

### Prerequisites

- **Node.js** `>=22.0.0`
- Access to a **Dynatrace tenant** with:
  - All OAuth scopes listed in the [Configuration](#configuration) section

### Install

```bash
npm install
```

### Run Locally

You do not need to deploy the app to use it. Running it locally connects to whichever Dynatrace tenant is configured in `app.config.json`.

```bash
npm run start
```

This opens the app in your browser with hot reload enabled. All data is fetched live from your configured Dynatrace environment.

### Deploy to Dynatrace

```bash
npm run deploy
```

Builds and deploys the app directly to the environment URL in `app.config.json`.

---

## Configuration

All configuration lives in **`app.config.json`** at the project root. There are no `.env` files — the Dynatrace SDK handles auth context.

Update `environmentUrl` to point at your own tenant before running or deploying.

> The app blocks rendering at startup until all required OAuth scopes are confirmed. If any scope is missing, an error screen is shown instead of the app.

---

## Architecture

For a detailed breakdown of the data flow and API layer, see [docs/architecture.md](docs/architecture.md).

---

## Routes

The app is served under the base path `/ui`.

| Route                  | Page                         |
| ---------------------- | ---------------------------- |
| `/ui/`                 | Coverage Dashboard (default) |
| `/ui/process-versions` | Process Technology Versions  |
| `/ui/os-versions`      | Host OS Versions             |
| `/ui/eol-data`         | EoL Data Table               |
| `/ui/query`            | Custom DQL Query             |

---

## Tech Stack

| Layer                 | Technology                                   |
| --------------------- | -------------------------------------------- |
| Framework             | React 18, React Router 7                     |
| Language              | TypeScript 5.9                               |
| State & Data Fetching | React Context, TanStack Query 5              |
| UI Components         | Dynatrace Strato Components + Design Tokens  |
| Build Tool            | Dynatrace App Toolkit (`dt-app`)             |
| i18n                  | React-Intl                                   |
| Backend               | Dynatrace SDK clients (no standalone server) |

---

## Limitations

- **Platform-locked** — the app runs inside the Dynatrace browser shell. It cannot be deployed as a standalone web server.
- **Refresh rate-limited** — the lookup table auto-refreshes at most once every 3 days. Manual refresh is always available.
- **Permission-gated** — the entire UI is blocked until all required OAuth scopes are verified. Missing any scope shows an error instead of the app.
- **Node.js `>=22.0.0`** required for local development.

---

> **This repository is archived and is no longer maintained.**
>
> No bug fixes, feature updates, or pull requests will be accepted. The code is provided as-is for reference only. For supported Dynatrace app development resources, visit the [Dynatrace Developer Portal](https://developer.dynatrace.com).
