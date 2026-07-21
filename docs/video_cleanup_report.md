# Video module cleanup report

## Scope

This cleanup removed dead external-link video code after the private S3 video
flow became the active implementation. Exercise notes, image uploads, private
S3 uploads, signed playback, replacement rollback, and gym authorization were
kept.

## Removed

### Flutter

- Removed the unused `url_launcher` dependency and all transitive platform
  launcher packages from `pubspec.lock`.
- Regenerated Windows, Linux, and macOS plugin registrants without the launcher.
- Removed the unused trainer-side `deleteVideo` repository method. Trainer
  deletion is intentionally unavailable because the active API restricts video
  deletion to gym administrators.

### Backend

- Removed the unused legacy `src/services/s3Service.js` compatibility wrapper.
- Removed the unused `createPresignedReplaceUrl` storage contract and adapter
  method. Replacement uses a new UUID key and the standard signed-upload method.
- Removed the obsolete Workout video discriminator and legacy Workout fields:
  `contentType`, `durationSeconds`, and `thumbnailUrl`.
- Removed legacy video-specific branches from Workout queries and deletion.
  Unsupported Workout content types now receive a provider-neutral response.

## Retained

- `Workout`, its exercise steps, assigned members, category, title, and
  description remain active.
- `Video` and `VideoReplacement` remain active parts of private S3 video flows.
- `video_player`, `image_picker`, Dio, AWS SDK v3, and presigning packages remain
  active dependencies.
- Historical field mappings in `video_schema_migration.md` remain as migration
  documentation only. They are not runtime dependencies.

## Production data

No MongoDB update, unset, deletion, or automatic production migration was run.
Removing fields from the Mongoose Workout schema does not erase those keys from
existing MongoDB documents. Follow the reviewed migration procedure before any
manual production cleanup.

## Verification

- Repository-wide runtime search found no external video provider or URL-launcher
  references.
- Backend syntax and module-loading checks passed.
- Flutter dependency resolution completed successfully.
- `video_player` remains installed for private signed playback.
