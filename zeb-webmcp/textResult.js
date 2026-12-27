function textResult(payload) {
    var text = (typeof payload === 'string') ? payload : JSON.stringify(payload, null, 2);
    return { content: [{ type: 'text', text: text }] };
  }
