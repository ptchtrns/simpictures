/** Whether the event target is inside a field where keys and drags edit text. */
export function isInTextField(target: EventTarget | null) {
  return (
    target instanceof Element &&
    target.closest('input, textarea, [contenteditable="true"]') !== null
  );
}
