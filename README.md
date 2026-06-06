# react-hook-form `isDirty` dropped by staleness guard

Minimal reproduction of a bug where `isDirty` is never communicated to `useFormState` subscribers when `field.onChange()` is called twice with different values in the same synchronous tick.

## Setup

- React 18.3.1
- react-hook-form 7.71.1
- @hookform/resolvers (zodResolver)
- mode: `"onChange"`

## Steps to reproduce

1. `npm install && npm run dev`
2. Click **"Two field.onChange() calls (BUG)"** — `isDirty` stays `false`
3. Refresh the page
4. Click **"Single field.onChange() call (OK)"** — `isDirty` becomes `true`

## Root cause

RHF's internal `onChange` handler is `async` (it `await`s resolver validation). When two calls happen in the same tick:

1. **Call A** sets `_formValues`, computes `isDirty = true`, then `await`s validation.
2. **Call B** overwrites `_formValues` with a different value, then also `await`s.
3. When Call A's validation resolves, the staleness guard (`_updateIsFieldValueUpdated`) sees that `_formValues` no longer matches Call A's value → marks it stale → **skips the entire `shouldRenderByError` notification**, including `isDirty`.
4. When Call B's validation resolves, `isDirty` didn't change relative to Call B's start (it was already `true`) → `fieldState` is empty → nothing emitted.

Net result: `_subjects.state.next({ isDirty: true })` is never called, so `useFormState` subscribers in separate components never learn the form is dirty.

Introduced by [PR #10082](https://github.com/react-hook-form/react-hook-form/pull/10082) which added the staleness guard to fix stale async validation errors (#10078). The guard correctly prevents stale *errors* but also discards stale *dirty state* as collateral.
