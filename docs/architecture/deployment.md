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
| Push to `main` | `main-<YYYYMMDDHHmmss>-<sha>` (the commit's UTC time and short SHA), which sorts by commit for image automation however late or often a commit is published, and `main` |
| Pull request from a branch in this repo | `pr-<number>` and `pr-<number>-<sha>` (the PR's head commit) |
| Pull request from a fork, or from Dependabot | None: forks don't publish, and Dependabot's token can't |

`main` and `pr-<number>` move to each new build, so they're only pushed when the build's commit is still the branch's or pull request's head; an older build that finishes last pushes only the tags with its SHA.

Only `publish` can write packages; every other job gets a read-only token.

## Cleanup

`.github/workflows/cleanup-images.yml` runs daily, and can be started by hand. It deletes images older than 30 days that are tagged `pr-*` or untagged, such as an image a re-run replaced under the same tag, along with their platform and attestation children. It never deletes `main` or `main-*` images, or the image an open pull request's `pr-<number>` tag points to, so a long-lived pull request keeps its preview. It uses [`ghcr-cleanup-action`](https://github.com/dataaxiom/ghcr-cleanup-action), pinned to a commit since it can delete packages.

A pull request that changes the workflow dry-runs it with no age limit, listing everything its rules select, in the run's summary.
