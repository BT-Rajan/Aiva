# Aiva

Aiva is a pluggable Node.js framework for building customizable development platforms. It enables developers to create their own no-code/low-code systems or event-driven applications, while the core focuses on stability and environment adaptability.

# Quick Start

```bash
# Create a new Aiva application
npx aiva init my-app
# Change directory to the new application
cd my-app
# Start the application
npx aiva start --quickstart
# Visit the application
http://localhost:3000
```

Default username: `aiva`, password: `aiva` — this is a weak placeholder inherited from the dev-quickstart settings; change it immediately, or override `INIT_ROOT_USERNAME` / `INIT_ROOT_PASSWORD` before first run.
The default database is `sqlite`; you can change it in the `.env` file.

# Upgrade

```bash
# Sync latest packages
npx aiva sync
# Start the application
npx aiva start --quickstart
```

# License

This project is licensed under the [Apache 2.0](LICENSE) License.

# Contributing

- Provide background information on deployment and usage, and describe the situations where the current system services fall short.
- Share usage cases where the current interaction methods do not meet your needs. We will address these based on their impact level.
- You are welcome to directly contribute code. Submit ideas through issues, and we can discuss them together.
