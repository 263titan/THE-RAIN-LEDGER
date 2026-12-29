# Deployment — GitHub Pages

## Public site boundary

The GitHub Pages artifact is built exclusively from `site/`. The workflow must never upload the repository root, manuscript folders, production research or private working material as a deployment shortcut.

The current site is a small static project landing page. It is not the writing workspace, the Story Engine UI or a full documentation portal.

## Deployment flow

1. A push to `main` or a manual run from `main` starts the Pages workflow.
2. CI checks the site entry point and copies only `site/` into the deployment artifact.
3. The Pages artifact is uploaded using the supported Pages artifact action.
4. A separate job deploys to the `github-pages` environment with least-privilege permissions.
5. Pull requests and non-default branches never deploy to production.

## One-time repository setting

In GitHub repository Settings → Pages, set the publishing source to **GitHub Actions**. The workflow cannot complete a first deployment until Pages is enabled for Actions publishing.

## Security and operations

- Keep the deployment job limited to `pages: write` and `id-token: write`.
- Restrict the `github-pages` environment to the default branch and add required reviewers if the project needs a manual production gate.
- Do not place secrets, personal data, unreleased manuscripts or private production material in `site/`.
- Keep deployment artifacts small and static.
- Check the deployment URL and workflow logs after every first deployment.
- Custom domains must be configured in repository Pages settings; a `CNAME` file alone does not configure a domain.

## Rollback

Redeploy a previously successful `main` commit by reverting the site change and merging the revert, or by running the workflow against a reviewed recovery commit. Do not rewrite published history to roll back a site.
