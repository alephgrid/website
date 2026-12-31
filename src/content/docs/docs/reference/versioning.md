---
title: Versioning policy
description: How Alephgrid versions releases, storage formats and documentation.
---

Alephgrid follows [Semantic Versioning](https://semver.org).

## Before 1.0

- A **minor** version (0.x → 0.y) may change the workbook storage format. Such versions
  migrate workbooks on open and keep the old file, so you can roll back. 0.7.0 has the format of
  0.6.0, so it makes no copy. Do not go on using a workbook in 0.6.0 after 0.7.0 has opened it. Make a backup before you
  upgrade, as [Operations](../../operations/#upgrades-and-rollback) says.
- A **patch** version never changes the storage format.
- Only the latest release receives fixes.

## Release channels

Each release publishes its notes on the [releases page](../../../releases/) and in the
repository [CHANGELOG](https://github.com/alephgrid/alephgrid/blob/main/CHANGELOG.md). A
distribution channel (binaries, npm, PyPI, Homebrew, WinGet, container image, Helm) is listed as ready
only when its artifacts exist with checksums and have passed a clean-machine install.

## Documentation

Behavioral documentation on this site describes the latest release. Where a feature is
pre-release or partial, the page says so explicitly rather than describing the roadmap as the
present.
