/** The one-line text field, apart from its edge colour. */
const inputBase =
  "h-11 w-full rounded-md border bg-surface-alt px-3 type-ui-body text-ink focus:border-accent focus:outline-none";

/** A one-line text field in the editor's sheets. */
export const inputClasses = `${inputBase} border-border-strong`;

/** The same field, its edge brightened (`ink-faint`): the one input a page
 * leads with (Your stories' link field). `accent` stays for focus only. */
export const leadInputClasses = `${inputBase} border-ink-faint`;
