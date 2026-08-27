# UI Package

Shared components and the global stylesheet that every page builds on.

> [!NOTE]
> This package uses **Tailwind v4**. There is no `tailwind.config.ts` — sources are
> declared in CSS with `@source`, and the theme lives in `@theme` blocks. If you are
> following a guide written for v3, translate it before applying it here.

## Installation

Move to the page you want to use it in:

```shell
cd pages/options
```

Add the dependency to its `package.json`:

```json
{
  "dependencies": {
    "@extension/ui": "workspace:*"
  }
}
```

Then run `pnpm install`.

Import the global stylesheet on the first line of the page's `index.css`:

```css
@import '@extension/ui/global.css';
```

That is the whole setup. `global.css` pulls in Tailwind and registers this package's
components as a source, so its utilities are generated for you. The
[`@tailwindcss/vite`](https://tailwindcss.com/docs/installation/using-vite) plugin is
already wired into `withPageConfig`, so no per-page plugin or PostCSS config is needed.

### Scanning your own files

Tailwind v4 generates utilities only for classes it finds in scanned files. Vite's
Tailwind plugin scans the importing project automatically, so a page's own `src/`
normally needs nothing. Add an `@source` line when you use classes somewhere outside
that:

```css
@import '@extension/ui/global.css';
@source '../../some-other-directory/**/*.tsx';
```

Paths are relative to the CSS file that declares them.

## Add a custom component

Create `lib/components/CustomComponent.tsx`:

```tsx
import { cn } from '@/lib/utils.js';
import type { ComponentPropsWithoutRef } from 'react';

type CustomComponentProps = ComponentPropsWithoutRef<'section'>;

export const CustomComponent = ({ children, ...props }: CustomComponentProps) => (
  <section {...props}>{children}</section>
);
```

Export it from `lib/components/index.ts`:

```tsx
export * from './CustomComponent.js';
```

## Usage

```tsx
import { CustomComponent, ErrorDisplay, LoadingSpinner } from '@extension/ui';

const Page = () => <CustomComponent>Hi, I'm a custom component.</CustomComponent>;

export default withErrorBoundary(withSuspense(Page, <LoadingSpinner />), ErrorDisplay);
```

> [!TIP]
> `<LoadingSpinner />` takes a `size` prop.

## Changing global styles

Edit [`global.css`](./global.css). Design tokens go in a `@theme` block, which generates
matching utilities automatically:

```css
@import 'tailwindcss';
@source './lib/**/*.tsx';

@theme {
  --color-brand: oklch(0.62 0.19 259);
  --radius-card: 0.75rem;
}
```

That `--color-brand` token gives you `bg-brand`, `text-brand`, `border-brand`, and so on.
This replaces v3's `theme.extend` in a JS config.

## Type declarations

This package's `types` field points at `dist/index.d.ts`, not `index.ts`. That matters:
the source uses `@/` path aliases that only resolve against this package's own tsconfig,
so a consumer type-checking against raw source fails. The `ready` script (`tsc -b &&
tsc-alias`) emits declarations with those aliases already resolved.

If you add files here, run `pnpm -F @extension/ui ready` before type-checking a page that
imports them.

## Adding shadcn/ui

[shadcn/ui](https://ui.shadcn.com/docs/installation/manual) supports Tailwind v4. Its CLI
writes v4-style output when it detects a v4 project.

1. **Create `components.json` in `packages/ui`:**

   ```json
   {
     "$schema": "https://ui.shadcn.com/schema.json",
     "style": "new-york",
     "rsc": false,
     "tsx": true,
     "tailwind": {
       "config": "",
       "css": "global.css",
       "baseColor": "zinc",
       "cssVariables": true,
       "prefix": ""
     },
     "aliases": {
       "components": "@/lib/components",
       "utils": "@/lib/utils",
       "ui": "@/lib/components/ui",
       "lib": "@/lib",
       "hooks": "@/lib/hooks"
     },
     "iconLibrary": "lucide"
   }
   ```

   `tailwind.config` is deliberately an **empty string** — that is how shadcn recognises a
   v4 project. Pointing it at a file makes the CLI emit v3 output.

2. **Install dependencies:**

   ```shell
   pnpm add class-variance-authority tailwind-merge lucide-react tw-animate-css -F ui
   ```

   `tw-animate-css` replaces the v3 `tailwindcss-animate` plugin, which does not work with
   v4.

3. **Add theme tokens to `global.css`.** In v4 these are plain CSS — no JS config, and
   colors can use `oklch` directly:

   ```css
   @import 'tailwindcss';
   @import 'tw-animate-css';
   @source './lib/**/*.tsx';

   @custom-variant dark (&:is(.dark *));

   :host,
   :root {
     --radius: 0.625rem;
     --background: oklch(1 0 0);
     --foreground: oklch(0.141 0.005 285.823);
     --primary: oklch(0.21 0.006 285.885);
     --primary-foreground: oklch(0.985 0 0);
     --border: oklch(0.92 0.004 286.32);
     --ring: oklch(0.705 0.015 286.067);
     /* …the rest of the shadcn tokens */
   }

   .dark {
     --background: oklch(0.141 0.005 285.823);
     --foreground: oklch(0.985 0 0);
     /* …dark overrides */
   }

   @theme inline {
     --color-background: var(--background);
     --color-foreground: var(--foreground);
     --color-primary: var(--primary);
     --color-primary-foreground: var(--primary-foreground);
     --color-border: var(--border);
     --color-ring: var(--ring);
     --radius-sm: calc(var(--radius) - 4px);
     --radius-md: calc(var(--radius) - 2px);
     --radius-lg: var(--radius);
   }

   @layer base {
     * {
       @apply border-border;
     }
     body {
       @apply bg-background text-foreground antialiased;
     }
   }
   ```

   The `:host` selector alongside `:root` matters — content scripts render inside a shadow
   DOM, where `:root` does not reach.

4. **Add a component:**

   ```shell
   pnpm dlx shadcn@latest add button -c ./packages/ui
   ```

5. **Export it** from `packages/ui/index.ts`:

   ```ts
   export * from './lib/components/ui/button';
   ```

6. **Use it from a page.** Any page already importing `@extension/ui/global.css` picks up
   the tokens and utilities with no further setup — including content scripts, which
   inject the compiled CSS into their shadow root via `?inline`.
