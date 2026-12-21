/**
 * Developer Toolbox - Service Worker
 * 
 * Handles offline caching and updates for the PWA.
 * Version: 1.0.35
 * 
 * This service worker implements a cache-first strategy with
 * background updates (stale-while-revalidate) for optimal
 * offline performance and fresh content.
 */

'use strict';

// Cache configuration
const CACHE_CONFIG = {
    name: 'developer-toolbox-v22',
    version: '1.0.37'
};

// Files to precache on first install
const PRECACHE_URLS = [
    './',
    './index.html',
    './manifest.webmanifest',
    './css/themes.css',
    './css/core.css',
    './css/layout.css',
    './css/components.css',
    './css/dashboard.css',
    './css/tool-view.css',
    './css/formatters.css',
    './css/timestamp.css',
    './css/csv.css',
    './js/app.js',
    './js/router.js',
    './js/tool-registry.js',
    './js/icons.js',
    './js/formatter-base.js',
    './js/tools/json.js',
    './js/tools/xml.js',
    './js/tools/sql.js',
    './js/tools/timestamp.js',
    './js/tools/csv.js',
    './js/ui/json-ui.js',
    './js/ui/xml-ui.js',
    './js/ui/sql-ui.js',
    './js/ui/timestamp-ui.js',
    './js/ui/csv-ui.js',
    './icons/icon-192.png',
    './icons/icon-512.png'
];

// ============== Installation Phase ==============

/**
 * Install event handler
 * Precaches all essential app files for offline use
 */
self.addEventListener('install', function(event) {
    console.log('[Service Worker] Installing version', CACHE_CONFIG.version);
    
    event.waitUntil(
        openCache()
            .then(function(cache) {
                console.log('[Service Worker] Precaching app files...');
                return cache.addAll(PRECACHE_URLS);
            })
            .then(function() {
                console.log('[Service Worker] Precache complete');
                return self.skipWaiting(); // Activate new SW immediately
            })
            .catch(function(error) {
                console.error('[Service Worker] Precache failed:', error);
            })
    );
});

// ============== Activation Phase ==============

/**
 * Activate event handler
 * Cleans up old caches and takes control of all clients
 */
self.addEventListener('activate', function(event) {
    console.log('[Service Worker] Activating');
    
    event.waitUntil(
        cleanOldCaches()
            .then(function() {
                console.log('[Service Worker] Old caches cleaned up');
                return self.clients.claim(); // Take control immediately
            })
    );
});

// ============== Fetch Phase ==============

/**
 * Fetch event handler
 * Implements cache-first strategy with background updates
 */
self.addEventListener('fetch', function(event) {
    const request = event.request;
    
    // Only handle GET requests
    if (request.method !== 'GET') {
        return;
    }
    
    // Parse URL for logging
    const url = new URL(request.url);
    
    // Ignore cross-origin requests
    if (url.origin !== location.origin) {
        return;
    }
    
    event.respondWith(
        caches.match(request)
            .then(function(cachedResponse) {
                if (cachedResponse) {
                    // Return cached response immediately
                    console.log('[Service Worker] Cached:', url.pathname);
                    
                    // Update cache in background (stale-while-revalidate)
                    fetch(request)
                        .then(function(networkResponse) {
                            if (networkResponse && networkResponse.status === 200) {
                                return updateCache(request, networkResponse);
                            }
                        })
                        .catch(function() {
                            // Network update failed silently
                        });
                    
                    return cachedResponse;
                }
                
                // Not in cache - fetch from network
                console.log('[Service Worker] Network:', url.pathname);
                return fetch(request)
                    .then(function(networkResponse) {
                        // Cache successful responses for next time
                        if (networkResponse && networkResponse.status === 200) {
                            return cacheResponse(request, networkResponse);
                        }
                        return networkResponse;
                    })
                    .catch(function(error) {
                        console.error('[Service Worker] Fetch failed:', error);
                        
                        // Return offline fallback for HTML pages
                        if (request.headers.get('accept').includes('text/html')) {
                            return caches.match('./index.html');
                        }
                        throw error;
                    });
            })
    );
});

// ============== Message Handler ==============

/**
 * Message event handler
 * Receives messages from the main thread
 */
self.addEventListener('message', function(event) {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
    
    if (event.data && event.data.type === 'GET_VERSION') {
        if (event.ports && event.ports[0]) {
            event.ports[0].postMessage({ version: CACHE_CONFIG.version });
        }
    }
});

// ============== Helper Functions ==============

/**
 * Open or create the cache
 * @returns {Promise<Cache>} The cache object
 */
function openCache() {
    return caches.open(CACHE_CONFIG.name);
}

/**
 * Clean up old caches that are no longer needed
 * @returns {Promise<void>}
 */
function cleanOldCaches() {
    return caches.keys()
        .then(function(cacheNames) {
            return Promise.all(
                cacheNames
                    .filter(function(cacheName) {
                        // Keep only caches matching current version pattern
                        return cacheName.startsWith('developer-toolbox-') &&
                               cacheName !== CACHE_CONFIG.name;
                    })
                    .map(function(cacheName) {
                        console.log('[Service Worker] Deleting old cache:', cacheName);
                        return caches.delete(cacheName);
                    })
            );
        });
}

/**
 * Update cache with new response
 * @param {Request} request - The request
 * @param {Response} response - The network response
 * @returns {Promise<void>}
 */
function updateCache(request, response) {
    return openCache()
        .then(function(cache) {
            return cache.put(request, response);
        });
}

/**
 * Cache a network response
 * @param {Request} request - The request
 * @param {Response} response - The network response
 * @returns {Promise<Response>} The original response
 */
function cacheResponse(request, response) {
    const responseClone = response.clone();
    return openCache()
        .then(function(cache) {
            return cache.put(request, responseClone);
        })
        .then(function() {
            return response;
        });
}

// Log service worker initialization
console.log('[Service Worker] Loaded version', CACHE_CONFIG.version);
