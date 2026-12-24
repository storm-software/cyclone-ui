---
title: Contributing
description: How to report an issue and open a pull request for Cyclone UI.
documentType: reference
tags: [contributing]
---

# Contributing

The repository guide is [`.github/CONTRIBUTING.md`](https://github.com/storm-software/cyclone-ui/blob/main/.github/CONTRIBUTING.md).

## Report or claim work

1. Read the [issues](https://github.com/storm-software/cyclone-ui/issues).
2. Open an issue, or comment on an existing issue, before a large change.
3. After you have a go-ahead, open a pull request and link the issue.

A small change can go straight to a pull request.

## Code

- Fix the warnings from Biome, ESLint, Markdownlint, Prettier, and `.editorconfig` in the code you submit.
- Add unit tests for the code you write.

Support contacts from the CLI package manifest:

- Issues and support: <https://stormsoftware.com/support>
- Email: support@stormsoftware.com

## Design guidelines

The pages in [`docs/guidelines`](./guidelines) describe how to use the design system. Each folder is a group, and each `.mdx` file is one guideline.

1. Start with a title and a one-paragraph summary. Put the rules under `## Content`, and add a `## Prefer` and `## Avoid` pair.
2. Under `### Content`, render a real component in a `DesignGuideline.Preview`, with the `success` theme for `Prefer` and the `danger` theme for `Avoid`.
3. If the example is too large for the page, add a story to `apps/storybook/src/GuidelineImages.stories.tsx`. Start Storybook, run `pnpm guideline-images`, and import the image from `assets/guidelines`.
4. Run `pnpm nx run monorepo:build-tokens` to update the generated pages. Do not edit those pages.

## Related pages

- [License](./license.md)
