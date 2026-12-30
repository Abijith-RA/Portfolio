/**
 * ==============================================================================
 * Custom Hook: Editorial Section Heading Props (src/hooks/useInteractiveText.js)
 * ==============================================================================
 * Keeps section headings rock-solid and legible without distracting cursor wobble.
 * ==============================================================================
 */

import { useRef } from 'react';

export function useInteractiveText() {
  const elementRef = useRef(null);

  return {
    elementRef,
    styleProps: {
      ref: elementRef
    }
  };
}
