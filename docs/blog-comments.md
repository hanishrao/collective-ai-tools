# Blog comments (giscus)

Blog post pages embed [giscus](https://giscus.app), which stores comments as
GitHub Discussions in this repo. Readers sign in with GitHub. The widget
follows the site light/dark theme, loads lazily, and maps each post to a
discussion by pathname.

Public config is hardcoded in `src/components/GiscusComments.tsx` (repo
`hanishrao/collective-ai-tools`, Blog category `DIC_kwDOKcVlZM4DOaIm`);
Vercel env `VITE_GISCUS_CATEGORY_ID` / `VITE_GISCUS_REPO_ID` /
`VITE_GISCUS_CATEGORY` can override it.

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
5. **Done 2026-12-26**: category ID `DIC_kwDOKcVlZM4DOaIm` is hardcoded
   as the default (env override still works). Comments appear under every
   blog post; the first comment on a post creates its discussion
   automatically.

Moderation happens in the repo's Discussions tab.
