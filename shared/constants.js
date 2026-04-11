/**
 * Fuzzylinks — Shared Constants
 */

const STORAGE_KEY = 'devlinks';

/** Type badge configuration: icon class (Font Awesome), display label, and color */
const TYPE_BADGES = {
    'repo': { icon: 'fa-solid fa-folder', label: 'Repo', color: '#2563EB', bg: '#EFF6FF' },
    'branch': { icon: 'fa-solid fa-code-branch', label: 'Branch', color: '#7C3AED', bg: '#F5F3FF' },
    'pull-request': { icon: 'fa-solid fa-code-pull-request', label: 'PR', color: '#EA580C', bg: '#FFF7ED' },
    'pipeline': { icon: 'fa-solid fa-wrench', label: 'Pipeline', color: '#CA8A04', bg: '#FEFCE8' },
    'development': { icon: 'fa-solid fa-flask', label: 'Development', color: '#16A34A', bg: '#F0FDF4' },
    'production': { icon: 'fa-solid fa-server', label: 'Production', color: '#DC2626', bg: '#FEF2F2' },
    'aws': { icon: 'fa-solid fa-cloud', label: 'AWS', color: '#D97706', bg: '#FFFBEB' },
    'azure': { icon: 'fa-solid fa-diamond', label: 'Azure', color: '#0284C7', bg: '#F0F9FF' },
    'docs': { icon: 'fa-solid fa-file-lines', label: 'Docs', color: '#6B7280', bg: '#F9FAFB' },
    'dashboard': { icon: 'fa-solid fa-chart-bar', label: 'Dashboard', color: '#0D9488', bg: '#F0FDFA' },
    'other': { icon: 'fa-solid fa-link', label: 'Other', color: '#9CA3AF', bg: '#F9FAFB' }
};

/** Ordered list of link types for the <select> dropdown */
const LINK_TYPES = [
    'repo', 'branch', 'pull-request', 'pipeline', 'development',
    'production', 'aws', 'azure', 'docs', 'dashboard', 'other'
];

/** Fuse.js search configuration */
const FUSE_OPTIONS = {
    keys: [
        { name: 'label', weight: 0.35 },  // what the user named it — most important
        { name: 'project', weight: 0.20 },  // bumped down slightly to make room for url
        { name: 'tags', weight: 0.18 },  // array — Fuse handles natively, good for filtering
        { name: 'type', weight: 0.12 },  // e.g. "github", "doc" — useful but narrow
        { name: 'description', weight: 0.10 },  // long text, low signal
        { name: 'url', weight: 0.05 },  // searchable but shouldn't beat a label match
    ],
    threshold: 0.4,
    includeScore: true,
    ignoreLocation: true,
    minMatchCharLength: 2,
};

/**
 * Create a type badge HTML string.
 * @param {string} type - One of the LINK_TYPES
 * @returns {string} HTML string for the badge
 */
function createBadgeHTML(type) {
    const badge = TYPE_BADGES[type] || TYPE_BADGES['other'];
    return `<span class="type-badge" style="color:${badge.color};background:${badge.bg}" aria-label="Type: ${badge.label}">
    <i class="${badge.icon}" aria-hidden="true"></i> ${badge.label}
  </span>`;
}

/**
 * Truncate a URL for display purposes.
 * @param {string} url
 * @param {number} maxLength
 * @returns {string}
 */
function truncateUrl(url, maxLength = 45) {
    try {
        const u = new URL(url);
        let display = u.hostname + u.pathname;
        if (display.endsWith('/')) display = display.slice(0, -1);
        if (display.length > maxLength) {
            return display.substring(0, maxLength) + '…';
        }
        return display;
    } catch {
        return url.length > maxLength ? url.substring(0, maxLength) + '…' : url;
    }
}

/**
 * Show a toast notification.
 * @param {string} message
 * @param {'success'|'error'|'info'} type
 * @param {number} duration in ms
 */
function showToast(message, type = 'success', duration = 2500) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    toast.textContent = message;
    container.appendChild(toast);

    // Trigger animation
    requestAnimationFrame(() => toast.classList.add('toast-visible'));

    setTimeout(() => {
        toast.classList.remove('toast-visible');
        toast.addEventListener('transitionend', () => toast.remove());
    }, duration);
}
