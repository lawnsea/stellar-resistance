# Deployment

CI publishes the web client as a container image, `ghcr.io/lawnsea/stellar-resistance-web`, for deployment elsewhere. Its `publish` job runs after `check` passes, and builds the image from the `apps/web/dist` that `check` built and tested.

## Image

`apps/web/Dockerfile` serves `dist/` with [nginx](https://nginx.org/) on port 8080, as a non-root user (`nginxinc/nginx-unprivileged`), for `linux/amd64`. `apps/web/nginx.conf`:

- serves `index.html` for any path that isn't a file, so the app does its own routing
- marks `index.html` `no-cache`, so a new build is picked up on the next load
- caches `/assets/` for a year as immutable, since Vite puts a content hash in each name; a missing asset is a 404

Before pushing, the job smoke-tests the image: the app loads at `/` and at a route, the cache headers are set, a missing asset is a 404, and it doesn't run as root.

## Tags

| Event | Tags |
|---|---|
| Push to `main` | `main-<YYYYMMDDHHmmss>-<sha>` (UTC build time, short commit SHA), which sorts by time for image automation, and `main` |
| Pull request from a branch in this repo | `pr-<number>` and `pr-<number>-<sha>` (the PR's head commit) |
| Pull request from a fork | None: forks don't publish |

Only `publish` can write packages; every other job gets a read-only token.
