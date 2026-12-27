window.zebTierLabel = function (slug) {
    const key = String(slug || 'free').trim().toLowerCase();
    const map = (window.ZEB_CONFIG && window.ZEB_CONFIG.pricing && window.ZEB_CONFIG.pricing.tier_labels)
      || DEFAULT_CONFIG.pricing.tier_labels;
    if (map && Object.prototype.hasOwnProperty.call(map, key) && map[key]) {
      return String(map[key]);
    }
    return key.charAt(0).toUpperCase() + key.slice(1) + ' Plan';
  };
