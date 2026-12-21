# Developer Toolbox

A modular collection of developer utilities hosted as a **static GitHub Pages PWA**. After one successful online installation/load, every tool works **entirely offline**. All user input and files remain on the device.

## 🔗 Live Demo

**Visit the app**: https://bajew.github.io/Toolbox/

## 🚀 Features

- **100% Client-Side** - No backend, no external dependencies, no network calls
- **Offline-First PWA** - Install once, use forever without internet
- **Privacy-Focused** - Your data never leaves your device
- **Modern UI** - Dark/light theme, responsive design, keyboard accessible

## 🛠️ Tools (Planned)

### Formatters
- **JSON Formatter** - Format, extract and validate JSON with log parsing
- **XML Formatter** - Format and extract XML from logs  
- **SQL Formatter** - Format T-SQL and SQL queries

### Data Tools
- **CSV Viewer** - View, search and filter CSV files

### Converters
- **Timestamp Converter** - Convert UNIX timestamps to dates and back

## 📦 Installation

### GitHub Pages (Recommended)

**Method 1: Via Settings (Simplest)**

1. Go to repository settings → Pages
2. Source: Deploy from branch
3. Branch: `main`, Folder: `/ (root)`
4. Click Save

**Method 2: Via GitHub Actions (Automated)**

1. The workflow file `.github/workflows/pages.yml` is already configured
2. Push to `main` branch
3. GitHub Actions will automatically deploy
4. Check "Actions" tab for deployment status

2. **Access the App**:
   - Visit `https://yourusername.github.io/Toolbox/`
   - Install as PWA using the install button in your browser

3. **Go Offline**:
   - After first load, disconnect network
   - App continues to work completely offline!

### Local Development

```bash
# Clone the repository
git clone https://github.com/bajew/Toolbox.git
cd Toolbox

# Open in browser (for testing only - Service Worker needs HTTPS)
# Use a local server:
python -m http.server 8080
# or
npx serve .
```

Then visit `http://localhost:8080`

## 🔧 PWA Features

- **Installable** - Add to home screen on mobile/desktop
- **Offline Support** - Works without internet after first load
- **Auto-Updates** - New versions update in background
- **App Shortcuts** - Quick access to individual tools

## 🎨 Theming

- **Light Mode** - Default bright theme
- **Dark Mode** - Easy on the eyes for night work
- **System Preference** - Automatically follows OS theme
- **Persistent** - Your choice is saved

## 📱 Browser Support

- Chrome/Edge 90+
- Firefox 90+
- Safari 14+
- Any modern browser with Service Worker support

## 🏗️ Project Structure

```
Toolbox/
├── index.html          # Main HTML file
├── manifest.webmanifest # PWA manifest
├── service-worker.js   # Offline caching
├── css/
│   └── main.css        # Stylesheet
├── js/
│   ├── app.js          # Application entry point
│   ├── router.js       # Navigation router
│   └── tool-registry.js # Tool definitions
└── icons/
    ├── icon-192.png    # PWA icon (192x192)
    └── icon-512.png    # PWA icon (512x512)
```

## 🧪 Local Testing

**Important:** PWA features (Service Worker, offline caching) require HTTP/HTTPS protocol and won't work with `file://` due to browser CORS restrictions.

### Start Local Server

**Windows:**
```bash
start-server.bat
```

**Manual (Python):**
```bash
python -m http.server 8080
```

**Manual (Node.js):**
```bash
npx serve -p 8080
```

Then open: `http://localhost:8080`

## 🚧 Current Status

### Completed
- ✅ App shell with navigation
- ✅ Tool registry system
- ✅ Dark/light theme toggle
- ✅ PWA setup with offline support
- ✅ GitHub Pages ready
- ✅ JSON Formatter (one-panel UI with background processing)

### In Progress
- 🔄 XML Formatter
- 🔄 SQL Formatter
- 🔄 CSV Viewer
- 🔄 Timestamp Converter

## 📄 License

MIT License - Feel free to use and modify!

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

---

**Built with ❤️ for developers, by developers**

*All tools run locally - your data never leaves your device*
