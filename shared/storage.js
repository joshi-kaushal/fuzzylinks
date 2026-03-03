/**
 * Fuzzylinks — Storage Utilities
 * Wraps chrome.storage.local for link CRUD operations.
 */

/**
 * Get all saved links.
 * @returns {Promise<Array>}
 */
async function getLinks() {
    const result = await chrome.storage.local.get(STORAGE_KEY);
    return result[STORAGE_KEY] || [];
}

/**
 * Save a new link. Rejects if URL already exists.
 * @param {Object} linkData - Link fields (project, label, url, type, tags, description)
 * @returns {Promise<Object>} The saved link with id and createdAt
 */
async function saveLink(linkData) {
    const links = await getLinks();

    // Duplicate URL check
    const duplicate = links.find(l => l.url === linkData.url);
    if (duplicate) {
        throw new Error(`URL already exists under "${duplicate.label}" in project "${duplicate.project}"`);
    }

    const link = {
        ...linkData,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString()
    };

    links.push(link);
    await chrome.storage.local.set({ [STORAGE_KEY]: links });
    return link;
}

/**
 * Update an existing link in-place. Preserves id and createdAt.
 * @param {Object} updatedLink - Must include id
 * @returns {Promise<Object>} The updated link
 */
async function updateLink(updatedLink) {
    const links = await getLinks();

    // Duplicate URL check (exclude self)
    const duplicate = links.find(l => l.url === updatedLink.url && l.id !== updatedLink.id);
    if (duplicate) {
        throw new Error(`URL already exists under "${duplicate.label}" in project "${duplicate.project}"`);
    }

    const index = links.findIndex(l => l.id === updatedLink.id);
    if (index === -1) throw new Error('Link not found');

    // Preserve original id and createdAt
    links[index] = {
        ...links[index],
        project: updatedLink.project,
        label: updatedLink.label,
        url: updatedLink.url,
        type: updatedLink.type,
        tags: updatedLink.tags,
        description: updatedLink.description
    };

    await chrome.storage.local.set({ [STORAGE_KEY]: links });
    return links[index];
}

/**
 * Delete a link by ID.
 * @param {string} id
 * @returns {Promise<void>}
 */
async function deleteLink(id) {
    const links = await getLinks();
    const filtered = links.filter(l => l.id !== id);
    await chrome.storage.local.set({ [STORAGE_KEY]: filtered });
}

/**
 * Get aggregate stats for the footer.
 * @param {Array} links
 * @returns {{ totalLinks: number, totalProjects: number }}
 */
function getStats(links) {
    const projects = new Set(links.map(l => l.project));
    return { totalLinks: links.length, totalProjects: projects.size };
}

/**
 * Get sorted unique project names for datalist autocomplete.
 * @param {Array} links
 * @returns {string[]}
 */
function getProjectNames(links) {
    return [...new Set(links.map(l => l.project))].sort();
}
