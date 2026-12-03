# RideOps web

React, Vite, TypeScript, TanStack Router, TanStack Query, and Tailwind CSS.

## Development

From the repository root, run `npm run dev:web`. From this directory, run
`npm run dev`. The frontend uses port 5173 and proxies `/api` requests to
`http://127.0.0.1:3000`. Start the API separately with `npm run dev:api` from
the repository root.

## UI components

shadcn/ui is configured in `components.json` using the Radix Nova style.
Generated primitives live in `src/components/ui`; this directory uses shadcn's
standard file layout. Button variants are extracted to `button-variants.ts`
so the Button module remains compatible with the React Fast Refresh lint rule.
Preserve that separation when updating the generated Button component.

Application components retain the `Component/index.tsx`, `types.ts`, and
`styles.ts` convention. Style objects and their keys use camelCase. Compose
shadcn primitives in these components; keep authentication and API behavior in
the application layer.

`@/` resolves to `src/` in both TypeScript and Vite. Theme colors, fonts, and
radius tokens live in `src/index.css`; the primary color is RideOps green.
Generated primitives retain their upstream variant implementation.

To add a component, run the installed CLI from this directory:

```bash
npm exec -- shadcn add component-name
```

Review generated changes before replacing customized components. Login and
registration use Card, Input, Label, Button, and Alert. PasswordInput composes
Input and Button for the visibility toggle on both screens. The timezone
selector and toast notifications remain separate backlog work.

## Verification

From the repository root, run `npm run check` for lint, typechecking, API unit
and HTTP tests, and builds. These checks do not include browser interaction
tests; verify the authentication screens in the browser after UI changes.
