/** Set for the rest of the tab's session once the visitor has walked in from the welcome page. */
export const ENTERED_KEY = "stc.entered";

/**
 * Runs in <head> before the first paint (layout.tsx): a visitor who already walked in this session
 * never sees the welcome flash on a reload. CSS hides `.welcome` while `data-entered` is set.
 * A plain module, not welcome.tsx: a server file importing from a client module gets a reference, not the string.
 */
export const ENTERED_SCRIPT = `try{if(sessionStorage.getItem("${ENTERED_KEY}"))document.documentElement.dataset.entered="1"}catch(e){}`;
