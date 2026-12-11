# Tech stack

| Concern | Choice |
|---|---|
| Language | [TypeScript](https://www.typescriptlang.org/) |
| Typecheck | [`tsc`](https://www.typescriptlang.org/docs/handbook/compiler-options.html) |
| UI framework | [React](https://react.dev/) |
| Component library | [React Aria Components](https://react-spectrum.adobe.com/react-aria/components.html) |
| CSS framework | [Tailwind CSS](https://tailwindcss.com/) |
| Bundler / dev server | [Vite](https://vite.dev/) |
| Test | [Vitest](https://vitest.dev/) |
| Lint / format | [Biome](https://biomejs.dev/) |
| Package manager | [pnpm workspaces](https://pnpm.io/workspaces) |
| CI | [GitHub Actions](https://docs.github.com/actions) |
| Container image | [nginx](https://nginx.org/) ([unprivileged](https://github.com/nginx/docker-nginx-unprivileged)) on [GHCR](https://docs.github.com/packages/working-with-a-github-packages-registry/working-with-the-container-registry); see [deployment](deployment.md) |
