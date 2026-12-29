# MD Arafat | Portfolio
live Link:  https://building-websites-for-fun.vercel.app

Personal portfolio of MD Arafat: web developer, AI tool builder and operations supervisor in the Greater Toronto Area. I have built more than 300 websites in five years, as projects, freelance work and collaborations.

A static site: HTML, CSS and TypeScript compiled to JavaScript. No framework and no build step on the host. Deployed from GitHub to Vercel.

## What is on the site
- Hero with an interactive three.js scene, plus my 3D gaming PC model (`<model-viewer>`)
- Scrolling logo row: ChatGPT, Claude, Gemini, Perplexity, Python, Linux, Lead Marketing, Peregrine
- Animated TypeScript code editor that types and runs a small example
- Selected work (glass cards): small office IT lab, Peregrine Book-offs scheduling tool, blog CMS, PC build
- Experience timeline: Lead Marketing and Peregrine Protection
- Certifications: Anthropic Claude Academy (AI) and technology courses
- Cyber City Escape, a short browser game built on canvas
- Writing: my own notes, a note on SQL injection and website safety, and five AI research notes with sources credited
- About, with scroll reveal, and a Contact pop-up that shows my email (no form)
- A storm at the end of the page: Thor from the old Norse stories calls the lightning (three.js, with optional thunder sound)
- Dark theme only; custom cursor, spotlight and 3D tilt effects that switch off for reduced-motion visitors

## Files
| File | Purpose |
| --- | --- |
| `index.html` | Home page |
| `research/*.html` | Five AI research notes (summaries in my own words, with source credit) |
| `notes/website-security-and-sql-injection.html` | My note on SQL injection, site safety and SEO |
| `404.html` | Not-found page |
| `style.css` | All styles |
| `main.ts`, `hero3d.ts`, `effects.ts`, `game.ts` | TypeScript source |
| `main.js`, `hero3d.js`, `effects.js`, `game.js` | Compiled JavaScript (this is what the browser loads) |
| `storm/` | The storm at the end: sky, rain, lightning, thunder and Thor (`.ts` source and `.js`) |
| `tsconfig.json` | TypeScript settings (strict mode) |
| `vercel.json` | Security headers, clean URLs, noindex while private |
| `robots.txt`, `sitemap.xml`, `site.webmanifest`, `.well-known/security.txt` | Search and site metadata |
| `portrait.webp`, `logo-*.webp`, `mono-*.webp`, `og-image.jpg`, icons | Images |

## Working on it
After editing any `.ts` file, rebuild the JavaScript:

```
tsc -p tsconfig.json
```

Then commit both the `.ts` and `.js` files. Vercel serves the files as they are.

## Notes
- Photos on the research notes are from Pexels and are credited on each page.
- Research notes are my own summaries. The research belongs to the original authors.
- ChatGPT, Claude, Gemini, Perplexity, Python and Linux marks in the logo row are simplified drawings, shown only to name the tools. Logos belong to their owners.
- Contact: mdarafatkoyes@gmail.com
