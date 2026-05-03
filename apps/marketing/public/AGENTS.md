# Marketing Public Assets Instructions

## Purpose

`apps/marketing/public` holds static public assets served directly by the marketing app.

## What Belongs Here

- Favicons, social preview images, robots/sitemap files, and other static assets that should not go through the source bundle pipeline.
- AI crawler guidance files such as `llms.txt`.

## What Does Not Belong Here

- TypeScript or React source files.
- Product docs or prototype artifacts.

## When To Read

- Read this file before adding new top-level public assets or changing how static assets are served.

## When To Update

- Update this file when the directory starts serving new classes of assets or follows new naming/location conventions.
- Small asset swaps do not require updating this file unless the directory-level rules change.
