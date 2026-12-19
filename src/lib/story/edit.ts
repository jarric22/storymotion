import { plainText, splitMarked } from "./inline";
import type { StoryDraft } from "./draft";
import {
  type Beat,
  type Scene,
  sceneKind,
  type SceneSettings,
  type StorySettings,
} from "./types";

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
 * right below (a heading stays with the first half); bold or italic it
 * falls in is closed and opened again (`splitMarked`).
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
  // Bold or italic cut through stays on both sides.
  const [first, rest] = splitMarked(beat.text, at);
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
 * Split a scene at a beat, to make room between its beats (a section or
 * song goes in the gap): that beat and the ones after it move to a new
 * scene right after, on the same photo with the same settings. The first
 * half keeps the scene's id.
 */
export function splitSceneAt(draft: StoryDraft, beatId: string): StoryDraft {
  const where = findBeat(draft.scenes, beatId);
  if (!where || where.beatIndex === 0) return draft;
  const scene = draft.scenes[where.sceneIndex];
  const scenes = [...draft.scenes];
  scenes.splice(
    where.sceneIndex,
    1,
    { ...scene, beats: scene.beats.slice(0, where.beatIndex) },
    {
      ...scene,
      id: newId(),
      beats: scene.beats.slice(where.beatIndex),
    }
  );
  return { ...draft, scenes };
}

/**
 * Remove a page, and when it went between two beats (`halves`: the scene
 * it split), join those halves again if they're still side by side.
 */
export function removePage(
  draft: StoryDraft,
  sceneId: string,
  halves?: [string, string]
): StoryDraft {
  const removed = removeScene(draft, sceneId);
  if (!halves) return removed;
  const at = removed.scenes.findIndex((s) => s.id === halves[0]);
  const second = removed.scenes[at + 1];
  if (at < 0 || second?.id !== halves[1]) return removed;
  const scenes = [...removed.scenes];
  scenes.splice(at, 2, {
    ...scenes[at],
    beats: [...scenes[at].beats, ...second.beats],
  });
  return { ...removed, scenes };
}

/**
 * Remove a scene, keeping its words: its beats join the end of the scene
 * above (or the start of the scene below, for the first scene).
 */
export function removeScene(draft: StoryDraft, sceneId: string): StoryDraft {
  const index = draft.scenes.findIndex((s) => s.id === sceneId);
  if (index < 0) return draft;
  const removed = draft.scenes[index];
  const scenes = draft.scenes.filter((s) => s.id !== sceneId);
  if (!removed.beats.length) return { ...draft, scenes };
  // Its words go to the nearest scene (never a section or song page).
  const target = beatsGoTo(draft.scenes, index);
  if (!target) return draft;
  const at = scenes.findIndex((s) => s.id === target.id);
  scenes[at] = target.above
    ? { ...scenes[at], beats: [...scenes[at].beats, ...removed.beats] }
    : { ...scenes[at], beats: [...removed.beats, ...scenes[at].beats] };
  return { ...draft, scenes };
}

/**
 * Where a removed scene's beats go: the nearest scene above it, else below.
 * Null when it's the only scene (it can't be removed then).
 */
export function beatsGoTo(
  scenes: Scene[],
  index: number
): { id: string; above: boolean } | null {
  for (let i = index - 1; i >= 0; i--) {
    if (sceneKind(scenes[i]) === "scene")
      return { id: scenes[i].id, above: true };
  }
  for (let i = index + 1; i < scenes.length; i++) {
    if (sceneKind(scenes[i]) === "scene")
      return { id: scenes[i].id, above: false };
  }
  return null;
}

/**
 * Insert a page (a scene, section or song) after an item, or first (right
 * after the title page) when `afterSceneId` is null.
 */
export function insertPageAfter(
  draft: StoryDraft,
  afterSceneId: string | null,
  page: Omit<Scene, "id">
): { draft: StoryDraft; sceneId: string } | null {
  const at =
    afterSceneId === null
      ? 0
      : draft.scenes.findIndex((s) => s.id === afterSceneId) + 1;
  // The item it was to follow is gone (e.g. removed in another window).
  if (afterSceneId !== null && at === 0) return null;
  const created: Scene = { ...page, id: newId() };
  const scenes = [...draft.scenes];
  scenes.splice(at, 0, created);
  return { draft: { ...draft, scenes }, sceneId: created.id };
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

/** A beat's words, trimmed, without bold and italic markers (for a
 * quote); null when it's blank or missing. */
export function beatText(draft: StoryDraft, beatId: string): string | null {
  const where = findBeat(draft.scenes, beatId);
  if (!where) return null;
  const text = draft.scenes[where.sceneIndex].beats[where.beatIndex].text;
  return plainText(text).trim() || null;
}
