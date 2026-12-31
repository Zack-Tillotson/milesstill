# @milesstill/media

Photos on notes, comments and injury updates: the rules for them, the picker and the gallery, and the port that uploads and reads them.

## Owns

What a photo attachment is and how big it may be, how a picked photo is resized and re-encoded in the browser, the media port, and the components that add and show photos.

## Requirements

Photos on diary notes and injuries (FR-022). Decisions D-116 and D-117 in `docs/brand/decisions.md`.

## Routes

None. The components are used in the diary notes in `training` (`RunNotes`) and in the injury views in `wellbeing`.

## Records and contracts

- `src/model/attachment.ts`: the `Attachment` record, the limits (4 per item, 5 MB after resizing, 25 MB picked, 2048 px longest side), path rules, and the stored shape (a map by id). Tested in `src/model/attachment.test.ts`.
- `src/contracts.ts`: the owner's `getAttachmentUrls` callable, which takes up to eight paths a call. A photo is private: the database keeps its path, never a link. The owner asks the function for a link that lasts 15 minutes. The photos are written by the owner to Cloud Storage under `photos/{uid}/{photoId}`, and the storage rules let no client read them directly.

## Status

Built: the model, the browser image preparation (`src/browser/prepareImage.ts`), the media port with an in-memory implementation, `AttachmentPicker` and `AttachmentGallery`. The Storage adapter is in `packages/firebase/src/media/`, and the callable in `apps/functions/src/callables/media.ts`.

## Structure

```text
src/
  index.ts                 The public API.
  model/                   Pure rules. Also exported as @milesstill/media/model for server code.
  contracts.ts             The callable contract. Also exported as @milesstill/media/contracts.
  ports.ts                 MediaPort.
  MediaProvider.tsx        Provides the port to the components.
  browser/                 Resizing and re-encoding a picked photo.
  hooks/                   useAttachmentUrls: links, cached until they near expiry.
  memory/                  The in-memory port, sample drawings, and the story wrapper.
  components/              AttachmentPicker and AttachmentGallery, each with a story.
```

## May depend on

`shared` and `core`. It must not import `firebase`, `next`, or `@milesstill/firebase`. `pnpm check:boundaries` enforces this.

## Commands

```bash
pnpm test         # unit tests in src/
pnpm typecheck
```

See `docs/development/feature-guide.md` and `docs/high-level-design.md` (section 9, photos).
