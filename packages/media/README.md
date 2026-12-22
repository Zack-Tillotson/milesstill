# @milesstill/media

Photos on notes, comments and injury updates: the rules for them, the picker and the gallery, and the port that uploads and reads them.

## Owns

What a photo attachment is and how big it may be, how a picked photo is resized and re-encoded in the browser, the media port, and the components that add and show photos.

## Requirements

Photos on check-in notes, injuries and comments (FR-022). Decisions D-116 and D-117 in `docs/brand/decisions.md`.

## Routes

None. The components are used inside views in `training`, `messaging` and `wellbeing`.

## Records and contracts

- `src/model/attachment.ts`: the `Attachment` record, the limits (4 per item, 5 MB after resizing, 25 MB picked, 2048 px longest side), path rules, and the stored shape (a map by id). Tested in `src/model/attachment.test.ts`.
- `src/contracts.ts`: the `getAttachmentUrls` callable. A photo is private: the database keeps its path, never a link, and a reader asks a function for a link that lasts 15 minutes.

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

See `docs/development/feature-guide.md` and `docs/high-level-design.md` (section 9, photos).
