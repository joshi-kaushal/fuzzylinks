/**
 * Fuzzylinks — Search Launcher Logic
 * Fuzzy search, keyboard navigation, and result rendering.
 */

(function () {
    'use strict';

    // --- DOM References ---
    const searchInput = document.getElementById('search-input');
    const resultsList = document.getElementById('results-list');
    const emptyState = document.getElementById('empty-state');
    const noResults = document.getElementById('no-results');
    const noResultsText = document.getElementById('no-results-text');
    const statsEl = document.getElementById('stats');
    const manageBtn = document.getElementById('manage-btn');
    const helpBtn = document.getElementById('help-btn');
    const helpModal = document.getElementById('help-modal');

    // --- State ---
    let allLinks = [];
    let fuseInstance = null;
    let currentResults = [];
    let selectedIndex = -1;
    let debounceTimer = null;

    // --- Initialization ---
    async function init() {
        allLinks = await getLinks();

        if (allLinks.length === 0) {
            showEmpty();
        } else {
            fuseInstance = new Fuse(allLinks, FUSE_OPTIONS);
            currentResults = allLinks.slice(0, 8);
            renderResults(currentResults);
            updateStats();
        }

        searchInput.focus();
    }

    // --- Search ---
    function handleSearch() {
        const query = searchInput.value.trim();

        if (allLinks.length === 0) {
            showEmpty();
            return;
        }

        if (!query) {
            // Show all (up to 8)
            currentResults = allLinks.slice(0, 8);
            renderResults(currentResults);
            return;
        }

        const results = fuseInstance.search(query, { limit: 8 });
        currentResults = results.map(r => r.item);

        if (currentResults.length === 0) {
            showNoResults(query);
        } else {
            renderResults(currentResults);
        }
    }

    // --- Rendering ---
    function renderResults(items) {
        emptyState.hidden = true;
        noResults.hidden = true;
        resultsList.innerHTML = '';
        selectedIndex = 0;

        items.forEach((link, index) => {
            const li = document.createElement('li');
            li.className = 'result-item' + (index === 0 ? ' selected' : '');
            li.setAttribute('role', 'option');
            li.setAttribute('aria-selected', index === 0 ? 'true' : 'false');
            li.dataset.index = index;
            li.dataset.url = link.url;

            li.innerHTML = `
        <div class="result-content">
          <div class="result-top">
            <span class="result-label">${escapeHtml(link.label)}</span>
            <span class="result-project">${escapeHtml(link.project)}</span>
          </div>
          <div class="result-bottom">
            <span class="result-badge">${createBadgeHTML(link.type)}</span>
            <span class="result-url" title="${escapeHtml(link.url)}">${truncateUrl(link.url)}</span>
          </div>
        </div>
        <span class="result-action"><kbd>↵</kbd></span>
      `;

            // Mouse hover selects
            li.addEventListener('mouseenter', () => {
                setSelected(index);
            });

            // Click opens
            li.addEventListener('click', () => {
                openSelected();
            });

            resultsList.appendChild(li);
        });
    }

    function showEmpty() {
        resultsList.innerHTML = '';
        noResults.hidden = true;
        emptyState.hidden = false;
        selectedIndex = -1;
    }

    function showNoResults(query) {
        resultsList.innerHTML = '';
        emptyState.hidden = true;
        noResults.hidden = false;
        noResultsText.textContent = `No matches for "${query}". Try a different keyword.`;
        selectedIndex = -1;
    }

    function updateStats() {
        const stats = getStats(allLinks);
        statsEl.textContent = `${stats.totalLinks} link${stats.totalLinks !== 1 ? 's' : ''} · ${stats.totalProjects} project${stats.totalProjects !== 1 ? 's' : ''}`;
    }

    // --- Selection ---
    function setSelected(index) {
        const items = resultsList.querySelectorAll('.result-item');
        if (items.length === 0) return;

        // Clamp
        if (index < 0) index = items.length - 1;
        if (index >= items.length) index = 0;

        // Deselect previous
        items.forEach(item => {
            item.classList.remove('selected');
            item.setAttribute('aria-selected', 'false');
        });

        // Select new
        selectedIndex = index;
        items[index].classList.add('selected');
        items[index].setAttribute('aria-selected', 'true');

        // Scroll into view
        items[index].scrollIntoView({ block: 'nearest' });
    }

    // --- Actions ---
    function openSelected() {
        if (selectedIndex < 0 || selectedIndex >= currentResults.length) return;
        const link = currentResults[selectedIndex];
        chrome.runtime.sendMessage({ action: 'openLink', url: link.url });
        window.close();
    }

    function copySelected() {
        if (selectedIndex < 0 || selectedIndex >= currentResults.length) return;
        const link = currentResults[selectedIndex];
        navigator.clipboard.writeText(link.url).then(() => {
            showToast('Copied!', 'success', 1500);
        }).catch(() => {
            showToast('Failed to copy', 'error', 1500);
        });
    }

    function openManager() {
        chrome.runtime.sendMessage({ action: 'openManager' });
        window.close();
    }

    // --- Help Modal ---
    function toggleHelp(show) {
        if (show === undefined) {
            show = helpModal.hidden;
        }
        helpModal.hidden = !show;
        if (show) {
            helpModal.classList.add('visible');
            helpModal.querySelector('.modal-close').focus();
        } else {
            helpModal.classList.remove('visible');
            searchInput.focus();
        }
    }

    // --- Keyboard Navigation ---
    document.addEventListener('keydown', (e) => {
        // Help modal open? Handle its keys
        if (!helpModal.hidden) {
            if (e.key === 'Escape' || e.key === '?') {
                e.preventDefault();
                toggleHelp(false);
            }
            return;
        }

        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                setSelected(selectedIndex + 1);
                break;

            case 'ArrowUp':
                e.preventDefault();
                setSelected(selectedIndex - 1);
                break;

            case 'Enter':
                e.preventDefault();
                if (e.ctrlKey || e.metaKey) {
                    copySelected();
                } else {
                    openSelected();
                }
                break;

            case 'Escape':
                e.preventDefault();
                window.close();
                break;

            case 'Tab':
                // Only intercept if not already on manage button
                if (document.activeElement !== manageBtn) {
                    e.preventDefault();
                    manageBtn.focus();
                }
                break;

            case ',':
                if (e.ctrlKey || e.metaKey) {
                    e.preventDefault();
                    openManager();
                }
                break;

            case '?':
                // Only trigger if not typing in search
                if (document.activeElement !== searchInput || searchInput.value === '') {
                    e.preventDefault();
                    toggleHelp(true);
                }
                break;
        }
    });

    // --- Event Bindings ---
    searchInput.addEventListener('input', () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(handleSearch, 50);
    });

    manageBtn.addEventListener('click', openManager);

    manageBtn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            openManager();
        }
        // Shift+Tab back to search
        if (e.key === 'Tab' && e.shiftKey) {
            e.preventDefault();
            searchInput.focus();
        }
    });

    helpBtn.addEventListener('click', () => toggleHelp(true));

    helpModal.querySelector('.modal-close').addEventListener('click', () => toggleHelp(false));

    // --- Utilities ---
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // --- Start ---
    document.addEventListener('DOMContentLoaded', init);
})();
