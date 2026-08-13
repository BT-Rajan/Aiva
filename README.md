# Aiva

Aiva is a pluggable Node.js framework for building customizable development platforms. It enables developers to create their own no-code/low-code systems or event-driven applications, while the core focuses on stability and environment adaptability.

> **Note:** Aiva is a standalone fork, derived from [tegojs/tego](https://github.com/tegojs/tego) (Apache-2.0). Rebranding is in progress — some internals (CLI binary name, package scopes, default credentials) still reference the upstream project name and will be updated incrementally. See [Rebrand status](#rebrand-status) below.

# Quick Start

```bash
# Create a new Aiva application
npx tego init my-app
# Change directory to the new application
cd my-app
# Start the application
npx tego start --quickstart
# Visit the application
http://localhost:3000
```

Default username: `tachybase`, password: `!Admin123.` (inherited default, pending rebrand — change on first login).
The default database is `sqlite`; you can change it in the `.env` file.

# Upgrade From Previous Version

```bash
# Sync latest packages
npx tego sync
# Start the application
npx tego start --quickstart
```

# Rebrand Status

This repository was detached from [tegojs/tego](https://github.com/tegojs/tego) with full commit history preserved. The following renaming work is still outstanding:

- [ ] CLI binary (`tego` → `aiva`)
- [ ] Package scope (`@tachybase/*`, `@tego/*` → `@aiva/*`) across ~22 workspace packages
- [ ] Environment variable prefix (`TACHYBASE_*` → `AIVA_*`)
- [ ] Default seed credentials and branding strings
- [ ] `homepage` / `repository` metadata in `package.json` files

# License

This project is licensed under the [Apache 2.0](LICENSE) License. It is derived from the tego/Tachybase project, also licensed under Apache 2.0.

# Contributing

- Provide background information on deployment and usage, and describe the situations where the current system services fall short.
- Share usage cases where the current interaction methods do not meet your needs. We will address these based on their impact level.
- You are welcome to directly contribute code. Submit ideas through issues, and we can discuss them together.
