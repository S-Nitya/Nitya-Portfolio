# Nitya Singh — Portfolio

An elegant, responsive personal portfolio built from Nitya Singh's supplied résumé. Designed with a near-black, burgundy, and warm ivory palette.

## Project structure

```
nitya-portfolio/
├── index.html                 # Semantic, accessible page content
├── css/
│   └── styles.css             # Responsive styles and design tokens
├── js/
│   └── main.js                # Mobile navigation and dynamic copyright year
├── assets/
│   ├── Nitya_Singh_Resume.pdf # Downloadable original résumé
│   ├── favicon.svg            # Browser icon
│   └── og-cover.svg           # Social sharing illustration
├── .nojekyll                  # GitHub Pages compatibility
└── README.md
```

## Run locally

No framework, dependencies, build commands, or environment variables are needed.

- Open `index.html` in a browser; or
- From the project root, run `python -m http.server 8000` and visit `http://localhost:8000`.

The site uses Google Fonts when online, with system font fallbacks when offline.

## Publish with GitHub Pages

1. Create a new public GitHub repository (e.g. `nitya-portfolio`).
2. Upload **the contents of this folder** into the repository root (not the ZIP itself).
3. In GitHub, open **Settings → Pages**.
4. Under **Build and deployment**, select **Deploy from a branch**, then choose `main` and `/ (root)` and save.
5. Your site will appear at `https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/` once GitHub finishes publishing.

All internal assets use relative paths, so project/repository URLs work without edits. You can also deploy the same folder on Netlify, Cloudflare Pages, or Vercel as a static site.

## Customize

- **Content:** edit sections, text, and links in `index.html`.
- **Colors:** edit CSS variables at the top of `css/styles.css`.
- **Resume:** replace `assets/Nitya_Singh_Resume.pdf` while retaining the filename, or update both download links.
- **Fonts:** change the Google Fonts request in `index.html` and CSS font variables.
- **Projects:** links are intentionally *not* invented. The GitHub profile is linked instead; add verified per-project URLs when available.
- **Contact:** uses a working `mailto:` link, not a nonfunctional contact form.

## Content notes

Information was adapted from the attached résumé. Publication statuses and credentials are expressed as in the source. The three project visualizations are decorative CSS illustrations, not screenshots or live app demos. No project repository URLs or dates beyond those provided in the résumé have been fabricated.

## Accessibility and performance

Semantic section headings, visible focus styles, a skip link, accessible mobile menu controls, reduced-motion support, responsive grids, no heavy JS, and no external JS dependencies.
