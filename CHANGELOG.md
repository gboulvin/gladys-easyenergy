# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.2] - 2026-12-26

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

### Fixed

- Memory growth: date formatters are now built once and reused instead of at every call.

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-13

### Added

- First version of the easyEnergy integration, created from the Gladys JavaScript template.
- Electricity device (current, next hour, daily average/min/max and feed-in prices in EUR/kWh) and gas device (EUR/m³), read from the public easyEnergy tariffs, with or without VAT.
- Scene triggers: electricity price level changed, tomorrow's prices published.
- Scene actions: refresh the prices, find the cheapest electricity hour.
- Dashboard widget with the hourly price curve, current prices and cheapest hour.
- "Test the connection" button, and manifest texts and documentation in English, French, German and Spanish.
- Integration limited to the Netherlands (`countries: ["NL"]`), cloud transport only.

### Changed

- The template demo devices (weather station, plug, light, camera...) and their manifest entries, tests and documentation were removed.
- `@gladysassistant/integration-sdk` is at its latest version (0.16.1).

[Unreleased]: https://github.com/gboulvin/gladys-easyenergy/compare/v1.1.2...HEAD
[1.1.2]: https://github.com/gboulvin/gladys-easyenergy/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/gboulvin/gladys-easyenergy/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-easyenergy/releases/tag/v1.1.0
