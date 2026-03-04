# PWA Starter Dark

A zero-dependency, dark-themed Progressive Web App starter template. Clone, customize, ship.

![Screenshot placeholder — dark-themed SPA with purple accent, sticky header, responsive card grid, and component showcase including buttons, form inputs, modals, and toast notifications](https://via.placeholder.com/1200x630/0a0a0f/6e56cf?text=PWA+Starter+Dark)

## Features

- **Dark-first design system** — CSS custom properties, light theme toggle, OS preference detection
- **Offline ready** — Service worker with cache-first static assets and network-first API strategy
- **IndexedDB helper** — Clean async wrapper (put, get, getAll, delete) with zero boilerplate
- **Hash router** — Lightweight client-side routing for single-page apps
- **Toast notifications** — Success, warning, danger, info — auto-dismiss with animation
- **Modal system** — Open/close dialogs, confirm prompts with Promise-based API
- **Responsive grid** — Auto-fill card layouts that just work, no breakpoint fiddling
- **Fluid typography** — `clamp()`-based scale that adapts from mobile to desktop
- **Form components** — Dark-themed inputs, selects, textareas, checkboxes, radios
- **Zero dependencies** — No npm, no bundler, no framework. Just HTML, CSS, and JS
- **Installable PWA** — Manifest, service worker, offline fallback — ready for app stores

## Quick Start

```bash
git clone https://github.com/anna-claudette/pwa-starter-dark.git
cd pwa-starter-dark
```

Then open `index.html` in your browser. That's it.

For service worker support (requires HTTPS or localhost):

```bash
# Python
python3 -m http.server 8000

# Node (if you have npx)
npx serve .

# PHP
php -S localhost:8000
```

## File Structure

```
pwa-starter-dark/
├── index.html        # App shell — header, router outlet, page templates
├── style.css         # Complete dark design system
├── app.js            # Theme toggle, IDB, toasts, modals, router, SW registration
├── sw.js             # Service worker — cache strategies, offline fallback
├── manifest.json     # PWA manifest — name, icons, display mode
├── offline.html      # Offline fallback page
├── icons/
│   ├── icon.svg      # Base icon (any size)
│   ├── icon-192.svg  # 192×192 icon
│   └── icon-512.svg  # 512×512 icon
├── LICENSE           # MIT
└── README.md
```

## Customization

### Change the color scheme

Open `style.css` and edit the custom properties in `:root`:

```css
:root {
  --accent:       #6e56cf;  /* Change this to your brand color */
  --accent-hover: #7c66dc;  /* A slightly lighter version */
  --accent-muted: rgba(110, 86, 207, 0.15);
  --bg:           #0a0a0f;  /* Main background */
  --surface:      #18181f;  /* Card/panel background */
  --text:         #e0def4;  /* Primary text */
}
```

The light theme is in `[data-theme="light"]` — update those values to match.

### Add a new page

1. Add a `<template>` in `index.html`:
   ```html
   <template id="page-settings">
     <div class="section container">
       <h2 class="section__title">Settings</h2>
       <!-- Your content -->
     </div>
   </template>
   ```

2. Register the route in `app.js` (inside the `DOMContentLoaded` handler):
   ```js
   .on('/settings', () => document.getElementById('page-settings')?.innerHTML || '')
   ```

3. Add a nav link in the `<header>`:
   ```html
   <a href="#/settings">Settings</a>
   ```

### Use IndexedDB

```js
const db = new IDB('my-app', 'notes');
await db.put('note-1', { title: 'Hello', body: 'World', created: Date.now() });
const note = await db.get('note-1');
const all = await db.getAll();
await db.delete('note-1');
```

### Show toasts programmatically

```js
Toast.show('Saved!', { type: 'success' });
Toast.show('Are you sure?', { type: 'warning', duration: 6000 });
Toast.show('Connection lost.', { type: 'danger', duration: 0 }); // sticky
```

### Use the confirm dialog

```js
const confirmed = await Modal.confirm('Delete this item?', {
  title: 'Delete',
  confirmText: 'Yes, delete',
  danger: true,
});
if (confirmed) { /* proceed */ }
```

## Design System Reference

### CSS Variables

| Variable | Default (Dark) | Description |
|----------|----------------|-------------|
| `--bg` | `#0a0a0f` | Page background |
| `--bg-subtle` | `#111118` | Header/sidebar background |
| `--surface` | `#18181f` | Card/panel background |
| `--surface-high` | `#222230` | Elevated surface |
| `--text` | `#e0def4` | Primary text |
| `--text-muted` | `#908caa` | Secondary text |
| `--text-subtle` | `#6e6a86` | Tertiary text |
| `--accent` | `#6e56cf` | Brand/accent color |
| `--border` | `#2a2a3a` | Default border |
| `--success` | `#3dd68c` | Success state |
| `--warning` | `#f5c842` | Warning state |
| `--danger` | `#eb6f92` | Danger/error state |
| `--info` | `#56b6c2` | Info state |

### Component Classes

| Class | Description |
|-------|-------------|
| `.card` | Card container with hover lift |
| `.card__header`, `__body`, `__footer` | Card sections |
| `.card__badge` | Small pill badge |
| `.btn` | Base button |
| `.btn-primary`, `-secondary`, `-ghost`, `-danger` | Button variants |
| `.btn-sm`, `.btn-lg` | Button sizes |
| `.form-input`, `.form-select`, `.form-textarea` | Form controls |
| `.form-group`, `.form-label`, `.form-hint` | Form layout |
| `.form-check` | Checkbox/radio wrapper |
| `.modal-backdrop` | Modal overlay (add `.open` to show) |
| `.modal` | Modal dialog container |
| `.grid` | Auto-fill responsive grid |
| `.grid--2`, `--3`, `--4` | Grid column hints |
| `.container` | Centered max-width wrapper |
| `.section` | Vertical section spacing |
| `.hero` | Centered hero section |
| `.header` | Sticky header with blur |
| `.theme-toggle` | Dark/light toggle button |
| `.sr-only` | Screen reader only |

### Utility Classes

`flex`, `flex-col`, `flex-wrap`, `items-center`, `justify-center`, `justify-between`,
`gap-xs`, `gap-sm`, `gap-md`, `gap-lg`, `mt-sm`, `mt-md`, `mt-lg`, `mt-xl`, `mt-2xl`,
`mb-sm`, `mb-md`, `mb-lg`, `p-md`, `p-lg`, `text-center`, `text-right`, `text-muted`,
`text-subtle`, `text-accent`, `text-success`, `text-warning`, `text-danger`, `hidden`, `w-full`

## Deployment

**GitHub Pages:**
```bash
# Push to main, then enable Pages in repo settings → Source: main branch
```

**Netlify:**
```bash
# Connect your repo — publish directory: / (root). Done.
```

**Vercel:**
```bash
npx vercel --prod
```

**Any static host:** Upload the files. There is no build step.

## Browser Support

Modern browsers (Chrome, Firefox, Safari, Edge). Service worker requires HTTPS in production.

## License

MIT License — see [LICENSE](LICENSE).

## Credits

Built by [Colossus Forge Studios](https://github.com/anna-claudette).
