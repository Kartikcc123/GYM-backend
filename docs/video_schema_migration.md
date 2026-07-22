# Video schema migration notes

This release changes the canonical `videos` collection schema. It does not run
any automatic production-data update, unset, rename, or delete operation.

## Canonical fields

- `videoKey`
- `title`
- `description`
- `category`
- `duration`
- `thumbnail`
- `mimeType`
- `fileSize`
- `trainerId`
- `gymId`
- `uploadedBy`
- `createdAt`
- `updatedAt`

MongoDB still adds `_id`. Mongoose manages `createdAt` and `updatedAt` through
schema timestamps.

`category` accepts `Cardio`, `Strength`, `Flexibility`, `HIIT`, or `Other`.
New records must include it. Existing records are not rewritten automatically;
the application treats a missing legacy category as `Other`.

## Legacy-to-canonical mapping

Review a production backup and sample documents before applying any changes:

| Legacy field | Canonical field | Notes |
| --- | --- | --- |
| `objectKey` | `videoKey` | Preserve the exact private S3 object key. |
| `tenantId` | `gymId` | Preserve the existing gym identifier as a string. |
| `durationSeconds` | `duration` | Preserve the numeric duration in seconds. |
| `thumbnailUrl` | `thumbnail` | Only rename when present. |
| `contentType` | `mimeType` | Confirm that the value is a video MIME type. |
| `sizeBytes` | `fileSize` | Preserve the numeric byte count. |
| `trainerId` | `uploadedBy` | Copy only when `uploadedBy` is missing. |

Provider-specific URL and external-platform identifier fields are not part of
the new Mongoose schema. Existing production values remain in MongoDB until an
operator explicitly migrates or archives them.

## Safe production procedure

1. Create and verify a database backup or snapshot.
2. Export representative `videos` and legacy video-bearing `workouts` records.
3. Classify S3-backed records separately from legacy external-link records.
4. Copy/rename only S3-backed metadata into the canonical fields.
5. Populate `uploadedBy` from the audited uploader identity; use `trainerId`
   only when that identity is known to be correct.
6. Verify that every `videoKey` exists in the intended private bucket and is
   scoped to its `gymId` before switching reads.
7. Deploy the new application and validate upload, list, play, replace, and
   admin delete operations for a test gym.
8. Archive legacy external-provider records. Remove obsolete fields only after a separate
   retention decision and explicit production approval.

Do not run a blanket `$unset` against production. In particular, do not delete
legacy `workouts` documents automatically; they may be required for audit or
manual media migration.
