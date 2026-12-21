/**
 * Developer Toolbox - Main Application Entry Point
 * 
 * A modular collection of developer utilities hosted as a static GitHub Pages PWA.
 * 
 * Architecture:
 * - js/tools/     : Business logic (parsing, formatting, conversion)
 * - js/ui/        : UI initialization for each tool
 * - js/*.js       : Core functionality (this file, router, icons, formatter-base)
 */

/**
 * Initialize theme from localStorage or system preference
 */
function initTheme() {
    const savedTheme = localStorage.getItem('theme');
    
    if (savedTheme) {
        document.documentElement.setAttribute('data-theme', savedTheme);
        updateThemeButton(savedTheme);
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        document.documentElement.setAttribute('data-theme', 'dark');
        updateThemeButton('dark');
    } else {
        updateThemeButton('light');
    }
}

/**
 * Update theme button state
 */
function updateThemeButton(theme) {
    const button = document.getElementById('theme-toggle');
    if (button) {
        button.setAttribute('data-theme', theme);
        button.setAttribute('aria-pressed', theme === 'dark');
        const themeText = button.querySelector('#theme-text');
        if (themeText) {
            themeText.textContent = theme === 'dark' ? 'Light' : 'Dark';
        }
    }
}

/**
 * Toggle theme between light and dark
 */
function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeButton(newTheme);
}

/**
 * Initialize navigation components
 */
function initNavigation() {
    // Theme toggle
    const themeButton = document.getElementById('theme-toggle');
    if (themeButton) {
        themeButton.addEventListener('click', toggleTheme);
    }
    
    // Header title click - navigate to dashboard
    const headerTitle = document.querySelector('.dts-header-title');
    if (headerTitle) {
        headerTitle.addEventListener('click', () => {
            Router.navigateTo({ type: 'home' });
        });
    }
    
    // Search functionality
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.addEventListener('input', handleSearch);
    }
}

/**
 * Handle search input
 */
function handleSearch(e) {
    const query = e.target.value.toLowerCase().trim();
    const toolCards = document.querySelectorAll('.dts-tool-card');
    
    toolCards.forEach(card => {
        const name = card.querySelector('.dts-tool-name')?.textContent.toLowerCase() || '';
        const description = card.querySelector('.dts-tool-description')?.textContent.toLowerCase() || '';
        
        if (query === '' || name.includes(query) || description.includes(query)) {
            card.style.display = '';
        } else {
            card.style.display = 'none';
        }
    });
}

/**
 * Tool component registry
 * Maps tool IDs to their UI initialization functions
 */
const TOOL_COMPONENTS = {
    'json-formatter': initJsonFormatter,
    'xml-formatter': initXmlFormatter,
    'sql-formatter': initSqlFormatter,
    'timestamp-converter': initTimestampConverter,
    'csv-viewer': initCsvViewer
};

/**
 * Initialize tool components when mounted
 * Listens for tool-mounted events from the router
 */
window.addEventListener('tool-mounted', (e) => {
    const { toolId, component } = e.detail;
    const initFn = TOOL_COMPONENTS[component];
    
    if (initFn) {
        initFn();
    }
});

/**
 * Load version from Service Worker and display it
 */
function loadAppVersion() {
    const versionElement = document.getElementById('app-version');
    if (!versionElement) return;
    
    // Default version if SW is not available
    versionElement.textContent = 'v1.0.0';
    
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.ready.then(function(registration) {
            // Fetch the service worker file to get the version
            fetch('./service-worker.js')
                .then(response => response.text())
                .then(text => {
                    // Extract version from CACHE_CONFIG
                    const versionMatch = text.match(/version:\s*['"]([^'"]+)['"]/);
                    if (versionMatch && versionMatch[1]) {
                        versionElement.textContent = 'v' + versionMatch[1];
                        console.log('[App] Version loaded:', versionElement.textContent);
                    }
                })
                .catch(error => {
                    console.warn('[App] Could not load version from SW:', error);
                });
        }).catch(error => {
            console.warn('[App] Service Worker not ready:', error);
        });
    }
}

/**
 * Register Service Worker for PWA functionality
 */
function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
        console.log('Service Worker supported');
        
        navigator.serviceWorker.register('./service-worker.js')
            .then(function(registration) {
                console.log('[SW] Registration successful:', registration.scope);
                
                // Check for updates periodically
                registration.addEventListener('updatefound', function() {
                    console.log('[SW] Update found, installing new version');
                });
            })
            .catch(function(error) {
                console.error('[SW] Registration failed:', error);
            });
        
        // Check for updates on visibility change
        document.addEventListener('visibilitychange', function() {
            if ('serviceWorker' in navigator && document.visibilityState === 'visible') {
                navigator.serviceWorker.ready.then(function(registration) {
                    registration.update();
                });
            }
        });
    } else {
        console.log('Service Worker not supported');
    }
}

/**
 * Application initialization
 * Runs when DOM is fully loaded
 */
document.addEventListener('DOMContentLoaded', () => {
    console.log('Developer Toolbox initialized');
    
    registerServiceWorker();
    loadAppVersion();
    initTheme();
    initNavigation();
    Router.initRouter();
});
