/** How it works' pinned stretch, on its own, in svh: the diagram, then
 * the TV gliding to the last call (`TvToLastCall`). */
export const TV_TO_LAST_CALL_SVH = 220;

/** The same in a scene chain: the scrolling its motion takes, in screens
 * (the stretch less the screen it shows on). A plain module, so the page
 * (a server component) can read it. */
export const TV_TO_LAST_CALL_LENGTH = TV_TO_LAST_CALL_SVH / 100 - 1;
