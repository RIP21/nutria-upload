# Backend App

## TL:DR; I need to run it ⚡️

```shell
pnpm dev
```

## Available commands 📜

```bash
dev # runs only server in watch mode
dev:infra # starts Redis cluster using docker compose
test # run unit tests once
test:watch # ^ but watch
test:watch-ui # ^ but also with fancy ui
test:e2e # run e2e tests
test:e2e:watch # ^ but watch
test:e2e:watch-ui # ^ but also with fancy ui
lint # runs ESLint
lint:fix # ^ but fixes some of the issues
format # runs prettier against all files
tsc # type-checks the project
precommit # runs precommit lint check
```

## Some tips:

1. While testing we prefer using cuid for reliability

```ts
// good
id: cuid(),

// bad
id: faker.string.uuid(),
```
