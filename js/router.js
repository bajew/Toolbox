/**
 * Developer Toolbox - Router
 * 
 * Simple client-side router for tool navigation
 */

import { getToolById, getActiveCategories } from './tool-registry.js';

/**
 * Router state
 */
const state = {
    currentTool: null,
    currentCategory: null,
    history: []
};

/**
 * Initialize router and handle hash changes
 */
export function initRouter() {
    window.addEventListener('hashchange', handleHashChange);
    handleHashChange(); // Handle initial hash
}

/**
 * Handle hash change event
 */
function handleHashChange() {
    const hash = window.location.hash.slice(1); // Remove #
    const route = parseRoute(hash);
    
    // Navigate to the parsed route
    navigateTo(route);
}

/**
 * Parse route from hash
 * @param {string} hash - URL hash
 * @returns {Object} Parsed route object
 */
function parseRoute(hash) {
    if (!hash || hash === '') {
        return { type: 'home' };
    }
    
    const parts = hash.split('/');
    
    if (parts[0] === 'tool' && parts[1]) {
        return { type: 'tool', toolId: parts[1] };
    }
    
    if (parts[0] === 'category' && parts[1]) {
        return { type: 'category', categoryId: parts[1] };
    }
    
    return { type: 'home' };
}

/**
 * Navigate to a route
 * @param {Object} route - Route object
 */
export function navigateTo(route) {
    const previousTool = state.currentTool;
    const previousCategory = state.currentCategory;
    
    if (route.type === 'home') {
        state.currentTool = null;
        state.currentCategory = null;
        renderDashboard();
    } else if (route.type === 'tool') {
        const tool = getToolById(route.toolId);
        if (tool) {
            state.currentTool = route.toolId;
            state.currentCategory = tool.category;
            renderTool(tool);
        } else {
            state.currentTool = null;
            state.currentCategory = null;
            renderDashboard();
        }
    } else if (route.type === 'category') {
        state.currentTool = null;
        state.currentCategory = route.categoryId;
        renderDashboard(route.categoryId);
    }
    
    // Save to history if different
    if (previousTool !== state.currentTool || previousCategory !== state.currentCategory) {
        state.history.push({
            tool: state.currentTool,
            category: state.currentCategory
        });
    }
    
    // Update theme in localStorage
    saveLastUsedTool();
}

/**
 * Save last used tool to localStorage
 */
function saveLastUsedTool() {
    if (state.currentTool) {
        localStorage.setItem('lastTool', state.currentTool);
    }
}

/**
 * Get last used tool from localStorage
 * @returns {string|null} Last tool ID or null
 */
export function getLastUsedTool() {
    return localStorage.getItem('lastTool') || null;
}

/**
 * Render the dashboard (tool list)
 * @param {string|null} activeCategory - Filter by category or null for all
 */
export function renderDashboard(activeCategory = null) {
    const container = document.getElementById('main-content');
    if (!container) return;
    
    const categories = activeCategory 
        ? getActiveCategories().filter(c => c.id === activeCategory)
        : getActiveCategories();
    
    let html = '<div class="dashboard">';
    
    categories.forEach(category => {
        html += `
            <section class="category-section" aria-labelledby="${category.id}-heading">
                <h2 id="${category.id}-heading" class="category-title">
                    ${getCategoryIcon(category.icon)} ${category.name}
                </h2>
                <div class="tool-grid">
        `;
        
        category.tools.forEach(tool => {
            html += `
                <a href="#tool/${tool.id}" class="tool-card" data-tool-id="${tool.id}">
                    <div class="tool-icon">${getToolIcon(tool.icon)}</div>
                    <h3 class="tool-name">${tool.name}</h3>
                    <p class="tool-description">${tool.description}</p>
                </a>
            `;
        });
        
        html += `
                </div>
            </section>
        `;
    });
    
    html += '</div>';
    container.innerHTML = html;
    document.title = 'Developer Toolbox';
}

/**
 * Render a specific tool
 * @param {Object} tool - Tool definition
 */
export function renderTool(tool) {
    const container = document.getElementById('main-content');
    if (!container) return;
    
    container.innerHTML = `
        <div class="tool-view" data-tool="${tool.id}">
            <nav class="breadcrumb">
                <a href="#" class="breadcrumb-item">Dashboard</a>
                <span class="breadcrumb-separator">/</span>
                <span class="breadcrumb-current">${tool.name}</span>
            </nav>
            <header class="tool-header">
                <h1>${getToolIcon(tool.icon)} ${tool.name}</h1>
                <p class="tool-description">${tool.description}</p>
            </header>
            <div id="tool-container" class="tool-container">
                <!-- Tool component will be mounted here -->
                <p class="tool-placeholder">Tool: ${tool.name} (Not yet implemented)</p>
            </div>
        </div>
    `;
    
    document.title = `${tool.name} - Developer Toolbox`;
    
    // Dispatch custom event for tool initialization
    container.dispatchEvent(new CustomEvent('tool-mounted', { 
        detail: { toolId: tool.id, component: tool.component } 
    }));
}

/**
 * Get SVG icon for category
 * @param {string} iconName - Icon name
 * @returns {string} SVG HTML
 */
function getCategoryIcon(iconName) {
    return getIconSvg(iconName, 'category-icon');
}

/**
 * Get SVG icon for tool
 * @param {string} iconName - Icon name
 * @returns {string} SVG HTML
 */
function getToolIcon(iconName) {
    return getIconSvg(iconName, 'tool-icon');
}

/**
 * Get SVG icon by name
 * @param {string} name - Icon name
 * @param {string} className - CSS class
 * @returns {string} SVG HTML
 */
function getIconSvg(name, className) {
    const icons = {
        format: `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="currentColor" d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/>
        </svg>`,
        data: `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="currentColor" d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14zM7 10h2v7H7zm4-3h2v10h-2zm4 6h2v4h-2z"/>
        </svg>`,
        convert: `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="currentColor" d="M11 8l-6 6 6 6v-4h6v-4h-6v-4zm7-4H4v2h14V4zm0 5H4v2h14v-2zm0 5H4v2h14v-2z"/>
        </svg>`,
        json: `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="currentColor" d="M4 4h16v16H4V4zm2 2v12h12V6H6zm2 2h2v8H8V8zm4 0h2v8h-2V8z"/>
            <path fill="currentColor" d="M7 9l1 2 1-2h1l-1.5 2.5L9 14h-1l-1.5-2.5L6 9h1z"/>
            <path fill="currentColor" d="M13 9l1 2 1-2h1l-1.5 2.5L15 14h-1l-1.5-2.5L12 9h1z"/>
        </svg>`,
        xml: `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="currentColor" d="M4 4h16v16H4V4zm2 2v12h12V6H6zm2 2h2v2H8V8zm4 0h2v2h-2V8zm-4 4h2v2H8v-2zm4 0h2v2h-2v-2z"/>
        </svg>`,
        sql: `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="currentColor" d="M12 2C6.48 2 2 4.02 2 6.56S6.48 11 12 11s10-2.94 10-4.44S17.52 2 12 2zm0 6c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm6 7c0-2.54-4.48-4.56-10-4.56S2 12.46 2 15v5c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2v-5z"/>
        </svg>`,
        csv: `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="currentColor" d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 14H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/>
        </svg>`,
        timestamp: `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="currentColor" d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/>
        </svg>`,
        back: `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="currentColor" d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/>
        </svg>`,
        theme: `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="currentColor" d="M12 3c-4.97 0-9 4.03-9 9s4.03 9 9 9 9-4.03 9-9c0-.88-.14-1.73-.38-2.53-.73 4.14-4.33 7.35-8.62 7.35-1.78 0-3.44-.53-4.82-1.44.27 3.55 3.23 6.37 6.91 6.37 3.86 0 7-3.14 7-7 0-3.86-3.14-7-7-7zM12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"/>
        </svg>`,
        search: `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="currentColor" d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
        </svg>`
    };
    
    return icons[name] || icons.format;
}

/**
 * Get current tool ID
 * @returns {string|null} Current tool ID or null
 */
export function getCurrentTool() {
    return state.currentTool;
}

/**
 * Get current category ID
 * @returns {string|null} Current category ID or null
 */
export function getCurrentCategory() {
    return state.currentCategory;
}
