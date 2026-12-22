// Public API of @milesstill/media. See README.md for what this package owns.
export { MediaProvider, useMediaPort } from "./MediaProvider";
export type { MediaPort, PreparedImage } from "./ports";
export { AttachmentPicker } from "./components/AttachmentPicker/AttachmentPicker";
export { AttachmentGallery } from "./components/AttachmentGallery/AttachmentGallery";
export { useAttachmentUrls, clearAttachmentUrlCache, type AttachmentUrls } from "./hooks/useAttachmentUrls";
export { prepareImage, type ImageEnv, type PrepareResult } from "./browser/prepareImage";
export { createMemoryMediaPorts, type MemoryMediaOptions } from "./memory/createMemoryMediaPorts";
export { sampleAttachment, sampleAttachments, sampleImageUrl } from "./memory/samples";
export { MediaStory } from "./memory/StoryProviders";
export { MAX_URLS_PER_CALL, SIGNED_URL_LIFETIME_MS, mediaCallableNames, type AttachmentUrl, type MediaCallables } from "./contracts";
export {
  ATTACHMENT_LIMITS,
  ATTACHMENT_TYPES,
  PHOTO_ROOT,
  attachmentLabel,
  attachmentPath,
  attachmentsFromRecord,
  attachmentsToRecord,
  checkFile,
  fitWithin,
  isAttachment,
  isAttachmentType,
  parseAttachmentPath,
  slotsLeft,
  type Attachment,
  type AttachmentType,
  type FileCheck,
  type StoredAttachments,
} from "./model/attachment";
