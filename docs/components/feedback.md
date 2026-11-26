# Shared feedback components

Implemented 26 November 2026. Use these controls for new success, error and
confirmation UI. They reuse the approved handoff's notice, card, colour and action
patterns. Existing feature-specific inline classes remain supported.

| Name                 | Import                                | Purpose                                                        |
| -------------------- | ------------------------------------- | -------------------------------------------------------------- |
| `ToastViewport`      | `@/components/ui/toast-viewport`      | One root-mounted host for transient notifications              |
| `notify`             | `@/lib/feedback`                      | `success`, `error`, `warning`, `info` helper methods           |
| `InlineAlert`        | `@/components/ui/inline-alert`        | Persistent error, success, warning or informational feedback   |
| `ConfirmationDialog` | `@/components/ui/confirmation-dialog` | Explicit confirm/cancel actions, including destructive actions |
| `Modal`              | `@/components/modal/modal`            | Accessible foundation for richer forms and custom dialogs      |

## Toasts

Call `notify.success('Store settings saved.')` only after the application has
confirmed the operation. Toastify remains an implementation detail of the helper
and viewport; features must not import it directly. Its stylesheet is loaded once
by the root layout. The viewport supports the existing theme through CSS variables.

Success notifications expire after four seconds; information/warnings after six.
Errors remain until dismissed. Timers pause on hover/focus loss; clicks on the
message do not dismiss it. Three can be visible concurrently. Error/warning toasts
use `alert`; success/info use `status`. No focus is stolen when a toast appears.

Use an explicit stable ID to replace a repeated message:

```tsx
notify.error('Email or password is incorrect.', { id: 'password-sign-in-error' });
```

Call `notify.dismiss(id)` when the corresponding problem has been resolved;
successful password sign-in clears its earlier named error.

Non-string/empty values receive a safe, severity-appropriate fallback. Do not pass
raw exceptions, credentials, provider payloads, or arbitrary user HTML. Strings
render as text. A toast is not authority for payment completion, refund completion,
verified bank details, stock availability or any other business fact.

## Inline alerts

```tsx
<InlineAlert variant="error" id="payment-error">
  We could not verify this payment. Retry verification before paying again.
</InlineAlert>
<InlineAlert variant="success">Settings saved.</InlineAlert>
```

Variants are `error` (default), `warning`, `success`, `info`. Error/warning defaults
to `role="alert"`; success/info defaults to `role="status"`. Existing explicit role
or ARIA relationships remain supported. Use `as="p"`, `as="span"` or default `div`
to retain the original semantic structure. Screen-specific classes override the
default notice appearance. Existing errors now use the shared component; ordinary
loading/status messages need not become error boxes.

Keep input errors associated using `aria-describedby`/`aria-invalid` where the form
requires them. Never replace a payment, withdrawal or refund error with only a
toast. Error messages must remain beside the relevant action; dismissing a toast
must not erase them. Native modal dialogs are in the browser top layer, so feedback
inside a modal must remain inside that modal rather than relying on an outside toast.

## Confirmations

```tsx
<ConfirmationDialog
  open={confirming}
  title="Delete product"
  description={
    <>
      Delete <strong>{product.name}</strong>?
    </>
  }
  confirmLabel="Delete"
  destructive
  busy={mutation.isPending}
  error={message}
  onCancel={() => setConfirming(false)}
  onConfirm={() => mutation.mutateAsync()}
/>
```

The caller owns open state and success handling. The dialog never assumes that
starting an operation means it succeeded, and never automatically changes money,
orders or other business state. Return the real operation promise, or supply
`busy` and `error` when another state owner manages the asynchronous lifecycle.
A promise rejection produces generic persistent guidance; use `error` for a
reviewed actionable message without exposing raw provider failures.

Cancel is the first focusable action. Native `showModal()` provides background
inertness; the shared foundation contains Tab focus, handles Escape/backdrop
cancellation, and restores the original trigger. Busy dialogs reject dismissal,
disable actions and prevent repeat submissions. Confirmation does not replace
server-side authorization, idempotency or financial acknowledgement requirements.

Delete and seller-upgrade confirmations now use this component. Rich order-case
and checkout-phone forms use the existing shared `Modal` foundation and retain
their original explicit acknowledgements, submission handlers and inline errors.

## Validation

`npm run test:controls` runs actual Chromium component acceptance on desktop and
mobile. It covers form/selection behavior, dropdown focus, confirmation focus and
cancellation, pending/repeated actions, failed confirmations, toast live roles,
explicit duplicate IDs, safe fallback content and persistence of inline payment
errors after a toast is dismissed. CI runs it through the existing verification
job. `npm run type-check`, `npm run lint:baseline`, and both production builds
validate application integration. These checks do not certify provider journeys.
