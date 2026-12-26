# Blog comments (giscus)

Blog post pages embed [giscus](https://giscus.app), which stores comments as
GitHub Discussions in this repo. Readers sign in with GitHub. The widget
follows the site light/dark theme, loads lazily, and maps each post to a
discussion by pathname.

The component (`src/components/GiscusComments.tsx`) renders nothing until
`VITE_GISCUS_CATEGORY_ID` is set, so the blog never shows a broken widget.

## One-time setup (repo owner)

1. **Discussions are already enabled** on `hanishrao/collective-ai-tools`
   (verified 2026-12-26). If that changes: repo Settings → General →
   Features → Discussions.
2. **Install the giscus GitHub App** on this repo:
   https://github.com/apps/giscus → Install → select
   `hanishrao/collective-ai-tools`.
3. **Create a `Blog` discussion category**: repo → Discussions → edit
   categories (pencil icon) → New category → name `Blog`, format
   "Open-ended discussion". (Announcements also works; Blog keeps comments
   separate from announcements.)
4. **Get the IDs** from https://giscus.app — enter the repo, choose
   "Discussion title contains page pathname" mapping and the `Blog`
   category. The generated snippet contains `data-repo-id` and
   `data-category-id`. The repo ID is already hardcoded
   (`R_kgDOKcVlZA`); only the category ID is needed.
5. **Set Vercel env** (Project → Settings → Environment Variables,
   Production):
   - `VITE_GISCUS_CATEGORY_ID` = the `DIC_...` value from step 4
   - Optional overrides: `VITE_GISCUS_REPO_ID`, `VITE_GISCUS_CATEGORY`
     (only if not using the `Blog` category name).
6. **Redeploy** (Vercel → Deployments → Redeploy, or push any commit).
   Comments then appear under every blog post; the first comment on a post
   creates its discussion automatically.

Moderation happens in the repo's Discussions tab.
