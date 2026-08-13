interface Logger {
  info(message: string): void;
  warn(message: string): void;
  error(message: string): void;
}

/**
 * Generic retry function for async operations
 * @param operation - Async operation to execute
 * @param options - Configuration options including operation name, max retries, initial delay, and delay multiplier
 * @param options.timeout - Maximum time in milliseconds to wait for each operation attempt
 * @param options.logger - Logger instance for operation status and errors
 * @returns {Promise<T>} - Returns the result of the successful operation
 */
export async function retryOperation<T>(
  operation: () => Promise<T>,
  {
    name,
    retry = 10,
    startingDelay = 50,
    timeMultiple = 2,
    timeout = 5000,
    logger = {
      info: console.log,
      warn: console.warn,
      error: console.error,
    },
  }: {
    name: string;
    retry?: number;
    startingDelay?: number;
    timeMultiple?: number;
    timeout?: number;
    logger?: Logger;
  },
): Promise<T> {
  let attemptNumber = 1;

  while (attemptNumber <= retry) {
    try {
      const result = await Promise.race([
        operation(),
        new Promise((_, reject) => setTimeout(() => reject(new Error(`${name} operation timeout`)), timeout)),
      ]);
      logger.info(`${name} success!`);
      return result as T;
    } catch (error) {
      const wrappedError = error instanceof Error ? error : new Error(String(error));
      // Log the error
      logger.warn(`Attempt ${name} ${attemptNumber}/${retry}: ${wrappedError.message}`);

      if (attemptNumber === retry) {
        logger.error(`${name} failed after ${retry} attempts.`);
        throw wrappedError;
      }

      const nextDelay = startingDelay * Math.pow(timeMultiple, attemptNumber - 1);
      logger.warn(`Retrying ${name} in ${nextDelay}ms...`);

      await new Promise((resolve) => setTimeout(resolve, nextDelay));

      attemptNumber++;
    }
  }

  throw new Error(`${name} failed after ${retry} attempts`);
}
