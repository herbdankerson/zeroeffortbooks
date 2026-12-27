function _calcTieredReceiptsCents(n) {
    const p = _getPortalPricing();
    const capPacks = Math.max(0, Math.floor(p.rcptT1Limit / 100));
    const packs = Math.max(0, Math.ceil((parseInt(n || 0, 10) || 0) / 100));
    const t1 = Math.min(packs, capPacks);
    const t2 = Math.max(0, packs - capPacks);
    return t1 * p.rcptT1Cents + t2 * p.rcptT2Cents;
  }
