// TASK-046 · Toast (§8.7): success = primary-soft with check icon;
// error = danger-soft with alert icon. REQ-027: only shown after the server
// confirms — callers decide when that is.

import { useEffect, useState, type ReactNode } from 'react';
import { Icon } from './Icon';

export function Toast({ message, error }: { message: ReactNode; error?: boolean }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 3000);
    return () => clearTimeout(timer);
  }, []);
  if (!visible) return null;
  return (
    <div className={`toast ${error ? 'error' : ''}`} role="status">
      <Icon name={error ? 'alert' : 'check'} size={18} />
      {message}
    </div>
  );
}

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
