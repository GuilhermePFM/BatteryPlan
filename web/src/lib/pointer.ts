// Whether the main pointer is a finger. A touch screen pans the page with one
// finger, so charts leave that gesture to the page and zoom with a pinch.
export const coarsePointer = (): boolean => typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
