'use client';

import { ToastContainer } from 'react-toastify';
import styles from './toast-viewport.module.css';

/** Mount once in the root layout; features call notify from lib/feedback. */
export function ToastViewport() {
  return (
    <ToastContainer
      className={styles.viewport}
      position="top-right"
      limit={3}
      autoClose={4000}
      newestOnTop
      closeOnClick={false}
      pauseOnFocusLoss
      pauseOnHover
      draggable={false}
      aria-label="Notifications"
    />
  );
}
