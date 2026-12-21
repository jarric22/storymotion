import { plainText } from "@/lib/story/inline";
import { sceneKind, type Story } from "@/lib/story/types";

/** A clause shorter than this many words runs on to the next stop:
 * "Yes, I did" names the scene better than "Yes". */
const MIN_CLAUSE_WORDS = 3;

/** Small words a name shouldn't end on before its ellipsis. */
const DANGLING = new Set(
  "a an and as at but by for from in into is it its my of on or our so that the their then to was were with your".split(
    " "
  )
);

/** A page as the pickers name it: "Scene 3" and the opening of its
 * first beat, up to the first full stop or comma (or other clause
 * break) that leaves a few words to go on. */
export function pageName(
  story: Story,
  index: number
): { prefix: string; text: string } {
  const scene = story.scenes[index];
  if (sceneKind(scene) === "section") {
    return { prefix: "Section", text: scene.settings.section?.title ?? "" };
  }
  const number = story.scenes
    .slice(0, index + 1)
    .filter((s) => sceneKind(s) === "scene").length;
  const words = plainText(scene.beats[0]?.text ?? "")
    .replace(/\s+/g, " ")
    .trim();
  return {
    prefix: `Scene ${number}`,
    text: words ? firstClause(words) : "photo only",
  };
}

/** Up to the first clause break with enough words before it. */
function firstClause(text: string): string {
  const stops = /[.,;:!?…—–](?=\s|$)|\s[—–]\s/g;
  for (const m of text.matchAll(stops)) {
    const clause = text.slice(0, m.index).trim();
    if (clause.split(" ").length >= MIN_CLAUSE_WORDS) return unquoted(clause);
  }
  return text;
}

/** A quote the cut left open loses its opening mark: “I can’t
 * believe we won, not “I can’t believe we won. */
function unquoted(clause: string): string {
  const open = (clause.match(/[“"]/g) ?? []).length;
  const closed = (clause.match(/”/g) ?? []).length;
  const straight = clause.startsWith('"') ? open % 2 === 1 : false;
  return (clause.startsWith("“") && open > closed) || straight
    ? clause.slice(1)
    : clause;
}

/** The longest run of whole words from the start of `text` that
 * `fits` (with an ellipsis), never ending on "the" or "and". */
export function fitWords(text: string, fits: (s: string) => boolean): string {
  if (fits(text)) return text;
  const words = text.split(" ");
  for (let n = words.length - 1; n > 0; n--) {
    let end = n;
    while (end > 1 && DANGLING.has(words[end - 1].toLowerCase())) end--;
    const cut = `${words
      .slice(0, end)
      .join(" ")
      .replace(/[\s,;:]+$/, "")}…`;
    if (fits(cut)) return cut;
  }
  return `${words[0]}…`;
}

/** "Scene 3: I remember the summer" with at most `max` characters,
 * for the phone's own picker, which can't be measured. */
export function pageLabel(story: Story, index: number, max = 36): string {
  const { prefix, text } = pageName(story, index);
  const room = max - prefix.length - 2;
  return `${prefix}: ${fitWords(text, (s) => s.length <= room)}`;
}
