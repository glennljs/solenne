# Mobile App Instructions

## Purpose

`apps/mobile` is reserved for the Solenne Expo/mobile client.

## Current Status

- This directory is a scaffold and does not yet contain the Expo implementation.
- It should remain focused on mobile-native concerns once built.

## Boundaries

- Public acquisition flows stay in `apps/marketing`.
- Shared backend logic stays in `convex/`.
- Web-specific browser app concerns belong in `apps/web`.

## Local Caution

- Favor patterns that work well for Expo and mobile navigation.
- Do not assume web-only APIs or layouts belong here.

## When To Read

- Read this file before bootstrapping the Expo app or moving mobile-specific functionality into this directory.

## When To Update

- Update this file when the mobile scaffold becomes a real implementation.
- Update this file when mobile-specific conventions, entrypoints, or boundaries change.
- Small implementation-only edits do not require updating this file unless they change directory-level guidance.
