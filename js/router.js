/**
 * Developer Toolbox - Router
 * 
 * Simple client-side router for tool navigation
 */

const Router = (() => {
    /**
     * Router state
     */
    const state = {
        currentTool: null,
        currentCategory: null,
        history: [],
        isNavigating: false  // Prevent hashchange loop
    };

    /**
     * Parse route from hash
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
     */
    function navigateTo(route) {
        const previousTool = state.currentTool;
        const previousCategory = state.currentCategory;
        
        // Set flag to prevent hashchange loop
        state.isNavigating = true;
        
        if (route.type === 'home') {
            state.currentTool = null;
            state.currentCategory = null;
            // Clear hash to show dashboard
            if (window.location.hash !== '') {
                window.location.hash = '';
            }
            renderDashboard();
        } else if (route.type === 'tool') {
            const tool = TOOL_REGISTRY.getToolById(route.toolId);
            if (tool) {
                state.currentTool = route.toolId;
                state.currentCategory = tool.category;
                // Update hash to reflect tool
                if (window.location.hash !== '#tool/' + route.toolId) {
                    window.location.hash = 'tool/' + route.toolId;
                }
                renderTool(tool);
            } else {
                state.currentTool = null;
                state.currentCategory = null;
                if (window.location.hash !== '') {
                    window.location.hash = '';
                }
                renderDashboard();
            }
        } else if (route.type === 'category') {
            state.currentTool = null;
            state.currentCategory = route.categoryId;
            // Update hash for category
            if (window.location.hash !== '#category/' + route.categoryId) {
                window.location.hash = 'category/' + route.categoryId;
            }
            renderDashboard(route.categoryId);
        }
        
        // Save to history if different
        if (previousTool !== state.currentTool || previousCategory !== state.currentCategory) {
            state.history.push({
                tool: state.currentTool,
                category: state.currentCategory
            });
        }
        
        // Save last used tool
        if (state.currentTool) {
            localStorage.setItem('lastTool', state.currentTool);
        }
        
        // Clear flag after a short delay
        setTimeout(() => { state.isNavigating = false; }, 10);
    }

    /**
     * Handle hash change event
     */
    function handleHashChange() {
        const hash = window.location.hash.slice(1);
        const route = parseRoute(hash);
        navigateTo(route);
    }

    /**
     * Get SVG icon by name
     */
    function getIconSvg(name, className) {
        const icons = {
            format: `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>`,
            data: `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14zM7 10h2v7H7zm4-3h2v10h-2zm4 6h2v4h-2z"/></svg>`,
            convert: `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M2 7h14v2H2zm16 0h4v2h-4zM2 15h14v2H2zm16 0h4v2h-4zM6 8l3 3-3 3V8zm12 0l-3 3 3 3V8zM6 16l3 3-3 3v-6zm12 0l-3 3 3 3v-6z"/></svg>`,
            json: `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.5" d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z"/><text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" font-family="monospace" font-size="10" font-weight="bold" fill="currentColor">{ }</text></svg>`,
            xml: `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.5" d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z"/><text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" font-family="monospace" font-size="10" font-weight="bold" fill="currentColor">&lt;/&gt;</text></svg>`,
            sql: `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.5" d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z"/><text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" font-family="monospace" font-size="10" font-weight="bold" fill="currentColor">SQL</text></svg>`,
            csv: `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 3h18v18H3V3zm2 2v14h14V5H5zm2 2h4v2H7V7zm0 3h4v2H7v-2zm0 3h4v2H7v-2zm6-6h4v2h-4V7zm0 3h4v2h-4v-2zm0 3h4v2h-4v-2z"/></svg>`,
            timestamp: `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/></svg>`,
            back: `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>`,
            search: `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>`
        };
        
        return icons[name] || icons.format;
    }

    /**
     * Render the dashboard (tool list)
     */
    function renderDashboard(activeCategory = null) {
        const container = document.getElementById('main-content');
        if (!container) return;
        
        const categories = activeCategory 
            ? TOOL_REGISTRY.getActiveCategories().filter(c => c.id === activeCategory)
            : TOOL_REGISTRY.getActiveCategories();
        
        let html = '<div class="dashboard">';
        
        categories.forEach(category => {
            html += `
                <section class="category-section" aria-labelledby="${category.id}-heading">
                    <h2 id="${category.id}-heading" class="category-title">
                        ${getIconSvg(category.icon, 'category-icon')} ${category.name}
                    </h2>
                    <div class="tool-grid">
            `;
            
            TOOL_REGISTRY.getToolsByCategory(category.id).forEach(tool => {
                html += `
                    <a href="#tool/${tool.id}" class="tool-card" data-tool-id="${tool.id}">
                        <div class="tool-icon">${getIconSvg(tool.icon, 'tool-icon')}</div>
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
        
        // Reset header title
        const headerTitle = document.querySelector('.header-title span');
        if (headerTitle) {
            headerTitle.textContent = 'Developer Toolbox';
        }
    }

    /**
     * Render a specific tool
     */
    function renderTool(tool) {
        const container = document.getElementById('main-content');
        if (!container) return;
        
        container.innerHTML = `
            <div class="tool-view" data-tool="${tool.id}">
                <nav class="breadcrumb">
                    <button class="breadcrumb-item" onclick="Router.navigateTo({ type: 'home' })">Dashboard</button>
                    <span class="breadcrumb-separator">/</span>
                    <span class="breadcrumb-current">${tool.name}</span>
                </nav>
                <div id="tool-container" class="tool-container">
                    <!-- Tool component will be mounted here -->
                </div>
            </div>
        `;
        
        document.title = `${tool.name} - Developer Toolbox`;
        
        // Set header title
        const headerTitle = document.querySelector('.header-title span');
        if (headerTitle) {
            headerTitle.textContent = tool.name;
        }
        
        // Dispatch custom event for tool initialization
        setTimeout(() => {
            window.dispatchEvent(new CustomEvent('tool-mounted', { 
                detail: { toolId: tool.id, component: tool.component }
            }));
        }, 0);
    }

    /**
     * Get last used tool from localStorage
     */
    function getLastUsedTool() {
        return localStorage.getItem('lastTool') || null;
    }

    /**
     * Get current tool ID
     */
    function getCurrentTool() {
        return state.currentTool;
    }

    /**
     * Get current category ID
     */
    function getCurrentCategory() {
        return state.currentCategory;
    }

    /**
     * Initialize router
     */
    function initRouter() {
        window.addEventListener('hashchange', handleHashChange);
        handleHashChange();
    }

    return {
        initRouter,
        renderDashboard,
        renderTool,
        navigateTo,
        getLastUsedTool,
        getCurrentTool,
        getCurrentCategory
    };
})();
