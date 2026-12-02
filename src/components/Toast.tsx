// TASK-013 · Toast: transient success/notice messages (msg.receiptSaved etc.).
// REQ-027: only shown after the server confirms — callers decide when that is.

import { useEffect, useState } from 'react';

export function Toast({ message }: { message: string }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 3000);
    return () => clearTimeout(timer);
  }, []);
  if (!visible) return null;
  return <div className="toast">{message}</div>;
}

export function useToast() {
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);
  return { toast, showToast: setToast, ToastEl: toast ? <Toast message={toast} /> : null };
}
