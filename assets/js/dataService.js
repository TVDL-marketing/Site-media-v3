window.DataService = (() => {
  const cache = {};
  const fetchJson = async (path) => {
    if (cache[path]) return cache[path];
    const res = await fetch(path);
    if (!res.ok) throw new Error(`Erreur chargement ${path}`);
    cache[path] = await res.json();
    return cache[path];
  };
  return {
    getBrands: () => fetchJson('data/brands.json'),
    getModels: () => fetchJson('data/models.json'),
    getContents: () => fetchJson('data/contents.json'),
    getUsers: () => fetchJson('data/users.json')
  };
})();
