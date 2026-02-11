window.Router = (() => {
  const routes = {};
  const register = (path, handler) => { routes[path] = handler; };
  const navigate = (path) => { window.location.hash = path; };
  const current = () => window.location.hash.replace(/^#/, '') || '/login';
  const parse = () => {
    const hash = current();
    const [path, queryString] = hash.split('?');
    const params = Object.fromEntries(new URLSearchParams(queryString || ''));
    return { path, params };
  };
  const start = () => {
    const run = () => {
      const { path, params } = parse();
      const handler = routes[path] || routes['/404'];
      handler?.(params);
    };
    window.addEventListener('hashchange', run);
    run();
  };
  return { register, navigate, start, parse };
})();
