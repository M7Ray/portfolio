# Mohammad Rayyan · Portfolio

Static portfolio site for **Mohammad Rayyan, IT Business Analyst (Doha, Qatar)**.
Plain HTML, CSS and vanilla JavaScript: no build step, no backend, no paid services, no JS libraries.

Live URL once deployed: **https://m7ray.github.io/portfolio/**

---

## Folder structure

```
portfolio/                  ← repository root
├── index.html              ← the whole page (content lives here)
├── .nojekyll               ← tells GitHub Pages to serve files as-is (skips Jekyll)
├── README.md
└── assets/
    ├── cv.pdf              ← "Download CV" file (replace with your latest, keep the name)
    ├── favicon.svg
    ├── css/
    │   └── styles.css      ← colours, layout, dark/light themes
    └── js/
        ├── theme-init.js   ← sets dark/light before first paint (no flash)
        └── main.js         ← entrance animation, case track, hold-to-open, dialog, copy email
```

All paths are **relative** (`assets/cv.pdf`, not `/assets/cv.pdf`). That matters: this site lives at
`/portfolio/`, so an absolute `/assets/cv.pdf` would point to `m7ray.github.io/assets/cv.pdf` and 404.
Relative paths work on GitHub Pages, on a custom domain, and when you double-click `index.html` locally.

---

## Preview locally (before deploying)

**Option A: double-click.** Open `index.html` in Microsoft Edge (right-click → *Open with* → *Microsoft Edge*).
Everything works from the folder, including Download CV.

**Option B: a local server** (closest to GitHub Pages). In a terminal inside this folder:

```bash
python -m http.server 8000
```

then open http://localhost:8000. The "Copy" button next to the email only appears on `https://` or `localhost`,
because browsers only allow clipboard access there.

Fonts load from Google Fonts. Offline, the site falls back to Segoe UI and Cascadia Mono on Windows.

---

## Deploy to GitHub Pages

You already have a `portfolio` repository serving `m7ray.github.io/portfolio/`. These steps replace it.

### Option 1: GitHub website (no command line)

1. Open https://github.com/m7ray/portfolio.
2. *(Recommended)* Keep a copy of the old site: branch dropdown → type `old-site` → **Create branch: old-site from main**.
3. Back on `main`, delete the old site files (open each file → ⋯ → **Delete file**), or skip this if the names match and you are overwriting them.
4. **Add file → Upload files**, then drag in the *contents* of this folder (`index.html`, `README.md`, `.nojekyll` and the `assets` folder).
   Windows Explorer hides `.nojekyll` by default; it is optional, so it is fine if it does not upload.
5. Commit to `main`.
6. **Settings → Pages → Build and deployment**: Source **Deploy from a branch**, Branch **main**, folder **/ (root)** → **Save**.
7. Wait 1–2 minutes (progress shows under the **Actions** tab), then open https://m7ray.github.io/portfolio/.

### Option 2: command line

```bash
git clone https://github.com/m7ray/portfolio.git
cd portfolio
git checkout -b old-site && git push -u origin old-site   # optional backup of the current site
git checkout main
git rm -r --quiet .                                        # remove the old files (history is kept)
# copy everything from this folder into ./portfolio, then:
git add -A
git commit -m "New portfolio site"
git push origin main
```

Then set **Settings → Pages** to *Deploy from a branch → main → / (root)* if it is not set already.

### Prefer a `/docs` folder?

Put all files inside a `docs/` folder at the repository root and choose **main → /docs** in Settings → Pages.
Nothing in the code needs to change, because every path is relative.

### Want it at `m7ray.github.io` (no `/portfolio`)?

Create a repository named exactly `m7ray.github.io` and upload the same files to its root.
If you do, update the `canonical` and `og:url` tags near the top of `index.html`.

---

## Updating content

- **CV:** replace `assets/cv.pdf` with your new PDF using the same file name.
- **Text:** everything is in `index.html`, section by section (`<!-- ============ Experience ============ -->` and so on).
- **Case study details:** each case card has a `<template data-case-details>` block; its contents appear in the pop-up.
- **Colours:** the two themes are the variable blocks at the top of `assets/css/styles.css`.

---

## Security notes

- **Content Security Policy** is set with a `<meta>` tag (GitHub Pages cannot send custom headers):
  scripts and styles only from this site, plus Google Fonts. No inline scripts or inline event handlers.
  If you add a third-party script later, add its origin to `script-src`.
- `frame-ancestors` cannot be set from a `<meta>` tag; GitHub Pages does not offer anti-framing headers.
- All external links open with `target="_blank" rel="noopener noreferrer"`.
- The JavaScript never uses `innerHTML`; dynamic text is set with `textContent`, and case details are
  cloned from inert `<template>` elements.
- No secrets, API keys, forms or trackers.

## Accessibility and motion

- Keyboard: skip link, visible focus rings, the case track scrolls to whichever card receives focus, `Esc` closes the menu and dialog.
- `prefers-reduced-motion`: no decode/typewriter, no pinned horizontal scroll (cases become a two-column grid), no animated trace.
- Press-and-hold is an extra on touch screens; every case also has a **View case details** button.

Icons are from [Lucide](https://lucide.dev) (ISC licence), inlined as an SVG sprite.
