function fmtDollars(cents) {
    const v = Number(cents) / 100;
    return Number.isInteger(v) ? ('$' + v.toFixed(0)) : ('$' + v.toFixed(2));
  }
