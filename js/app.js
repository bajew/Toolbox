/**
 * Developer Toolbox - Main Application Entry Point
 * 
 * A modular collection of developer utilities hosted as a static GitHub Pages PWA.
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
    const toolCards = document.querySelectorAll('.tool-card');
    
    toolCards.forEach(card => {
        const name = card.querySelector('.tool-name')?.textContent.toLowerCase() || '';
        const description = card.querySelector('.tool-description')?.textContent.toLowerCase() || '';
        
        if (query === '' || name.includes(query) || description.includes(query)) {
            card.style.display = '';
        } else {
            card.style.display = 'none';
        }
    });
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
 */
document.addEventListener('DOMContentLoaded', () => {
    console.log('Developer Toolbox initialized');
    
    registerServiceWorker();
    initTheme();
    initNavigation();
    Router.initRouter();
    
    // Check for last used tool and navigate if on home
    const lastTool = Router.getLastUsedTool();
    if (lastTool && !window.location.hash) {
        setTimeout(() => {
            Router.navigateTo({ type: 'tool', toolId: lastTool });
        }, 100);
    }
});
