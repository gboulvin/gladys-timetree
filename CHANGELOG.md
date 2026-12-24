# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

### Fixed

- An error of Gladys while reading the calendar accounts (restart, too many requests) no longer stops the integration: the periodic sync keeps going.
- A TimeTree server that never answers no longer blocks the integration for up to five minutes: every request now gives up after 15 seconds.

## [1.1.0] - 2026-12-09

### Added

- First version of the TimeTree integration, created from the Gladys JavaScript template: a calendar provider that syncs each enabled user's TimeTree calendars and events (read-only, cloud, last month to 12 months ahead) into Gladys.
- Per-user TimeTree e-mail and password (`account_schema`) and a global sync interval setting.
- Descriptions and texts in English, French, German and Spanish; documentation and cover image.

### Fixed

- Minimum Gladys version raised to `>=5.2.0`, required by the store for `type: "calendar"` and `account_schema`.

### Removed

- The template's demo devices, weather driver, scene triggers/actions and widget (not available for calendar integrations).

### Changed

- The SDK was already at its latest release (0.16.1) at the time of writing.

[Unreleased]: https://github.com/gboulvin/gladys-timetree/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-timetree/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-timetree/releases/tag/v1.1.0
