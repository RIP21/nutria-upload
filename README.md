# Nutria

Live Demo: https://definitely-adapting-ant.ngrok-free.app/

To run it. Follow the guide up to pnpm install. And then go and run `pnpm dev` commands in `apps/nutria-web` and `apps/fastify`.

Also, ask us for private key to unencrypt sensitive keys :) We won't push it obviously.

Nutria is a monorepo project for all core code, managed with NX, PNPM, and various other tools to streamline development processes.

## Table of Contents

- [Developer Guide](#developer-guide-)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Scripts](#scripts)
- [Running Tasks](#running-tasks)
- [Project Structure](#project-structure)
- [Tools and Technologies](#tools-and-technologies)
- [Editor Setup](#editor-setup-)

## Developer Guide 📚

### Glossary of terms 📖

**FE** - Frontend
**BE** - Backend
**Package** - monorepo module/package that is listed in `pnpm-workspace.yaml` and has its `package.json`

> ⚠️⚠️⚠️ You can find the best practices and other docs that you HAVE TO READ [here](/docs/pages)

### Env setup for Windows

JetBrains:
[Setup WSL for JetBrains](https://www.jetbrains.com/help/webstorm/how-to-use-wsl-development-environment-in-product.html#ws_wsl_node_interpreter_configure)

VSCode:
[Setup WSL for VSCode](https://code.visualstudio.com/docs/remote/wsl)

Then run:

```sh
# install latest NVM (you can check if there is a new version available)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.3/install.sh | bash
nvm install --lts
nvm install node
```

Clone [THIS](https://github.com/4L-aviation/core.git) repo under your linux file system. Your root should look something like this:

```
\\wsl.localhost\Ubuntu-22.04\home\<YOUR_USER>\projects\4_l_core
```

## Prerequisites

- [Node.js](https://nodejs.org/) (version specified in `.nvmrc` or `.node-version`)
- [PNPM](https://pnpm.io/) (version 9.4.0)
- [Docker](https://www.docker.com/)

## Installation

1. Setup your `nvm` for automatic node version management:
   Follow the [deeper shell integration](https://github.com/nvm-sh/nvm/blob/master/README.md#deeper-shell-integration) guide.

2. Install PNPM and NX:

   ```sh
   corepack enable pnpm
   npm install nx --location=global
   ```

3. Clone the repository:

   ```sh
   git clone https://github.com/your-username/nutria.git
   cd nutria
   ```

4. Install dependencies:

   ```sh
   pnpm install
   ```

5. Build all packages:
   ```sh
   pnpm build
   ```

### Docker Setup

#### On Mac

```sh
brew install --cask docker
```

#### On Windows WSL

Follow the [Setup Docker on Ubuntu](https://docs.docker.com/engine/install/ubuntu/#install-using-the-repository) guide.

## Scripts

Here's an overview of the available scripts:

- `pnpm build`: Build all projects in the monorepo.
- `pnpm clean`: Clean various caches and build artifacts.
- `pnpm format`: Format all supported files using Prettier.
- `pnpm lint`: Run linting on all projects.
- `pnpm lint:fix`: Run linting and attempt to fix issues automatically.
- `pnpm typecheck`: Run type checking on all TypeScript projects.
- `pnpm test:e2e`: Run end-to-end tests.
- `pnpm test:no-watch`: Run tests without watch mode.
- `pnpm test:types`: Run type-related tests.

Syncpack-related scripts:

- `pnpm syncpack:format`: Format package.json files.
- `pnpm syncpack:lint`: Lint package.json files.
- `pnpm syncpack:fix-missmatches`: Fix mismatched dependencies.
- `pnpm syncpack:list-missmatches`: List mismatched dependencies.
- `pnpm syncpack:update`: Update dependencies.

For a full list of scripts, refer to the `scripts` section in `package.json`.

## Running Tasks

To execute tasks with Nx use the following syntax:

```
nx <target> <project> <...options>
```

You can also run multiple targets:

```
nx run-many -t <target1> <target2>
```

..or add `-p` to filter specific projects

```
nx run-many -t <target1> <target2> -p <proj1> <proj2>
```

Targets can be defined in the `package.json` or `projects.json`. Learn more [in the docs](https://nx.dev/core-features/run-tasks).

## Project Structure

This is a monorepo managed with NX. The specific structure of the project and its subpackages is defined in the `pnpm-workspace.yaml` file.

## Tools and Technologies

- [NX](https://nx.dev/): Used for managing the monorepo and running tasks across multiple projects.
- [PNPM](https://pnpm.io/): Package manager used for efficient dependency management.
- [Prettier](https://prettier.io/): Code formatter for maintaining consistent code style.
- [ESLint](https://eslint.org/): Linting tool for identifying and fixing code issues.
- [TypeScript](https://www.typescriptlang.org/): Superset of JavaScript used for adding static types.
- [Husky](https://typicode.github.io/husky/): Used for managing Git hooks.
- [Syncpack](https://github.com/JamieMason/syncpack): Tool for managing consistent dependencies across the monorepo.
- [Docker](https://www.docker.com/): Containerization platform for consistent development and deployment environments.

## Editor Setup 🧑‍💻

For VSCode, add the following to your workspace `settings.json`:

```json
{
  "eslint.workingDirectories": [{ "mode": "auto" }]
}
```

This ensures that ESLint uses the correct config for each package.

For better editor integration, check out the [Nx Console extensions](https://nx.dev/nx-console). It provides autocomplete support, a UI for exploring and running tasks & generators, and more! Available for VSCode, IntelliJ and comes with an LSP for Vim users.
