// TASK-032 · useToast hook split from Toast.tsx so each file exports one thing
// (fast-refresh). Logic unchanged.

import { useEffect, useState } from 'react';
import { Toast } from './Toast';

export function useToast() {
  const [toast, setToast] = useState<{ message: string; error?: boolean } | null>(null);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);
  return {
    toast,
    showToast: (message: string, error?: boolean) => setToast({ message, error }),
    ToastEl: toast ? <Toast message={toast.message} error={toast.error} /> : null,
  };
}
