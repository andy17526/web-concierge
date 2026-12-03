// Local smoke-test harness only, not a production server.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

function startServer() {
  const root = path.resolve(__dirname, '..');
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const routes = {
      '/api/search': '../api/search',
      '/api/lead': '../api/lead'
    };
    if (routes[url.pathname]) {
      const handler = require(routes[url.pathname]);
      const wrapped = {
        status(code) { res.statusCode = code; return this; },
        json(body) { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)); }
      };
      return handler({ method: req.method, query: Object.fromEntries(url.searchParams), body: {} }, wrapped);
    }
    const relative = url.pathname === '/' ? 'web.html'
      : /^\/experiencias\/[^/]+\/?$/.test(url.pathname) ? 'producto.html'
      : decodeURIComponent(url.pathname.slice(1));
    const filename = path.resolve(root, relative);
    if (!filename.startsWith(`${root}${path.sep}`) || (!relative.startsWith('assets/') && !['web.html', 'producto.html'].includes(relative))) {
      res.statusCode = 404;
      return res.end('Not found');
    }
    if (!fs.existsSync(filename) || !fs.statSync(filename).isFile()) {
      res.statusCode = 404;
      return res.end('Not found');
    }
    const types = { '.html': 'text/html; charset=utf-8', '.jpg': 'image/jpeg', '.css': 'text/css', '.js': 'application/javascript' };
    res.setHeader('Content-Type', types[path.extname(filename)] || 'application/octet-stream');
    fs.createReadStream(filename).pipe(res);
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}

module.exports = { startServer };
