#!/usr/bin/env python3
"""
Developer Toolbox - Local HTTP Server
Starts a simple HTTP server for local testing of PWA features
"""

import http.server
import socketserver
import webbrowser
import os
import sys

# Get the directory where this script is located
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PORT = 8080

def main():
    # Change to the script directory
    os.chdir(SCRIPT_DIR)
    
    # Verify index.html exists
    if not os.path.exists('index.html'):
        print("ERROR: index.html not found!")
        print(f"Current directory: {os.getcwd()}")
        sys.exit(1)
    
    # Create server
    Handler = http.server.SimpleHTTPRequestHandler
    
    print("=" * 50)
    print("Developer Toolbox - Local Server")
    print("=" * 50)
    print(f"\nServing files from: {SCRIPT_DIR}")
    print(f"\nOpen this URL in your browser:")
    print(f"  http://localhost:{PORT}")
    print(f"\nPress Ctrl+C to stop the server\n")
    
    # Open browser automatically
    webbrowser.open(f'http://localhost:{PORT}')
    
    # Start server
    with socketserver.TCPServer(("", PORT), Handler) as httpd:
        httpd.serve_forever()

if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\nServer stopped.")
    except OSError as e:
        print(f"\nERROR: Could not start server on port {PORT}")
        print(f"Reason: {e}")
        print("\nTry using a different port or check if another server is running.")
