/**
 * Fuzzylinks — Link Manager Logic
 * Full CRUD operations, grouped table rendering, filter, keyboard shortcuts.
 */

(function () {
    'use strict';

    // --- DOM References ---
    const form = document.getElementById('link-form');
    const fieldProject = document.getElementById('field-project');
    const fieldLabel = document.getElementById('field-label');
    const fieldUrl = document.getElementById('field-url');
    const fieldType = document.getElementById('field-type');
    const fieldTags = document.getElementById('field-tags');
    const fieldDescription = document.getElementById('field-description');
    const projectDatalist = document.getElementById('project-datalist');
    const submitBtn = document.getElementById('submit-btn');
    const submitText = document.getElementById('submit-text');
    const submitIcon = document.getElementById('submit-icon');
    const formTitleText = document.getElementById('form-title-text');
    const formIcon = document.getElementById('form-icon');
    const formCancelBtn = document.getElementById('form-cancel-btn');
    const formHint = document.getElementById('form-hint');
    const filterInput = document.getElementById('filter-input');
    const tableContainer = document.getElementById('table-container');
    const tableEmpty = document.getElementById('table-empty');
    const filterEmpty = document.getElementById('filter-empty');
    const linkCountBadge = document.getElementById('link-count-badge');
    const helpModal = document.getElementById('help-modal');
    const helpModalClose = document.getElementById('help-modal-close');
    const shortcutHelpBtn = document.getElementById('shortcut-help-btn');

    // --- State ---
    let allLinks = [];
    let editingId = null; // Currently editing link's ID

    // --- Initialization ---
    async function init() {
        populateTypeSelect();
        allLinks = await getLinks();
        renderTable();
        updateDatalist();
        updateLinkCount();
    }

    function populateTypeSelect() {
        LINK_TYPES.forEach(type => {
            const badge = TYPE_BADGES[type];
            const option = document.createElement('option');
            option.value = type;
            option.textContent = badge.label;
            fieldType.appendChild(option);
        });
        fieldType.value = '';
    }

    function updateDatalist() {
        projectDatalist.innerHTML = '';
        getProjectNames(allLinks).forEach(name => {
            const option = document.createElement('option');
            option.value = name;
            projectDatalist.appendChild(option);
        });
    }

    function updateLinkCount() {
        linkCountBadge.textContent = allLinks.length;
    }

    // --- Form Handling ---
    function getFormData() {
        const tags = fieldTags.value
            .split(',')
            .map(t => t.trim())
            .filter(Boolean);

        return {
            project: fieldProject.value.trim(),
            label: fieldLabel.value.trim(),
            url: fieldUrl.value.trim(),
            type: fieldType.value,
            tags,
            description: fieldDescription.value.trim()
        };
    }

    function validateForm() {
        let valid = true;

        // Project
        if (!fieldProject.value.trim()) {
            showFieldError('project', 'Project name is required');
            valid = false;
        } else {
            clearFieldError('project');
        }

        // Label
        if (!fieldLabel.value.trim()) {
            showFieldError('label', 'Label is required');
            valid = false;
        } else {
            clearFieldError('label');
        }

        // URL
        const urlValue = fieldUrl.value.trim();
        if (!urlValue) {
            showFieldError('url', 'URL is required');
            valid = false;
        } else {
            try {
                new URL(urlValue);
                clearFieldError('url');
            } catch {
                showFieldError('url', 'Enter a valid URL (must start with http:// or https://)');
                valid = false;
            }
        }

        // Type
        if (!fieldType.value) {
            fieldType.classList.add('input-error');
            valid = false;
        } else {
            fieldType.classList.remove('input-error');
        }

        return valid;
    }

    function showFieldError(field, message) {
        const input = document.getElementById(`field-${field}`);
        const error = document.getElementById(`error-${field}`);
        input.classList.add('input-error');
        if (error) {
            error.textContent = message;
            error.classList.add('visible');
        }
    }

    function clearFieldError(field) {
        const input = document.getElementById(`field-${field}`);
        const error = document.getElementById(`error-${field}`);
        input.classList.remove('input-error');
        if (error) error.classList.remove('visible');
    }

    function clearAllErrors() {
        ['project', 'label', 'url'].forEach(clearFieldError);
        fieldType.classList.remove('input-error');
    }

    function clearForm() {
        form.reset();
        fieldType.value = '';
        clearAllErrors();
        exitEditMode();
    }

    function enterEditMode(link) {
        editingId = link.id;
        fieldProject.value = link.project;
        fieldLabel.value = link.label;
        fieldUrl.value = link.url;
        fieldType.value = link.type;
        fieldTags.value = link.tags ? link.tags.join(', ') : '';
        fieldDescription.value = link.description || '';

        formTitleText.textContent = 'Edit Link';
        formIcon.className = 'fa-solid fa-pen-to-square';
        submitText.textContent = 'Update Link';
        submitIcon.className = 'fa-solid fa-check';
        submitBtn.classList.remove('btn-primary');
        submitBtn.classList.add('btn-secondary');
        formCancelBtn.hidden = false;
        formHint.innerHTML = 'Press <kbd>Enter</kbd> to update · <kbd>Escape</kbd> to cancel';

        fieldProject.focus();
        form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function exitEditMode() {
        editingId = null;
        formTitleText.textContent = 'Add New Link';
        formIcon.className = 'fa-solid fa-plus-circle';
        submitText.textContent = 'Add Link';
        submitIcon.className = 'fa-solid fa-plus';
        submitBtn.classList.add('btn-primary');
        submitBtn.classList.remove('btn-secondary');
        formCancelBtn.hidden = true;
        formHint.innerHTML = 'Press <kbd>Enter</kbd> to save · <kbd>Escape</kbd> to clear';
    }

    async function handleSubmit(e) {
        e.preventDefault();
        if (!validateForm()) return;

        const data = getFormData();

        try {
            if (editingId) {
                await updateLink({ ...data, id: editingId });
                showToast('✓ Link updated', 'success');
            } else {
                await saveLink(data);
                showToast('✓ Link saved', 'success');
            }

            allLinks = await getLinks();
            renderTable();
            updateDatalist();
            updateLinkCount();
            clearForm();
            fieldProject.focus();
        } catch (err) {
            showToast(err.message, 'error', 4000);
        }
    }

    // --- Table Rendering ---
    function renderTable() {
        const filterQuery = filterInput.value.trim().toLowerCase();
        let links = allLinks;

        // Reset empty states upfront
        tableEmpty.hidden = true;
        filterEmpty.hidden = true;
        tableContainer.innerHTML = '';

        // Apply filter
        if (filterQuery) {
            links = links.filter(link =>
                link.project.toLowerCase().includes(filterQuery) ||
                link.type.toLowerCase().includes(filterQuery) ||
                link.label.toLowerCase().includes(filterQuery) ||
                (link.tags && link.tags.some(t => t.toLowerCase().includes(filterQuery))) ||
                (link.description && link.description.toLowerCase().includes(filterQuery))
            );
        }

        // Group by project
        const groups = {};
        links.forEach(link => {
            if (!groups[link.project]) {
                groups[link.project] = [];
            }
            groups[link.project].push(link);
        });

        const projectNames = Object.keys(groups).sort();

        // Handle empty states
        if (allLinks.length === 0) {
            tableEmpty.hidden = false;
            return;
        }

        if (projectNames.length === 0 && filterQuery) {
            filterEmpty.hidden = false;
            return;
        }

        // Render groups
        projectNames.forEach(project => {
            const group = document.createElement('div');
            group.className = 'project-group';

            const links = groups[project];
            const header = document.createElement('button');
            header.className = 'project-header';
            header.setAttribute('aria-expanded', 'true');
            header.setAttribute('aria-controls', `project-${sanitizeId(project)}`);
            header.innerHTML = `
        <i class="fa-solid fa-chevron-down chevron" aria-hidden="true"></i>
        <i class="fa-solid fa-folder-open" aria-hidden="true" style="color:var(--color-secondary);font-size:14px"></i>
        ${escapeHtml(project)}
        <span class="project-count">(${links.length})</span>
      `;

            const linksContainer = document.createElement('div');
            linksContainer.className = 'project-links';
            linksContainer.id = `project-${sanitizeId(project)}`;

            // Toggle collapse
            header.addEventListener('click', () => {
                const expanded = header.getAttribute('aria-expanded') === 'true';
                header.setAttribute('aria-expanded', !expanded);
                if (expanded) {
                    linksContainer.classList.add('collapsed');
                } else {
                    linksContainer.classList.remove('collapsed');
                }
            });

            header.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    header.click();
                }
            });

            // Render link rows
            links.forEach(link => {
                const row = createLinkRow(link);
                linksContainer.appendChild(row);
            });

            group.appendChild(header);
            group.appendChild(linksContainer);
            tableContainer.appendChild(group);
        });
    }

    function createLinkRow(link) {
        const row = document.createElement('div');
        row.className = 'link-row';
        row.dataset.id = link.id;

        const tagsHtml = link.tags && link.tags.length
            ? link.tags.map(t => `<span class="tag-pill">${escapeHtml(t)}</span>`).join('')
            : '<span style="color:var(--color-text-tertiary);font-size:12px">—</span>';

        row.innerHTML = `
      <span class="link-label" title="${escapeHtml(link.label)}">${escapeHtml(link.label)}</span>
      <span class="link-badge">${createBadgeHTML(link.type)}</span>
      <a class="link-url" href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(link.url)}">
        ${truncateUrl(link.url, 40)}
      </a>
      <span class="link-tags">${tagsHtml}</span>
      <span class="link-actions">
        <button class="btn btn-ghost btn-icon edit-btn" title="Edit" aria-label="Edit ${escapeHtml(link.label)}">
          <i class="fa-solid fa-pen" aria-hidden="true"></i>
        </button>
        <button class="btn btn-ghost btn-icon delete-btn" title="Delete" aria-label="Delete ${escapeHtml(link.label)}">
          <i class="fa-solid fa-trash" aria-hidden="true"></i>
        </button>
      </span>
    `;

        // Edit button
        row.querySelector('.edit-btn').addEventListener('click', () => {
            enterEditMode(link);
        });

        // Delete button
        row.querySelector('.delete-btn').addEventListener('click', () => {
            showDeleteConfirm(row, link);
        });

        return row;
    }

    // --- Delete Confirmation ---
    function showDeleteConfirm(row, link) {
        // Remove any existing confirmations
        document.querySelectorAll('.delete-confirm').forEach(el => el.remove());

        const confirm = document.createElement('div');
        confirm.className = 'delete-confirm';
        confirm.setAttribute('role', 'alertdialog');
        confirm.setAttribute('aria-label', `Delete ${link.label}?`);

        confirm.innerHTML = `
      <span>Delete "<strong>${escapeHtml(link.label)}</strong>"?</span>
      <button class="btn btn-danger btn-sm confirm-delete-btn">Confirm</button>
      <button class="btn btn-ghost btn-sm cancel-delete-btn">Cancel</button>
    `;

        const confirmBtn = confirm.querySelector('.confirm-delete-btn');
        const cancelBtn = confirm.querySelector('.cancel-delete-btn');

        confirmBtn.addEventListener('click', async () => {
            await deleteLink(link.id);
            allLinks = await getLinks();
            renderTable();
            updateDatalist();
            updateLinkCount();
            showToast('Link deleted', 'info');
        });

        cancelBtn.addEventListener('click', () => {
            confirm.remove();
        });

        // Focus trap + keyboard
        confirm.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                confirm.remove();
                row.querySelector('.delete-btn').focus();
            }
            // Tab trap between confirm and cancel
            if (e.key === 'Tab') {
                const focused = document.activeElement;
                if (e.shiftKey && focused === confirmBtn) {
                    e.preventDefault();
                    cancelBtn.focus();
                } else if (!e.shiftKey && focused === cancelBtn) {
                    e.preventDefault();
                    confirmBtn.focus();
                }
            }
        });

        row.after(confirm);
        confirmBtn.focus();
    }

    // --- Filter ---
    filterInput.addEventListener('input', () => {
        renderTable();
    });

    // --- URL validation on blur ---
    fieldUrl.addEventListener('blur', () => {
        const val = fieldUrl.value.trim();
        if (val) {
            try {
                new URL(val);
                clearFieldError('url');
            } catch {
                showFieldError('url', 'Enter a valid URL (must start with http:// or https://)');
            }
        }
    });

    // --- Help Modal ---
    function toggleHelp(show) {
        if (show === undefined) show = helpModal.hidden;
        helpModal.hidden = !show;
        if (show) {
            helpModal.classList.add('visible');
            helpModalClose.focus();
        } else {
            helpModal.classList.remove('visible');
        }
    }

    shortcutHelpBtn.addEventListener('click', () => toggleHelp(true));
    helpModalClose.addEventListener('click', () => toggleHelp(false));
    helpModal.addEventListener('click', (e) => {
        if (e.target === helpModal) toggleHelp(false);
    });

    // --- Form Events ---
    form.addEventListener('submit', handleSubmit);
    formCancelBtn.addEventListener('click', () => {
        clearForm();
        fieldProject.focus();
    });

    // --- Global Keyboard Shortcuts ---
    document.addEventListener('keydown', (e) => {
        // Help modal open?
        if (!helpModal.hidden) {
            if (e.key === 'Escape' || e.key === '?') {
                e.preventDefault();
                toggleHelp(false);
            }
            return;
        }

        const isInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName);

        // Alt+N — Focus add form
        if (e.altKey && e.key === 'n') {
            e.preventDefault();
            clearForm();
            fieldProject.focus();
            form.scrollIntoView({ behavior: 'smooth', block: 'start' });
            return;
        }

        // Ctrl+F — Focus filter
        if (e.ctrlKey && e.key === 'f') {
            e.preventDefault();
            filterInput.focus();
            filterInput.select();
            return;
        }

        // Escape — context-dependent
        if (e.key === 'Escape') {
            if (document.activeElement === filterInput && filterInput.value) {
                e.preventDefault();
                filterInput.value = '';
                renderTable();
            } else if (editingId) {
                e.preventDefault();
                clearForm();
                fieldProject.focus();
            } else if (isInput) {
                e.preventDefault();
                clearForm();
            }
            return;
        }

        // ? — Show help (only when not typing)
        if (e.key === '?' && !isInput) {
            e.preventDefault();
            toggleHelp(true);
            return;
        }

        // Enter in form fields — submit
        if (e.key === 'Enter' && isInput && document.activeElement.closest('#link-form')) {
            e.preventDefault();
            handleSubmit(e);
            return;
        }
    });

    // --- Utilities ---
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    function sanitizeId(str) {
        return str.replace(/[^a-zA-Z0-9-_]/g, '-');
    }

    // --- Start ---
    document.addEventListener('DOMContentLoaded', init);
})();
