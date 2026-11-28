# GitHub and Cloudflare

The public [youssefjedidi/vitala](https://github.com/youssefjedidi/vitala) repository contains this app directory. Keep Output C and participant records in the team's Drive folders. This setup uses Cloudflare Pages Git integration for the existing static React app; the Output C Worker remains unchanged.

## Connect the repository

The local `origin` points to that repository. The following settings describe the Git-based hosting setup.

1. Review the files in this app-only repository, including `package-lock.json`, tests and `.github/workflows/check.yml`. The ignore file excludes `node_modules`, `dist` and local environment files. No unrelated University files belong in this repository.
2. After review, commit and push `main`. Invite the teammates who will edit the code.
3. In Cloudflare, open Workers & Pages → Create application → Pages → Import an existing Git repository. Select GitHub and the Vitala repository. If Cloudflare requests GitHub access, authorize access to this repository only.
4. Use these build settings:

| Setting | Value |
| --- | --- |
| Project name | `vitala-soen357-phase3`, if available |
| Production branch | `main` |
| Root directory | Repository root; leave blank |
| Build command | `npm test && npm run build` |
| Build output directory | `dist` |
| Build environment variable | `NODE_VERSION` = `22` in Production and Preview |

The app needs no API tokens or Cloudflare secrets. Cloudflare's GitHub connection handles deployment. The GitHub workflow checks installs, tests and builds; Cloudflare also runs the tests before publishing a build. Later pushes to `main` update the same production URL. Use the actual hostname returned by Cloudflare when sharing it.

## Preserve the testing versions

Before Round 1, create a `v1` branch at the reviewed V1 commit and push it. In the Pages project's Settings → Builds → Branch control, keep automatic production deployments enabled and preview deployments enabled for `v1` (or all non-production branches).

Pages supplies both a branch alias, `v1.<project>.pages.dev`, and a deployment-specific `<hash>.<project>.pages.dev` URL. Use the exact deployment URL for participant records. The branch alias changes if someone pushes to `v1`, so leave that branch unchanged once testing starts. Keep the source ZIP in `01_Website-V1` as well.

Continue work on `main` or feature branches. Freeze `v2`, `v3` and `v4` at the corresponding checked revisions. The production URL follows ongoing work; each round's recorded deployment URL identifies what that round tested. Preview URLs are public by default, including previews built from private repositories.

## Check the first hosted build

Open the deployment on a phone and run all three tasks. Confirm the food catalog loads, unit changes preserve the estimate, saved entries survive reload, and reset affects only the current website address. Record the deployed commit and URL in the shared report and AI-use log. Local results do not verify a hosted build.

Keep the exact deployment URLs and source archives in the artifact package. Cloudflare may delete older preview deployments under its retention limits, so a hosted preview is not the only archive.

## Official setup references

- [React build settings](https://developers.cloudflare.com/pages/framework-guides/deploy-a-react-site/)
- [Git setup and private repository support](https://developers.cloudflare.com/pages/get-started/git-integration/)
- [GitHub repository access](https://developers.cloudflare.com/pages/configuration/git-integration/github-integration/)
- [Branch controls](https://developers.cloudflare.com/pages/configuration/branch-build-controls/)
- [Preview URLs and aliases](https://developers.cloudflare.com/pages/configuration/preview-deployments/)
- [Node.js build versions](https://developers.cloudflare.com/pages/configuration/build-image/)
