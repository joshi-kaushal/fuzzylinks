<p align="center">
  <img src="icons/icon128.png" alt="Fuzzylinks Logo" width="80" />
</p>

<h1 align="center">Fuzzylinks</h1>

<p align="center">
  <strong>Keyboard-first fuzzy search launcher for projects' links.</strong><br />
  Think Raycast or VS Code Command Palette, scoped to your URLs.
</p>

<p align="center">You are already working on multiple projects altogether. There are already several links associated with each proejcts. Different repositories, branches, PRs, pipelines, dashboards, you get the gist. Fuzzylinks helps you to keep track of all of them.</p>

<p align="center">
  <a href="#features">Features</a> •
  <a href="#installation">Installation</a> •
  <a href="#usage">Usage</a> •
  <a href="#keyboard-shortcuts">Shortcuts</a> •
  <a href="#architecture">Architecture</a> •
  <a href="#development">Development</a> •
  <a href="#contributing">Contributing</a>
</p>

---

## Features

- ⚡ **Instant Fuzzy Search**: Powered by [Fuse.js](https://fusejs.io/), searches across labels, projects, types, tags, and descriptions with weighted relevance scoring
- ⌨️ **Keyboard-First**: Full keyboard navigation in both the search launcher and link manager
- 🏷️ **Rich Link Types**: Categorize links as Repo, Branch, PR, Pipeline, Development, Production, AWS, Azure, Docs, Dashboard, and more
- 📂 **Project Grouping**: Links are grouped by project with collapsible sections
- 🔍 **Smart Filtering**: Filter links by project, type, or tag in the manager
- 📋 **Clipboard Support**: Copy link URLs with `Ctrl` + `Enter`
- 🚀 **Floating Launcher**: Raycast-style centered popup for quick access
- 💾 **Local Storage**: All data stored locally via `chrome.storage.local`. No server, no accounts

## Installation

### From Source (Developer Mode)

1. **Clone the repository**:

   ```bash
   git clone http://github.com/joshi-kaushal/fuzzylinks.git
   cd fuzzylinks
   ```

2. **Install dependencies** (for font assets):

   ```bash
   npm install
   ```

3. **Load in Microsoft Edge**:
   - Navigate to `edge://extensions/`
   - Enable **Developer mode** (toggle in the bottom-left)
   - Click **Load unpacked**
   - Select the `fuzzylinks` project folder

4. **Pin the extension** to your toolbar for quick access.

## Usage

### Search Launcher (Popup)

Click the Fuzzylinks toolbar icon or press `Ctrl` + `Shift` + `Space` to open the floating search launcher.

- Start typing to fuzzy-search across all your saved links
- Use `↑` / `↓` to navigate results
- Press `Enter` to open a link in a new tab
- Press `Ctrl` + `Enter` to copy the URL to clipboard
- Press `Esc` to close

### Link Manager

Open the link manager to add, edit, and organize your links:

- Click **Manage Links** in the popup footer, or press `Ctrl` + `,`
- Fill out the form: **Project**, **Label**, **URL**, **Type**, and optional **Tags** / **Description**
- Links are displayed in a grouped table, organized by project
- Use the filter bar (`Ctrl` + `F`) to quickly find links
- Edit or delete links inline with row-level actions

### Link Types

Each link can be categorized with a type badge:

| Type | Icon | Use Case |
|------|------|----------|
| **Repo** | 📁 | Git repositories |
| **Branch** | 🔀 | Feature or release branches |
| **PR** | 🔃 | Pull requests / merge requests |
| **Pipeline** | 🔧 | CI/CD pipelines |
| **Development** | 🧪 | Development environment URLs |
| **Production** | 🖥️ | Production environment URLs |
| **AWS** | ☁️ | AWS Console links |
| **Azure** | 💎 | Azure Portal links |
| **Docs** | 📄 | Documentation pages |
| **Dashboard** | 📊 | Monitoring dashboards |
| **Other** | 🔗 | Anything else |

## Keyboard Shortcuts

### Search Launcher

| Action | Shortcut |
|--------|----------|
| Open launcher | `Ctrl` + `Shift` + `Space` |
| Navigate results | `↑` / `↓` |
| Open selected link | `Enter` |
| Copy URL to clipboard | `Ctrl` + `Enter` |
| Close launcher | `Esc` |
| Focus Manage Links | `Tab` |
| Open Manager | `Ctrl` + `,` |
| Show shortcuts | `?` |

### Link Manager

| Action | Shortcut |
|--------|----------|
| Focus add form | `Alt` + `N` |
| Focus filter bar | `Ctrl` + `F` |
| Save / update link | `Enter` |
| Clear form / cancel edit | `Escape` |
| Toggle project section | `Enter` / `Space` |
| Show shortcuts | `?` |

## Architecture

```
fuzzylinks/
├── manifest.json          # Extension manifest (MV3)
├── background.js          # Service worker — popup window & message routing
├── popup/
│   ├── popup.html         # Search launcher UI
│   ├── popup.css          # Launcher styles
│   └── popup.js           # Fuzzy search, navigation, rendering
├── manager/
│   ├── manager.html       # Link manager UI (full tab)
│   ├── manager.css        # Manager styles
│   └── manager.js         # CRUD, table rendering, filtering
├── shared/
│   ├── constants.js       # Type badges, Fuse.js config, utilities
│   ├── storage.js         # chrome.storage.local CRUD wrapper
│   └── styles.css         # Design tokens, reset, shared components
├── lib/
│   ├── fuse.min.js        # Fuse.js fuzzy search library
│   └── fontawesome/       # Font Awesome icons (solid subset)
├── icons/                 # Extension icons (16, 32, 48, 128px)
└── package.json
```

### Tech Stack

| Layer | Technology |
|-------|-----------|
| **Platform** | Manifest V3 browser extension |
| **Runtime** | Chrome Extension APIs |
| **Storage** | `chrome.storage.local` |
| **Search** | [Fuse.js](https://fusejs.io/) — lightweight fuzzy search |
| **UI** | Vanilla JavaScript + CSS |
| **Icons** | [Font Awesome](https://fontawesome.com/) (Solid) |
| **Typography** | [Inter](https://fonts.google.com/specimen/Inter) via Google Fonts |

### Design System

The extension uses a custom design token system defined in `shared/styles.css`:

- **Colors**: Navy blue primary (`#001D56`), warm orange secondary (`#F58538`)
- **Typography**: Inter font family with consistent sizing scale
- **Spacing**: 4px base unit with `xs` through `2xl` scale
- **Shadows**: Four-tier elevation system
- **Transitions**: Fast (120ms), Normal (200ms), Slow (300ms)

## Development

### Prerequisites

- Microsoft Edge (or any Chromium-based browser)
- Node.js & npm (for managing Font Awesome dependency)

### Setup

```bash
git clone http://github.com/joshi-kaushal/fuzzylinks.git
cd fuzzylinks
npm install
```

### Loading Changes

After making changes to any file:

1. Go to `edge://extensions/`
2. Click the **reload** button (🔄) on the Fuzzylinks card
3. Close and reopen the popup or refresh the manager tab

> **Tip**: The service worker (`background.js`) requires a full reload. UI-only changes in `popup/` or `manager/` can be seen by reopening the respective page.

### Project Conventions

- **No build step**: the extension loads source files directly
- **IIFE pattern**: `popup.js` and `manager.js` use immediately-invoked function expressions to avoid global scope pollution
- **Shared code**: common utilities live in `shared/constants.js` and `shared/storage.js`, loaded via `<script>` tags
- **CSS architecture**: design tokens in `shared/styles.css`, page-specific styles in component CSS files

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes
4. Test the extension locally
5. Commit your changes (`git commit -m 'Add amazing feature'`)
6. Push to the branch (`git push origin feature/amazing-feature`)
7. Open a Pull Request

## License

ISC

---

<p align="center">
  Built with ⚡ by <a href="https://github.com/joshi-kaushal">Kaushal Joshi</a>
</p>
