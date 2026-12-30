# Deployment — GitHub Pages

## Public site boundary

The Pages artifact is built from two explicitly allowlisted public directories:

- `site/` — the public project website and its static assets.
- `apps/studio/public/` — the interactive World Studio, published under `/studio/`.

The workflow must never upload the repository root, manuscript folders, production research, private working material or build caches as a deployment shortcut. Only files deliberately placed in the public directories above are eligible for publication.

The public website is not the writing workspace, Story Engine UI or a documentation dump. Keep unreleased manuscripts, personal data, secrets, provider credentials and private production material out of both public directories.

## Deployment flow

1. A push to `main` affecting `site/**`, `apps/studio/public/**` or the Pages workflow starts the deployment workflow.
2. Pull requests run the build and artifact validation but never deploy production.
3. CI checks both entry points, assembles the site root and `/studio/` subdirectory, and adds `.nojekyll`.
4. The Pages artifact is uploaded using the supported Pages artifact action.
5. A separate job deploys only from `main` to the `github-pages` environment with least-privilege permissions.
6. Verify the deployment URL and workflow logs after the first deployment and after material routing changes.

## One-time repository setting

In GitHub repository Settings → Pages, set the publishing source to **GitHub Actions**. The workflow cannot complete a first deployment until Pages is enabled for Actions publishing.

## Security and operations

- Keep the deployment job limited to `pages: write` and `id-token: write`.
- Restrict the `github-pages` environment to the default branch and add required reviewers if the project needs a manual production gate.
- Keep API credentials server-side; never put them in static HTML, JavaScript or build artifacts.
- The World Studio's sample data is fictional and non-canon. Its local Python API is not a production-hosted backend.
- Production API use requires an authenticated HTTPS gateway, durable storage, rate limiting, origin controls and an approved provider configuration.
- Custom domains must be configured in repository Pages settings; a `CNAME` file alone does not configure a domain.

## Rollback

Redeploy a previously successful `main` commit by reverting the site change and merging the revert, or by running the workflow against a reviewed recovery commit. Do not rewrite published history to roll back a site.
