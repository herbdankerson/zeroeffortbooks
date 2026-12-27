function isSafeHref(url) {
    if (typeof url !== 'string') return false;
    const u = url.trim();
    if (!u || u.includes('ops-mcp.')) return false;
    if (u.startsWith('/') && !u.startsWith('//')) return true;
    return /^https:\/\//i.test(u) || /^mailto:[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(u);
  }
