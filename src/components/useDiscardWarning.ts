// TASK-013 · useDiscardWarning (REQ-042): a form with entered data warns before
// being discarded — both in-app back navigation and closing the tab (beforeunload).
//
// FQ-078: guardedBack is STABLE. The screens' setHeaderGuard effects depend on
// [guardedBack, setHeaderGuard]; returning a new function each render made
// AppShell state change on every render → endless "Maximum update depth"
// re-render loop (PM check 4 Dec: continuous errors on /receipt/new/details).
// dirty/onBack live in refs; the callback identity never changes.

import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { t } from '../i18n';

export function useDiscardWarning(dirty: boolean, onBack?: () => void) {
  const dirtyRef = useRef(dirty);
  const onBackRef = useRef(onBack);
  // FQ-080: refs are updated in a layout effect, not during render (the render
  // body must stay pure). useLayoutEffect keeps the ref fresh before any paint.
  useLayoutEffect(() => {
    dirtyRef.current = dirty;
    onBackRef.current = onBack;
  });

  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = t('msg.discardConfirm');
      return e.returnValue;
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  return useCallback(function guardedBack() {
    if (!dirtyRef.current || window.confirm(t('msg.discardConfirm'))) {
      onBackRef.current?.();
    }
  }, []);
}
