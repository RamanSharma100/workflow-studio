import { createPortal } from 'react-dom';
import { useEffect, useState } from 'react';

import type { Toast } from './ToastStore';
import { toastStore } from '../../../context/toast.context';

const ToastContainer = () => {
  const [toasts, setToasts] = useState<Toast[]>([]);
  useEffect(() => toastStore.subscribe(setToasts), []);
  return createPortal(
    <div
      style={{
        position: 'fixed',
        top: 20,
        right: 20,
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}>
      {toasts.map((toast) => (
        <div
          key={toast.id}
          style={{
            minWidth: 250,
            padding: '12px 16px',
            borderRadius: 6,
            background: {
              info: '#2196f3',
              success: '#4caf50',
              warning: '#ff9800',
              error: '#f44336',
            }[toast.type],
            color: '#fff',
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}>
          <span>{toast.message}</span>
          <button
            onClick={() => toastStore.remove(toast.id)}
            style={{
              background: 'rgba(255,255,255,0.2)',
              border: 'none',
              color: '#fff',
              borderRadius: 4,
              cursor: 'pointer',
              padding: '2px 8px',
            }}
            aria-label="Close">
            ×
          </button>
        </div>
      ))}
    </div>,
    document.body
  );
};

export default ToastContainer;
