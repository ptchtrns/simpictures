import { Ref, RefObject } from 'react';

// T is always nullable inside refs
export function mergeRefs<T extends HTMLElement>(
  ...refs: (Ref<T | null> | null | undefined)[]
) {
  return (node: T | null) => {
    refs.forEach((ref) => {
      if (!ref) return;

      if (typeof ref === 'function') {
        ref(node);
      } else {
        (ref as RefObject<T | null>).current = node;
      }
    });
  };
}
