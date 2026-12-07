# Shared selection and dropdown controls

Implemented 26 November 2026. Reuse these controls instead of introducing another
native select or outside-click handler in a feature component.

## Styled form selection (December update)

The current screens use `CustomSelect` from `@/components/ui/customSelect` with
`value`, `{value,label}` options and an `onChange(value)` callback. Preserve its
approved styling. Supply a meaningful `label` or `aria-label`; existing enclosing
labels are associated automatically. `name`, `required` and `disabled` propagate
to the underlying form control. Menus portal outside the input subtree, or into
an enclosing native dialog, to avoid both aria-hidden options and inert modal
content. Keep this behavior centralized rather than adding per-feature handlers.

Use the native shared `Select` below where native children/ref/multiple behavior
is required. Both are shared controls; do not duplicate their implementation.

## Native form selection

Import `Select` from `@/components/ui/select`. It renders a real HTML select and
accepts the native props, children and React 19 ref. Keep meaningful option labels;
internal IDs may remain option values. Associate a visible label with the control,
or supply a meaningful accessible name. Preserve `required`, `disabled`, `name`,
`value`/`defaultValue`, `onChange`, `multiple`, `aria-invalid` and help-text links
as appropriate to the form. Native keyboard selection, mobile pickers, form
validation, submission and reset remain available.

The component owns common focus/disabled behavior and defaults for unstyled
controls. Existing approved screen classes override layout and appearance; do not
replace compact report filters with a full-width form layout. All 55 existing
native selects now use this component. `components/form/SelectTag.tsx` is a
compatibility wrapper for existing string-option callers and no longer implements
a separate Material UI selector.

```tsx
<label>
  Delivery method
  <Select
    name="delivery"
    required
    value={method}
    onChange={(event) => setMethod(event.target.value)}
  >
    <option value="">Choose a method</option>
    <option value="pickup">Store pickup</option>
    <option value="shipping">MartsPlaza delivery</option>
  </Select>
</label>
```

## Navigation and actions

Import `Dropdown` from `@/components/ui/dropdown`. It is a controlled disclosure;
render one direct button from its `trigger` callback and spread the supplied props
onto that button. Those props include `type="button"`, expansion state, content
association and toggling. Preserve the screen's existing trigger and panel styles.
The root is positioned relatively by default. Panel positioning remains part of
the approved screen styling.

The shared control dismisses on outside pointer/focus, closes on Escape and restores
trigger focus, and opens/focuses the first enabled link/button with ArrowDown.
Enter/Space and Tab retain native behavior. It does not trap focus or assign ARIA
menu roles to ordinary navigation links. Call `onOpenChange(false)` when an action
or navigation should dismiss the panel; an in-panel theme toggle may stay open.
Both PlatformHeader and the legacy account profile now use this control.

Do not use a navigation dropdown to replace form selection. Searchable/async
combobox behavior is separate scope; no extra UI dependency has been added.
The unused `components/dropDownMenu/action.tsx` remains a legacy static demo,
not an application dropdown implementation or a recommended shared control.

## Validation

`npm run type-check`, `npm run lint:baseline`, and `npm run build` check application
integration. `npm run test:controls` starts an isolated Vite/React fixture and runs
Playwright against the actual shared components; it does not use customer/provider
data or call the backend. Install Chromium with `npx playwright install chromium`,
or set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` for a system browser. The normal
frontend verification job also runs these focused browser checks.

The browser tests exercise required validation, displayed labels versus submitted
values, disabled controls, form reset, forwarded ref focus, keyboard opening,
Escape/focus restoration, outside pointer/focus dismissal, action selection and
Tab traversal. This is component acceptance, not a claim that financial/provider
journeys were reverified.

Seller listing accessibility: `CustomSelect` accepts an optional stable `id`,
`aria-describedby` and `aria-invalid` so form labels, helper text, validation and
focus recovery refer to the same control. Text/menu surfaces follow theme tokens
in light and dark modes. Existing callers need no changes.
