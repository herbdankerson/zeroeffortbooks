function _getPortalPricing() {
    return (typeof window.zebPricing === 'function')
      ? window.zebPricing()
      : { firstCents: 1000, repeatCents: 600, annualCents: 5900, rcptT1Cents: 1500, rcptT1Limit: 200, rcptT2Cents: 1000 };
  }
