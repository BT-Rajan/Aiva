# aiva

The `aiva` CLI — scaffolds, runs, and upgrades Aiva applications.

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

This project is licensed under the [Apache 2.0](../../LICENSE) License.

# Third-party Code Notice

This project includes code from third-party libraries such as RequireJS, JsonLogic, NocoBase, Formily, and Ant Design. This code adheres to their original licenses and agreements. It will be gradually rewritten over time — please be mindful of this when using it in the early stages of the project.

# Contributing

- Provide background information on deployment and usage, and describe the situations where the current system services fall short.
- Share usage cases where the current interaction methods do not meet your needs. We will address these based on their impact level.
- You are welcome to directly contribute code. Submit ideas through issues, and we can discuss them together.
