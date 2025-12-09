# Project Overview

This project is a backend for KNEX, built with TypeScript and deployed as a Google Cloud Function using Firebase. The main application logic resides in the `functions` directory, with the primary entry point at `functions/src/index.ts`.

The project is configured to use two Firebase codebases: `default` and `knex-api24`.

The `openapi_new.json` file has been updated to include detailed descriptions for parameters and responses, as well as examples for many of the endpoints.

## Building and Running

All commands should be run from the `functions` directory.

**Installation:**

```bash
cd functions
npm install
```

**Linting:**

```bash
npm run lint
```

**Building:**

```bash
npm run build
```

**Running Locally:**

To run the functions locally using the Firebase Emulator Suite:

```bash
npm run serve
```

**Deployment:**

To deploy the functions to Firebase:

```bash
npm run deploy
```

**Viewing Logs:**

To view logs from the deployed functions:

```bash
npm run logs
```

## Development Conventions

*   **Language:** TypeScript
*   **Linting:** ESLint is used for linting, with rules extending from `eslint:recommended`, `google`, and `@typescript-eslint/recommended`. Key style conventions include:
    *   Double quotes for strings.
    *   2-space indentation.
*   **Directory Structure:**
    *   Source code: `functions/src`
    *   Compiled output: `functions/lib`
*   **Pre-deploy script:** The `firebase.json` configuration ensures that the linter and build scripts are run before each deployment.