import type { StoryDraft } from "./draft";
import type { Beat, Scene, SceneSettings, StorySettings } from "./types";

/**
 * Editing operations on a storyboard. Pure: each takes a draft and returns a
 * new one, so the editor's state, autosave and undo-free history stay simple.
 */

type Scenes = StoryDraft["scenes"];

const newId = () => crypto.randomUUID();

/** Where a beat sits: its scene's index and its index in that scene. */
export function findBeat(scenes: Scenes, beatId: string) {
  for (const [sceneIndex, scene] of scenes.entries()) {
    const beatIndex = scene.beats.findIndex((b) => b.id === beatId);
    if (beatIndex >= 0) return { sceneIndex, beatIndex };
  }
  return null;
}

function mapScene(
  draft: StoryDraft,
  sceneId: string,
  fn: (scene: Scene) => Scene
): StoryDraft {
  return {
    ...draft,
    scenes: draft.scenes.map((s) => (s.id === sceneId ? fn(s) : s)),
  };
}

export function setBeatText(
  draft: StoryDraft,
  beatId: string,
  text: string
): StoryDraft {
  return {
    ...draft,
    scenes: draft.scenes.map((scene) =>
      scene.beats.some((b) => b.id === beatId)
        ? {
            ...scene,
            beats: scene.beats.map((b) =>
              b.id === beatId ? { ...b, text } : b
            ),
          }
        : scene
    ),
  };
}

/**
 * Split a beat at a character offset. The text after it becomes a new beat
 * right below (a heading stays with the first half).
 */
export function splitBeat(
  draft: StoryDraft,
  beatId: string,
  at: number
): { draft: StoryDraft; newBeatId: string } | null {
  const where = findBeat(draft.scenes, beatId);
  if (!where) return null;
  const scene = draft.scenes[where.sceneIndex];
  const beat = scene.beats[where.beatIndex];
  const first = beat.text.slice(0, at).trimEnd();
  const rest = beat.text.slice(at).trimStart();
  const created: Beat = { id: newId(), text: rest, settings: {} };
  const beats = [...scene.beats];
  beats.splice(where.beatIndex, 1, { ...beat, text: first }, created);
  return {
    draft: mapScene(draft, scene.id, (s) => ({ ...s, beats })),
    newBeatId: created.id,
  };
}

/**
 * Merge a beat into the one before it, across a scene break if needed. An
 * empty beat is simply removed. Returns the beat to focus and where the
 * cursor goes (the join point).
 */
export function mergeBeat(
  draft: StoryDraft,
  beatId: string
): { draft: StoryDraft; focusBeatId: string; cursor: number } | null {
  const where = findBeat(draft.scenes, beatId);
  if (!where) return null;
  const beat = draft.scenes[where.sceneIndex].beats[where.beatIndex];

  // The previous beat in reading order (skipping breathers).
  let prev: { sceneIndex: number; beatIndex: number } | null = null;
  if (where.beatIndex > 0) {
    prev = { sceneIndex: where.sceneIndex, beatIndex: where.beatIndex - 1 };
  } else {
    for (let i = where.sceneIndex - 1; i >= 0 && !prev; i--) {
      const count = draft.scenes[i].beats.length;
      if (count) prev = { sceneIndex: i, beatIndex: count - 1 };
    }
  }
  if (!prev) return null;

  const target = draft.scenes[prev.sceneIndex].beats[prev.beatIndex];
  const joined =
    beat.text && target.text
      ? `${target.text} ${beat.text}`
      : target.text || beat.text;
  const cursor = target.text.length + (beat.text && target.text ? 1 : 0);

  const scenes = draft.scenes.map((scene, i) => {
    let beats = scene.beats;
    if (i === where.sceneIndex) beats = beats.filter((b) => b.id !== beatId);
    if (i === prev.sceneIndex) {
      beats = beats.map((b) =>
        b.id === target.id ? { ...b, text: joined } : b
      );
    }
    return beats === scene.beats ? scene : { ...scene, beats };
  });
  return { draft: { ...draft, scenes }, focusBeatId: target.id, cursor };
}

/** Make a beat a section heading, or a normal beat again. */
export function toggleHeading(draft: StoryDraft, beatId: string): StoryDraft {
  return {
    ...draft,
    scenes: draft.scenes.map((scene) =>
      scene.beats.some((b) => b.id === beatId)
        ? {
            ...scene,
            beats: scene.beats.map((b) => {
              if (b.id !== beatId) return b;
              const settings = { ...b.settings };
              if (settings.style === "heading") delete settings.style;
              else settings.style = "heading";
              return { ...b, settings };
            }),
          }
        : scene
    ),
  };
}

/** Swap a scene's photo; its beats stay. */
export function replacePhoto(
  draft: StoryDraft,
  sceneId: string,
  mediaId: string
): StoryDraft {
  return mapScene(draft, sceneId, (s) => ({ ...s, mediaId }));
}

/**
 * Start a new scene with this photo at a beat: that beat and the ones after
 * it move to the new scene, right after the current one.
 */
export function newSceneAt(
  draft: StoryDraft,
  beatId: string,
  mediaId: string
): StoryDraft {
  const where = findBeat(draft.scenes, beatId);
  if (!where || where.beatIndex === 0) return draft;
  const scene = draft.scenes[where.sceneIndex];
  const created: Scene = {
    id: newId(),
    mediaId,
    settings: {},
    beats: scene.beats.slice(where.beatIndex),
  };
  const scenes = [...draft.scenes];
  scenes.splice(
    where.sceneIndex,
    1,
    { ...scene, beats: scene.beats.slice(0, where.beatIndex) },
    created
  );
  return { ...draft, scenes };
}

/**
 * Insert a new scene with no beats after a scene. The writer can write its
 * beats, or leave it empty so the photo holds on its own (a breather).
 */
export function emptySceneAfter(
  draft: StoryDraft,
  sceneId: string,
  mediaId: string
): StoryDraft {
  const index = draft.scenes.findIndex((s) => s.id === sceneId);
  if (index < 0) return draft;
  const scenes = [...draft.scenes];
  scenes.splice(index + 1, 0, {
    id: newId(),
    mediaId,
    settings: {},
    beats: [],
  });
  return { ...draft, scenes };
}

/**
 * Remove a scene, keeping its words: its beats join the end of the scene
 * above (or the start of the scene below, for the first scene).
 */
export function removeScene(draft: StoryDraft, sceneId: string): StoryDraft {
  const index = draft.scenes.findIndex((s) => s.id === sceneId);
  if (index < 0 || draft.scenes.length < 2) return draft;
  const removed = draft.scenes[index];
  const scenes = draft.scenes.filter((s) => s.id !== sceneId);
  if (index > 0) {
    const above = scenes[index - 1];
    scenes[index - 1] = { ...above, beats: [...above.beats, ...removed.beats] };
  } else {
    const below = scenes[0];
    scenes[0] = { ...below, beats: [...removed.beats, ...below.beats] };
  }
  return { ...draft, scenes };
}

export function setSceneSettings(
  draft: StoryDraft,
  sceneId: string,
  settings: SceneSettings
): StoryDraft {
  return mapScene(draft, sceneId, (s) => ({ ...s, settings }));
}

export function setStorySettings(
  draft: StoryDraft,
  patch: Partial<StorySettings>
): StoryDraft {
  return { ...draft, settings: { ...draft.settings, ...patch } };
}

export function setFocal(
  draft: StoryDraft,
  mediaId: string,
  x: number,
  y: number
): StoryDraft {
  const clamp = (n: number) =>
    Math.round(Math.min(1, Math.max(0, n)) * 1000) / 1000;
  const others = draft.focal.filter((f) => f.mediaId !== mediaId);
  return {
    ...draft,
    focal: [...others, { mediaId, x: clamp(x), y: clamp(y) }],
  };
}

/** Start writing in an empty scene: one blank beat, to focus. */
export function firstBeat(
  draft: StoryDraft,
  sceneId: string
): { draft: StoryDraft; beatId: string } | null {
  const index = draft.scenes.findIndex((s) => s.id === sceneId);
  if (index < 0 || draft.scenes[index].beats.length) return null;
  const beat: Beat = { id: newId(), text: "", settings: {} };
  const scenes = [...draft.scenes];
  scenes[index] = { ...scenes[index], beats: [beat] };
  return { draft: { ...draft, scenes }, beatId: beat.id };
}

/** True when a scene break at the cursor would leave its scene empty. */
export function atSceneStart(
  draft: StoryDraft,
  beatId: string,
  at: number
): boolean {
  const where = findBeat(draft.scenes, beatId);
  if (!where || where.beatIndex > 0) return false;
  const beat = draft.scenes[where.sceneIndex].beats[0];
  return beat.text.slice(0, at).trim() === "";
}

/**
 * A scene break at the cursor, like a page break: everything after it
 * moves into a new scene with this photo (splitting the beat if the cursor
 * is mid-way). At the end of a scene's text, the new scene starts empty.
 * Null at the very start of a scene, where there's nothing to break off.
 */
export function sceneBreakAt(
  draft: StoryDraft,
  beatId: string,
  at: number,
  mediaId: string
): { draft: StoryDraft; sceneId: string; focusBeatId: string | null } | null {
  if (atSceneStart(draft, beatId, at)) return null;
  const where = findBeat(draft.scenes, beatId);
  if (!where) return null;
  const scene = draft.scenes[where.sceneIndex];
  const beat = scene.beats[where.beatIndex];
  const before = beat.text.slice(0, at).trim();
  const after = beat.text.slice(at).trim();

  let startId: string | null;
  let next = draft;
  if (!before) {
    startId = beat.id;
  } else if (after) {
    const split = splitBeat(draft, beat.id, at);
    if (!split) return null;
    next = split.draft;
    startId = split.newBeatId;
  } else {
    startId = scene.beats[where.beatIndex + 1]?.id ?? null;
  }

  next = startId
    ? newSceneAt(next, startId, mediaId)
    : emptySceneAfter(next, scene.id, mediaId);
  return {
    draft: next,
    sceneId: next.scenes[where.sceneIndex + 1].id,
    focusBeatId: startId,
  };
}

/** The text a scene break at the cursor would move, or null for none. */
export function breakPreview(
  draft: StoryDraft,
  beatId: string,
  at: number
): string | null {
  const where = findBeat(draft.scenes, beatId);
  if (!where) return null;
  const beats = draft.scenes[where.sceneIndex].beats;
  const beat = beats[where.beatIndex];
  const before = beat.text.slice(0, at).trim();
  const after = beat.text.slice(at).trim();
  const text = !before
    ? beat.text.trim()
    : after || beats[where.beatIndex + 1]?.text.trim();
  return text || null;
}
