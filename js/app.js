/**
 * Developer Toolbox - Main Application Entry Point
 * 
 * A modular collection of developer utilities hosted as a static GitHub Pages PWA.
 */

import { initRouter, renderDashboard, getLastUsedTool, navigateTo } from './router.js';
import { getActiveCategories } from './tool-registry.js';

/**
 * Application initialization
 */
document.addEventListener('DOMContentLoaded', () => {
    console.log('Developer Toolbox initialized');
    initTheme();
    initNavigation();
    initRouter();
    
    // Check for last used tool and navigate if on home
    const lastTool = getLastUsedTool();
    if (lastTool && !window.location.hash) {
        // Small delay to ensure DOM is ready
        setTimeout(() => {
            navigateTo({ type: 'tool', toolId: lastTool });
        }, 100);
    }
});

/**
 * Initialize theme from localStorage or system preference
 */
function initTheme() {
    const savedTheme = localStorage.getItem('theme');
    console.log('Initializing theme, saved:', savedTheme);
    
    if (savedTheme) {
        document.documentElement.setAttribute('data-theme', savedTheme);
        updateThemeButton(savedTheme);
        console.log('Loaded saved theme:', savedTheme);
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        document.documentElement.setAttribute('data-theme', 'dark');
        updateThemeButton('dark');
        console.log('Using system dark theme');
    } else {
        updateThemeButton('light');
        console.log('Using light theme (default)');
    }
}

/**
 * Update theme button state
 * @param {string} theme - Current theme
 */
function updateThemeButton(theme) {
    const button = document.getElementById('theme-toggle');
    console.log('Updating theme button to:', theme);
    if (button) {
        button.setAttribute('data-theme', theme);
        button.setAttribute('aria-pressed', theme === 'dark');
        const themeText = button.querySelector('#theme-text');
        if (themeText) {
            themeText.textContent = theme === 'dark' ? 'Light' : 'Dark';
            console.log('Theme text set to:', themeText.textContent);
        } else {
            console.warn('theme-text element not found in button');
        }
    } else {
        console.error('Theme toggle button not found in updateThemeButton');
    }
}

/**
 * Toggle theme between light and dark
 */
function toggleTheme() {
    console.log('Theme toggle clicked');
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    console.log('Switching from', currentTheme, 'to', newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeButton(newTheme);
    console.log('Theme updated successfully');
}

/**
 * Initialize navigation components
 */
function initNavigation() {
    // Theme toggle
    const themeButton = document.getElementById('theme-toggle');
    console.log('Theme button found:', themeButton);
    if (themeButton) {
        themeButton.addEventListener('click', toggleTheme);
        console.log('Theme toggle event listener attached');
    } else {
        console.error('Theme toggle button not found!');
    }
    
    // Search functionality
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.addEventListener('input', handleSearch);
    }
    
    // Back button (shown in tool views)
    document.addEventListener('click', (e) => {
        if (e.target.closest('.back-button')) {
            window.location.hash = '';
        }
    });
}

/**
 * Handle search input
 * @param {Event} e - Input event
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
 * Set theme programmatically
 * @param {string} theme - 'light' or 'dark'
 */
export function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
    updateThemeButton(theme);
}

// Export for use in other modules
export { setTheme, initTheme, toggleTheme };
