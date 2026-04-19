function cancellable(generator) {
  let cancelRequested = false;

  const cancel = () => {
    cancelRequested = true;
  };

  const promise = new Promise((resolve, reject) => {
    function step(nextFn, arg) {
      let result;

      try {
        result = nextFn.call(generator, arg);
      } catch (err) {
        return reject(err);
      }

      const { value, done } = result;

      if (done) {
        return resolve(value);
      }

      Promise.resolve(value)
        .then((val) => {
          if (cancelRequested) {
            try {
              const cancelled = generator.throw("Cancelled");
              if (cancelled.done) {
                resolve(cancelled.value);
              } else {
                step(generator.next, cancelled.value);
              }
            } catch (err) {
              reject(err);
            }
          } else {
            step(generator.next, val);
          }
        })
        .catch((err) => {
          try {
            step(generator.throw, err);
          } catch (error) {
            reject(error);
          }
        });
    }

    step(generator.next);
  });

  return [cancel, promise];
}
