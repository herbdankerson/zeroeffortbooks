function _authParseErr(data, fallback) {
      if (!data) return fallback;
      return data.error_description || data.msg || data.message || data.error || fallback;
    }
