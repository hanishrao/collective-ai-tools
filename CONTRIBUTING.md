# Contributing to Collective AI Tools

First off, thank you for considering contributing! It's people like you that make Collective AI Tools such a great resource. We welcome any type of contribution, not only code.

### Before you contribute: a quick star goes a long way

Forking lets you edit, but starring is what helps the project grow. More stars push the repo higher in GitHub search and trending, so the tools you add get discovered by far more people. It takes one click and helps your contribution travel further.

## How Can I Contribute?

The most common and impactful way to contribute is by adding new AI tools to our list.

### Adding a Tool

**The best way to add a tool is [collectiveai.tools/submit](https://collectiveai.tools/submit).**

It takes a minute, needs no git, and your tool goes straight into our database — categorized, indexed for search, and live on the site. No review queue, no waiting on a maintainer.

Submitted tools also get featured in our [Telegram channel](https://t.me/collectiveaitools).

<details>
<summary>Prefer to open a Pull Request instead?</summary>

That works too — the `README.md` list is open source and we still take PRs for it. Follow the steps below. Just know it's the slower path: your change waits on review, then on a sync to the live database, so it takes a while to show up on the site.

</details>

### Submitting a Change

This section covers the Pull Request flow, for tool listings and code contributions alike. Our `README.md` file is the source of truth for the tool listings in this repository.

1.  **Fork the repository:** Click the 'Fork' button at the top right of this page. This creates a copy of the project in your GitHub account.

2.  **Clone your fork:**
    ```bash
    git clone https://github.com/YOUR_USERNAME/collective-ai-tools.git
    cd collective-ai-tools
    ```

3.  **Create a new branch:**
    ```bash
    git checkout -b feature/add-my-cool-tool
    ```
    (Replace `add-my-cool-tool` with a descriptive name for your change).

4.  **Make your changes in `README.md`:** This is the most important step!

    *   **To Add a New Tool:**
        Find the appropriate category for the tool. Add a new line item using the following format. Please keep the list alphabetized within its category.

        **Template:**
        ```markdown
        - [Tool Name](https://tool-url.com/) - A brief, one-sentence description of what the tool does. `#tag1` `#tag2`
        ```

        **Example:**
        ```markdown
        - [New AI Visualizer](https://newvisualizer.ai/) - Creates stunning visuals from data points using generative AI. `#dataviz` `#free`
        ```
        **Important:**
        *   The URL must be a direct link to the tool, not an article or blog post.
        *   The description should be concise and clear.
        *   Include at least one tag (e.g., `#free`, `#paid`, `#freemium`, `#opensource`, `#design`, `#writing`). These tags are used for filtering on the website.

    *   **To Add a New Category:**
        If the tool you're adding doesn't fit into an existing category, you can create a new one.
        1.  Add the new category to the **Table of Contents** at the top of the file (keep it in alphabetical order).
        2.  Add the new category section at its correct alphabetical position in the body of the `README.md`.

        **Template:**
        ```markdown
        ## New Category Name

        - [Tool Name](https://tool-url.com/) - A brief description. `#tag`

        **[⬆️ Back to Top](#table-of-contents)**
        ```

5.  **Commit your changes:**
    ```bash
    git add README.md
    git commit -m "feat: Add [Tool Name] to [Category]"
    ```
    (e.g., `feat: Add New AI Visualizer to Design Generator`)

6.  **Push to your branch:**
    ```bash
    git push origin feature/add-my-cool-tool
    ```

7.  **Create a Pull Request:** Go to the original repository on GitHub. You should see a button to create a new Pull Request from your forked branch. Fill out the PR template with details about your addition.

## Contributing Code

Beyond tool listings, bug fixes, features, and improvements to the actual app (frontend) are very welcome. Check the [issue tracker](https://github.com/hanishrao/collective-ai-tools/issues) for open work, especially anything labeled `good first issue`.

### Prerequisites

- Node.js >= 20
- pnpm >= 8

### Setup

```bash
git clone https://github.com/YOUR_USERNAME/collective-ai-tools.git
cd collective-ai-tools
pnpm install
pnpm dev
```

The backend is closed-source, but you don't need it to work on the frontend. `pnpm dev` mocks the API by default (via [MSW](https://mswjs.io)) with realistic fixture data, so the app runs fully offline — browsing, search, login, and submitting a tool all work against mocked responses. See `src/mocks/` for the fixtures and handlers.

### Before opening a PR

```bash
pnpm type-check   # TypeScript
pnpm lint:check   # ESLint
pnpm test         # Vitest
```

All three should pass. `pnpm lint` (without `:check`) auto-fixes what it can.

### Commit messages

Loosely conventional: `feat:`, `fix:`, `ref:` (refactor), `docs:`, `chore:`. Doesn't need to be strict — just descriptive of what changed.

### Opening a PR

- Keep it focused: one fix or feature per PR
- Describe what changed and why
- Link the related issue if there is one

Thank you for your contribution!
