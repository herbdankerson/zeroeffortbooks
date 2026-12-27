function getJobsArray() {
    return safeRead(function () {
      return (typeof jobsList !== 'undefined' && Array.isArray(jobsList)) ? jobsList : [];
    }, []);
  }
