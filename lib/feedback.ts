import { toast, type ToastOptions } from 'react-toastify';

type Options = { id?: string };
function show(kind: 'success' | 'error' | 'info' | 'warning', message: unknown, options?: Options) {
  if (typeof window === 'undefined') return;
  const content =
    typeof message === 'string' && message.trim()
      ? message
      : {
          success: 'Action completed.',
          error: 'Could not complete the request. Please try again.',
          info: 'Please check the details on this page.',
          warning: 'Please review the details before continuing.',
        }[kind];
  const settings: ToastOptions = {
    toastId: options?.id,
    role: kind === 'error' || kind === 'warning' ? 'alert' : 'status',
    autoClose: kind === 'error' ? false : kind === 'success' ? 4000 : 6000,
  };
  if (options?.id && toast.isActive(options.id)) {
    toast.update(options.id, { ...settings, render: content, type: kind });
    return options.id;
  }
  return toast[kind](content, settings);
}

/** Use fixed user-facing copy, never raw exceptions, tokens or provider payloads. */
export const notify = {
  dismiss: (id: string) => {
    if (typeof window !== 'undefined') toast.dismiss(id);
  },
  success: (message: unknown, options?: Options) => show('success', message, options),
  error: (message: unknown, options?: Options) => show('error', message, options),
  info: (message: unknown, options?: Options) => show('info', message, options),
  warning: (message: unknown, options?: Options) => show('warning', message, options),
};
