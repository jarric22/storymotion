/** Where a story's reel is made: its owner's Share as video page. */
export function reelHref(storyId: string): string {
  return `/edit/${storyId}/video`;
}
