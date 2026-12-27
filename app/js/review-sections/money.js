const money = c => '$' + (Math.abs(Number(c || 0)) / 100).toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:2});
