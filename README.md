# libtiff — GitHub Pages portfolio

Your original black, colorful USB-C portfolio, extended without adding a framework or build step.

## Deploy to GitHub Pages

**No PHP, Node.js server, npm installation, database, or paid hosting is needed.** Node.js runs only on GitHub's build runner to refresh public JSON data and prepare a static deployment. The hosted website remains plain HTML, CSS and JavaScript.

1. Unzip this bundle. Create a public GitHub repository named `libtiff.github.io` (or use your existing site repository). Use a `main` default branch. For another default branch, edit the push branch in `.github/workflows/pages.yml`.
2. Commit the **contents** of this folder at the repository root, including the hidden `.github/workflows/pages.yml` file, `.gitignore` and `.nojekyll`. Do not upload the ZIP itself. If migrating an existing PHP repository, remove the old `server/`, `analytics/` and `youtube/` folders and never commit a PHP file containing your API key. If a key has already been published, revoke/rotate it.
3. In repository **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions**. The first workflow may fail if Pages is not set up yet; run it again after changing the setting.
4. In [Google Cloud Console](https://console.cloud.google.com/), enable **YouTube Data API v3** and create an API key restricted to that API. The GitHub-hosted runner needs to be able to use it: an old hosting-server IP restriction or a website-referrer-only restriction may prevent the build from accessing the API.
5. In repository **Settings → Secrets and variables → Actions → New repository secret**, name it exactly `YOUTUBE_API_KEY` and enter the key as its value. Never put it in JavaScript, YAML, JSON, or any public file. The built-in GitHub Actions token is supplied automatically; no personal access token is required.
6. In **Actions**, select **Update data and deploy GitHub Pages** → **Run workflow** → `main`. Wait for both build and deploy jobs to succeed. The site should be available at https://libtiff.github.io/ (unless you set a custom domain). If migrating a site, use GitHub's Pages settings to configure the domain.

The workflow runs after commits to `main`, every six hours at minute 17 (UTC), and on manual runs. Repository edits, topic changes, releases and playlist changes are reflected after the next successful refresh; use **Run workflow** to update sooner. Scheduled runs can be delayed, and GitHub disables schedules after 60 days without repository activity in public repositories; re-enable the workflow from Actions if needed. YouTube information is not real-time.

### Quick upload with Git

From a terminal inside the extracted folder for a new empty repository:

```bash
git init -b main
git add .
git commit -m "Publish developer portfolio"
git remote add origin https://github.com/libtiff/libtiff.github.io.git
git push -u origin main
```

If the repository already contains commits, clone it and copy the new site's files into the clone, then commit and push normally; don't force-push over its history. If using the web interface to upload, make sure the hidden workflow is also present. The workflow publishes only the static page assets from an allowlist and generated JSON files, not project scripts, credentials or repository configuration.

### Local preview

Run `python -m http.server 8000` inside the extracted folder and open http://localhost:8000. Without generated JSON, the browser falls back to public GitHub data and the YouTube channel/playlist links. To generate real snapshots locally, use Node.js 22+ and provide `YOUTUBE_API_KEY` in your **shell environment** (optional `GH_TOKEN` for the public GitHub API). Run:

```bash
node scripts/refresh-data.mjs
node scripts/build-site.mjs
python -m http.server 8000 --directory _site
```

The generated `.cache/` and `_site/` folders are ignored by Git. Never run a server from a directory containing private files or keys. Run `node --test scripts/test-refresh.mjs scripts/test-retro.mjs` to test refresh and edition logic with simulated API responses; the workflow runs these tests before fetching live data.

## Current and Retro editions

The regular website stays at the root and is called **Current**. The second version is at **/retro/**. There are only two editions.

- `js/edition.js` runs before the Current interface loads. It uses a small legacy-compatible script to recognize PS2/PSP/NetFront user agents and check the actual browser capabilities needed by Current. Unsupported browsers are redirected to Retro. The redirect preserves the selected platform and major content anchors.
- The footer links let visitors manually choose either edition (the manual choice overrides automatic detection and is remembered when local storage is available). Because the Retro pages require no scripts, their Current link uses a query parameter to override detection. A direct visit to /retro/ is always permitted.
- With JavaScript disabled, the Current pages attempt a standard no-script meta redirect and show a plain Retro link if that is not supported. Browsers that cannot establish GitHub Pages' HTTPS connection cannot reach either edition; use a compatible browser or a trusted local copy instead. Actual PS2 and vintage browser testing is still needed.
- Retro uses legacy HTML 3.2-style markup, basic body colors, small text, ordinary links, and ASCII source with character entities. No CSS, JavaScript, images, third-party analytics, or fonts need to load. It has all nine project categories, individual pages, a download directory, recent changelogs, playlist links, subscriber count (when available), and donation links.
- Actions generates fresh Retro pages automatically from the same public GitHub and YouTube snapshots on every deployment. The included `retro/` directory is a local-preview fallback containing only the manual projects; the workflow always regenerates it from available public data rather than copying the fallback. No sample projects or private repository data are added.
- The Retro project pages abbreviate long descriptions and recent changelogs to keep page size down, and link to source/Current for complete details. Downloads point to existing published release files and manual files, not re-uploaded binaries. External GitHub/YouTube/payment sites may require a newer browser.

### Updating an existing GitHub Pages site

To preserve your configured projects, donation settings and YouTube configuration, copy only the changed deployment files into your existing repository:

- `index.html`, `downloads.html`, `css/style.css`, `js/edition.js`
- `scripts/build-retro.mjs`, `scripts/build-site.mjs`, `scripts/test-retro.mjs`
- `.github/workflows/pages.yml`
- `retro/` (local-preview pages; regenerated during deployment)
- `README.md`

Keep your current `js/projects.js`, `js/youtube-config.js`, local images, files, and repository secrets. If you've customized the HTML or CSS since the previous release, merge the relevant edition-switch and fallback markup rather than overwriting your customized design. Commit and push to `main`; no GitHub Pages settings changes are needed.

## What's in this version

- The opening area replaces the generic intro with your GitHub profile (including the YouTube channel name, subscriber count and subscription control) and project video playlist, with cables alongside on desktop and directly after the profile on mobile.
- Five animated cables (PC, Chrome, PS2, PSP and Android), with magnetic snapping, an active signal animation and matching color feedback.
- All nine project types are accessible in compact category tabs with project counts and in the download filters. The five original cables stay in place, with PC renamed Windows.
- Projects are shown in a responsive card catalog with category-specific search. Click a project to open its details, artwork or screenshot (when provided), release downloads, GitHub link, support link and collapsible changelog. Escape or the close button returns to the catalog. Existing category/project deep links still work; Published GitHub releases are refreshed by Actions and opened on demand; missing snapshots fall back to the public API.
- `downloads.html`: a searchable archive of real release files, manual downloads and source repositories; links from the homepage retain the selected platform.
- Shared GitHub integration in `js/data.js`: local projects still work when GitHub is unavailable.
- The original support mug, fonts, artwork, individual project changelogs are preserved. No fictional sample projects are shown by default.

## Make it yours

Edit `js/projects.js`. Your profile handle is configured as `libtiff`. The site uses your GitHub display name and bio when available (the profile card also has your supplied display name and bio as offline fallbacks). Set `email` if you want to expose an email address; otherwise the contact section uses GitHub. Verify the existing donation URLs before publishing; they were retained from your base.

Add a project and host its file in `files/`, or link externally:

```js
{
  platform: "psp", // pc (Windows), chrome, ps2, psp, android, ha, hacks, synology, scripts
  title: "My homebrew project",
  meta: "PSP",
  text: "What it does.",
  image: "img/my-project.png",
  download: "files/my-project.zip",
  compatibility: ["Tested on your hardware / firmware"],
  documentation: [{ label: "Installation", url: "https://example.com/my-project/docs" }],
  video: "", // optional demonstration link
  changelog: [
    { version: "1.0.0", date: "27 Dec 2026", changes: ["First release"] }
  ]
}
```

These example URLs and filenames are placeholders, not actual downloads. Use `downloads: [{url, name, version, date, size, label, kind}]` for multiple files. For an extension on the Chrome Web Store use `downloadKind: "store"` and `downloadLabel: "Open Chrome Web Store"` with its real URL. Each manual download appears in the archive and takes priority over GitHub assets on the project page.

## GitHub

### Publish projects with GitHub topics

Go to a repository on GitHub, edit its About section (gear icon), and add two topics: **dev** and the project type. GitHub topics use lowercase letters, numbers and hyphens.

| Website category | Required GitHub topics |
| --- | --- |
| Windows | `dev`, `windows` |
| Chrome | `dev`, `chrome` |
| PS2 | `dev`, `ps2` |
| PSP | `dev`, `psp` |
| Android | `dev`, `android` |
| Home Assistant | `dev`, `ha` |
| Hacks | `dev`, `hacks` |
| Synology | `dev`, `synology` |
| Scripts | `dev`, `scripts` |

`chrome-extension`, `home-assistant`, and `homeassistant` are also recognized as aliases. You may add more than one type; the repository appears under each matching category, but only once in the unfiltered download catalog. A repository with only `dev` or only a type is excluded.

GitHub Actions queries GitHub's search API (`user:libtiff topic:dev is:public archived:false`) every six hours and saves only eligible public repository metadata and public non-draft releases to `data/github.json`. Both the build and browser check the exact topics and owner, excluding forks, archived/private repositories, the profile/site repository, and names in `SITE.hideRepos`. The browser prefers the snapshot, and uses the public GitHub API if the snapshot is missing/expired. No token is exposed to visitors. Topic removal takes effect after a successful refresh (GitHub's search indexing may add delay); use the manual workflow to refresh sooner.

Existing standalone projects authored in `js/projects.js` stay visible, even without a GitHub repository. To attach a GitHub repository to one, set its `repo` property to the exact repo name; it must pass the same topic filter to appear. Local metadata with an exact title matching an eligible repo is merged rather than duplicated. Repo-linked manual projects are not shown on offline fallback because eligibility cannot be confirmed. Any standalone local entries you no longer want can be removed from `PROJECTS`.

The five animated cables retain their original layout; the remaining categories (Home Assistant, Hacks, Synology, Scripts) are available in the project tabs and downloads page. The internal Windows platform ID remains `pc` so old links keep working; `windows` is also accepted in a URL.

Attach binaries to GitHub Releases. The project view prefers compatible packaged assets (stable versions before pre-releases), not automatic source ZIPs. The archive shows attached release assets and labels source repositories separately. The archive scans up to 20 repositories per batch and 20 releases per repository. Use **Check more releases** to continue or **Check releases** on an individual repository. The release metadata is normally pre-fetched by Actions. Missing release checks fall back to the public API, with a ten-minute per-browser cache; rate limits can cause partial results. The snapshot contains links rather than copies of binary files.

## Project images and details

Put screenshots in `img/` and set `image`. A 4:3 image suits desktop and PS2; a 16:9 image works best for PSP, portrait for Android. The included illustrations are drawings, not real software screenshots. Optional `compatibility`, `documentation` and `video` fields enable richer descriptions without modifying HTML. Project links support `index.html#ps2/PS2Tube` and archive links support `downloads.html?platform=ps2&q=PS2Tube`.

## Hosting

GitHub Pages hosts the static output. Keep larger binaries in GitHub Releases; the website links to them. Do not add credentials or private assets to the repository. You can connect a custom domain in Settings → Pages.

## Files

- `index.html` / `downloads.html`: page structures
- `css/style.css`: shared theme and responsive layout
- `js/projects.js`: profile and editable projects
- `js/data.js`: shared data and release handling
- `js/main.js`: project viewer, profile, support and cable interactions
- `js/downloads.js`: file catalog and filtering
- `fonts/`, `img/`, `files/`: local resources
- `.github/workflows/pages.yml`: scheduled refresh and deployment
- `scripts/refresh-data.mjs`: public-only GitHub and YouTube data generation
- `scripts/build-site.mjs`: static artifact assembly
- `data/github.json`, `data/youtube.json`: generated inside the deployed site, not committed

## Support and voluntary donations

This version keeps downloads free. Every real project and file has a contextual support link. A small optional thank-you appears after a download/store-link click without blocking the file or claiming a completed download. The project link is retained when visitors arrive at the support section. Individual project changelogs remain available in the project viewer.

Edit the `support` object in `js/projects.js`:

- `paypal` and `coffee`: your existing payment-provider URLs. Verify both before going live. PayPal gets the selected contribution; Buy Me a Coffee lets the visitor select an amount on its own site.
- `amounts` and `amountMessages`: contribution suggestions. A Custom option supports values from 1 to 10,000 in the configured currency. The mug is a **contribution preview**, not a real-time donation meter.
- `monthlyUrl` and `monthlyLabel`: optional real monthly-support membership URL, for example a membership you set up with your payment provider. The monthly switch is hidden until a valid HTTPS URL is supplied. No GitHub Sponsors integration is included.
- `funding.target`, `funding.received`, `funding.period` and `funding.updated`: enter the real amount you're aiming for, actual received donations, the month (YYYY-MM), and the last update date. The funding meter stays hidden until valid figures and a month are entered. It does not update automatically or infer donations from clicks.

### Optional conversion analytics

Analytics is **disabled by default**. You can optionally connect an existing external collector or Umami account. No analytics PHP, database or credentials are hosted by GitHub Pages.

To use [Umami](https://umami.is/), create a website in your own Umami service, copy its actual tracker script URL and website ID, and edit `SITE.analytics` in `js/projects.js`:

```js
analytics: {
  endpoint: "",
  umami: {
    scriptUrl: "", // exact HTTPS tracker script URL from your Umami dashboard
    websiteId: ""  // website UUID from your dashboard
  }
},
```

The adapter sends manual events such as `archive_view`, `project_view`, `download_click`, `support_click`, `provider_click`, `share_click` and YouTube clicks with project and placement properties. Automatic pageview tracking is disabled; the script requests exclusion of query strings and hashes. The adapter checks Global Privacy Control/Do Not Track before loading or sending. The external service may still process standard network/browser metadata: verify its privacy settings and add a suitable privacy notice before enabling it. This integration is optional and requires your own tracker; no service is configured automatically.

Alternatively, set `analytics.endpoint` to an external HTTPS collector you control that accepts JSON `{event, project, placement}` as a POST with content type `text/plain;charset=UTF-8`. Enable CORS for your exact Pages origin, without credentials, and apply request limits. The custom endpoint takes priority over Umami. No amounts, user identifiers, search text or payment status are in the custom event payload.

Provider clicks are **not completed donations**. Compare click counts with actual payments in your payment-provider dashboard and update the optional funding goal manually.

## YouTube community and project video playlist

The homepage has a YouTube channel strip, publicly reported subscriber count, Subscribe on YouTube link, and a playlist-only video gallery. The existing project viewer, support section and downloads remain unchanged. The gallery preserves playlist order, shows thumbnail images with duration overlays and accessible titles, inside the same 92px gray deck as the cable categories (stacked directly below them on mobile); use the previous/next arrows, keyboard arrows, touch swipe or a trackpad to browse the whole playlist without making the homepage taller. A video plays in a privacy-enhanced YouTube embed only after the visitor clicks Play. If embedding is disabled, the card links to YouTube instead; YouTube may still display recommendations inside its own player.

### Channel and playlist

`js/youtube-config.js` is already set to @bboyjcm and playlist PL1E02C2A4F7A2DB58. The runner reads that same public configuration, so there is no second file to keep in sync. The API key belongs only in the GitHub Actions secret.

The gallery only displays available public videos from your channel that are members of this playlist. It preserves playlist order, deduplicates members and excludes private, deleted, unlisted, and other creators' videos by default. Change `ownVideosOnly` or `includeUnlisted` in `js/youtube-config.js` only if you intentionally want to publish those additional videos. The gallery scans up to 150 playlist members (configurable to 500); the full playlist remains available on YouTube. Keep the playlist accessible and add only your project videos.

The public subscriber count is the value returned by the YouTube Data API, which can be rounded or hidden. The site shows a dash if unavailable and a last updated timestamp.

### Automatic updates on GitHub Pages

The homepage reads `data/youtube.json`, generated by the workflow every six hours. The browser does not call the YouTube Data API and no visitor sees the key. It checks the static file periodically while the page is visible. When a refresh fails, recent matching data may be retained and marked cached, for at most 72 hours after its original fetch. If there is no usable snapshot, the channel and playlist links remain available and the count shows a dash. If only the playlist fails on a first fetch, verified channel data is still shown. The deck keeps its current compact layout and the screen-reader status reports refresh details.

### YouTube privacy and tracking

Video thumbnails and the channel avatar are fetched from YouTube/Google image hosts. The embedded player is loaded only on an explicit Play click, using YouTube's privacy-enhanced embed URL. Use a suitable privacy notice for your deployment. Optional existing aggregate analytics can count subscribe-link clicks, play clicks, playlist-link clicks and watch-link clicks; these are interaction events, never confirmations that someone subscribed, watched a video, or donated.

API references:
- https://developers.google.com/youtube/v3/docs/channels
- https://developers.google.com/youtube/v3/docs/playlistItems/list
- https://developers.google.com/youtube/v3/docs/videos
- https://support.google.com/youtube/answer/171780
