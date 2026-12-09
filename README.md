# Brewer Harding & Rowe — website

The redesigned website for Brewer Harding & Rowe Solicitors LLP: a fast, accessible static site, built with a small zero-dependency Node script and deployed to [Render](https://render.com) as a static site.

## Quick start

```bash
npm run images   # download images & PDFs from the current site into public/ (one-off)
npm run dev      # build to dist/ and preview at http://localhost:8080
```

Node 18+ is required. There are no npm packages to install.

## Where the content lives

| What | File |
|---|---|
| Firm details, offices, phone numbers, accreditations, SRA/LLP/VAT numbers, form endpoint | `src/data/site.json` |
| The 8 service areas (copy, lists, highlights, team, testimonials) | `src/data/services.json` |
| People (role, office, direct line, bio, client quotes) | `src/data/team.json` |
| Testimonials page | `src/data/testimonials.json` |
| News / insights articles (one Markdown file each) | `src/content/news/*.md` |
| About, careers, accreditation, policies, privacy, terms, cost guides | `src/content/pages/*.md` |
| Styles / behaviour | `src/assets/css/main.css`, `src/assets/js/main.js` |
| Templates | `scripts/build.mjs` |

**Add a news article:** copy any file in `src/content/news/`, edit the front matter (`title`, `author` = a team `id` such as `TimWatson`, `date`, `service`, `summary`) and write the body in Markdown.

**Add a person:** add an entry to `src/data/team.json` and their photos as `public/images/Experts/<id>_Thumb.jpg` and `<id>_Profile.jpg`, then add their `id` to the relevant service’s `team` list.

## Images

Images and PDF guides are downloaded from the current brewerhardingrowe.com by `scripts/fetch-images.mjs` (it skips files that already exist). The Render build runs this automatically, but **before the old site is switched off, run `npm run images` locally and commit `public/`** so the new site no longer depends on it.

Service photos are shown with a navy/seafoam duotone treatment in CSS, so mixed stock imagery looks consistent with the brand. Team photos are shown in natural colour. If an image is missing, people show their initials and other images fall back to brand colour.

## Deploying on Render

`render.yaml` is a Render Blueprint: in Render choose **New → Blueprint**, connect this repo, and it will create the static site with:

- build command `node scripts/fetch-images.mjs && node scripts/build.mjs`, publishing `dist/`
- security and caching headers
- **301 redirects from every old `.aspx` URL** (services, people, policies, cost guides) to the new pages, so existing links and search rankings carry over

If you add people or services, regenerate the redirects with `npm run render-yaml`. Set the custom domain (`www.brewerhardingrowe.com`) in the Render dashboard when ready to go live.

## Callback form

The callback form posts JSON to `formEndpoint` in `src/data/site.json` (for example a Formspree, Basin or Getform endpoint that emails the firm). While that is empty, the form opens a pre-filled email to `email@bhrlaw.co.uk` instead.

## Before go-live checklist

- [ ] Set `formEndpoint` in `src/data/site.json` so enquiries arrive without relying on the visitor’s email app
- [ ] Add office opening hours (`hours` in `site.json`) — currently shown as a placeholder
- [ ] Replace the SRA link in the footer with the official **SRA digital badge** embed code (required by the SRA Transparency Rules)
- [ ] Add the **Community & Social Responsibility** policy (from the old site) if it should stay public
- [ ] Confirm whether staff should show individual email addresses (currently the general `email@bhrlaw.co.uk`)
- [ ] Run `npm run images` and commit `public/`
- [ ] Point the domain at Render and check a few old URLs redirect correctly
