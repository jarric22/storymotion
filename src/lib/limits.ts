/**
 * Beta limits, sized for the free Supabase (1 GB of storage) and Vercel
 * Hobby (image transformations a month) plans. Photos are what cost:
 * storage and resizing both grow with them; words and scenes are nearly
 * free. Raise these here when the plans change. Checked on the server
 * (`addPhoto`, `createDraftStory`) and shown in the browser before a writer
 * runs into them.
 */

/** Photos in one story: its scenes', the title page's and the ones in no
 * scene yet. A sharper original swapped in on the editor still comes in at
 * the limit (the old copy stays among the photos, to be removed), up to
 * twice it. */
export const MAX_PHOTOS_PER_STORY = 50;

/** Photos taken from one drop, folder or pick. */
export const MAX_PHOTOS_PER_DROP = 50;

/** Photos read from a drop that's matched against the story's own
 * (sharper originals on the editor, Photo Check): a whole camera folder,
 * read on the device. What comes in is still held to
 * `MAX_PHOTOS_PER_STORY`. */
export const MAX_PHOTOS_PER_MATCH = 300;

/** Stories one writer can have, drafts and Live alike, during the beta. */
export const MAX_STORIES_PER_WRITER = 20;

/** Unclaimed stories one growth team member can have in Growth stories,
 * apart from their own. */
export const MAX_PITCHES_PER_MEMBER = 100;

/** What they're told at that limit. */
export const PITCHES_FULL_NOTE = `You have ${MAX_PITCHES_PER_MEMBER} growth stories nobody has claimed, the most you can. Delete one to start another.`;

/** What a writer is told when they have as many stories as they can. */
export const STORIES_FULL_NOTE = `You have ${MAX_STORIES_PER_WRITER} stories, the most during the beta. Delete one to start another.`;
