# Simple HTTP Server for Local Testing

This script starts a local HTTP server for testing the Developer Toolbox PWA.

## Usage

### Option 1: Python (built-in)
```bash
# Python 3
python -m http.server 8080

# Python 2
python -m SimpleHTTPServer 8080
```

### Option 2: Node.js (if you have npx)
```bash
npx serve -p 8080
```

### Option 3: PHP (if you have PHP installed)
```bash
php -S localhost:8080
```

## Access

Open your browser and navigate to:
```
http://localhost:8080
```

## Why HTTP Server is Required

The PWA features (Service Worker, manifest, offline caching) require HTTP/HTTPS protocol. They don't work with `file://` due to browser security restrictions (CORS policy).

For production deployment, the app is hosted on GitHub Pages:
https://bajew.github.io/Toolbox/
