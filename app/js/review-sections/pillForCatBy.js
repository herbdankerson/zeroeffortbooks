function pillForCatBy(cb) {
    const v = String(cb || 'uncategorized');
    if (v === 'rule') return '<span class="ux-pill ux-pill-green">Rule</span>';
    if (v === 'mechanical_nlp') return '<span class="ux-pill ux-pill-blue">NLP</span>';
    if (v === 'vector_match') return '<span class="ux-pill ux-pill-purple">Vector</span>';
    if (v === 'llm_review') return '<span class="ux-pill ux-pill-amber">LLM Review</span>';
    return '<span class="ux-pill">' + esc(v) + '</span>';
  }
