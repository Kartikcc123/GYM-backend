# Final video module review

## Reviewed scope

- Trainer device selection, signed upload, progress, cancellation, retry, metadata completion, and replacement.
- Member listing, gym-scoped play authorization, private playback, and signed URL refresh.
- Admin deletion, trainer replacement, rollback paths, and orphan cleanup.
- JWT/role middleware, MongoDB schemas and indexes, AWS SDK v3 storage adapter, and private-bucket template.

## Bugs found and fixed

1. Initial successful S3 uploads were not tracked before MongoDB completion. App termination could leave permanent orphan objects. `VideoUpload` intents now track them and the cleanup worker removes expired, unregistered objects.
2. A lost metadata response caused retry to return a duplicate-key conflict. Metadata completion is now idempotent by `videoKey` and trainer/gym ownership.
3. Expired upload sessions could not recover. Flutter now discards stale session state and requests a fresh signed upload on retry.
4. Replacement existed only in the backend. Trainer cards now expose replacement selection and reuse Riverpod progress, cancel, error, and retry state.
5. A committed replacement intent left behind after a transient MongoDB failure could cause cleanup to delete the active video. Cleanup now checks the active `Video.videoKey` before deleting any S3 object.
6. Replacement rollback always deleted the new object even if MongoDB rollback failed. The new object is now retained when rollback cannot be confirmed, avoiding metadata that points to a missing file.
7. Concurrent/stale replacement intents could overwrite a newer replacement. Commit now verifies `oldVideoKey` still matches the active video.
8. Replacement completion was not idempotent after a response was lost. Recently committed intents remain briefly available and return the active video on retry.
9. A rolled-back or missing replacement produced a generic unrecoverable error. The API now returns a safe retry signal and Flutter prepares a fresh upload.
10. Uploaded S3 metadata was not checked during completion. Gym, trainer, upload/replacement intent, MIME type, and exact byte size are now verified with `HeadObject`.
11. Playback responses exposed the internal S3 object key. Play responses now contain only the temporary signed URL contract.
12. Member listing fetched only the first API page. Flutter now retrieves all pages in bounded batches of 100.
13. Player refresh could leak a newly initialized controller when the screen was disposed. The controller is now disposed before returning.
14. A temporary URL-refresh failure hid an otherwise usable current player. Existing playback is retained and signing retries after 15 seconds.
15. Player errors could trigger unbounded automatic refresh loops. Automatic error refresh is limited per URL generation; manual retry remains available.
16. Upload progress could stay at zero when Dio reported an unknown stream total. The known validated file size is now used as the progress denominator.
17. Successful upload/replacement left stale 100% progress UI. Riverpod upload state now resets after the success message.
18. Replacement retry incorrectly cleared the new-upload form. Retry now distinguishes upload and replacement operations.
19. S3 versioning conflicted with permanent delete semantics because `DeleteObject` could retain old versions. The bucket template now suspends versioning for this object lifecycle.
20. Flutter web direct signed requests lacked a bucket CORS contract. The private-bucket template now requires an explicit production origin allowlist.
21. One Riverpod refresh result was ignored. The result is now awaited and the focused analyzer warning is resolved.

## Security verification

- All video endpoints require the existing JWT verification middleware.
- Active gym account validation runs before every video operation.
- Upload/create/update are Trainer-only; delete is GymAdmin-only; list/play allow active gym users, trainers, and admins.
- Every MongoDB lookup includes the authenticated user's canonical gym ID.
- Upload and replacement keys are server-generated UUID paths scoped by gym and trainer.
- S3 objects use private signed GET/PUT requests; normal list and metadata responses omit `videoKey`.
- Uploads are conditional (`If-None-Match: *`), content-length-bound, MIME-limited, and capped at 500MB.
- Signed responses are `no-store`; configured URL lifetime is capped at 15 minutes and defaults to five minutes.
- Bucket infrastructure blocks public ACLs/policies, enforces bucket ownership, encryption, and TLS.

## Verification performed

- Backend syntax checks passed for controllers, routes, models, cleanup services, and storage modules.
- Backend video routes and cleanup modules loaded successfully with an offline AWS configuration.
- Conditional private presigning smoke test passed.
- Flutter dependency resolution completed.
- Focused Flutter analysis passed with no issues for trainer repository/provider/screen, workout repository/list, and private player.
- Diff whitespace checks passed.

## Deployment checks still required

- Deploy `infrastructure/aws/video-private-bucket.yaml` with exact production Flutter web origins.
- Configure the actual AWS region, bucket, and least-privilege IAM credentials/role.
- If an existing bucket previously had versioning enabled, explicitly remove historical object versions according to retention policy; this code does not destroy existing versions automatically.
- Run authenticated staging tests against real MongoDB and S3 for upload, playback beyond one URL lifetime, admin delete, replacement, cancellation, and simulated network loss. No destructive production integration test was run during this review.
