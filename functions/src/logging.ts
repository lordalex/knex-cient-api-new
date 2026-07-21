
import {logger, LogLevel} from "./logger";
import {Trace} from "./tracer";

/**
 * Logs a message with a specified log level.
 *
 * @param level - The log level (e.g., LogLevel.INFO).
 * @param message - The message to log.
 * @param data - Optional data to include in the log.
 * @param trace - Optional trace information to include in the log.
 */
export function log(level: LogLevel, message: string, data?: unknown, trace?: unknown) {
  const logData = {
    ...(typeof data === "object" && data !== null ? data : {data}),
    ...(trace ? {trace} : {}),
  };

  switch (level) {
  case LogLevel.ERROR:
    logger.error(message, data instanceof Error ? data : undefined, logData);
    break;
  case LogLevel.WARN:
    logger.warn(message, logData);
    break;
  case LogLevel.INFO:
    logger.info(message, logData);
    break;
  case LogLevel.DEBUG:
    logger.debug(message, logData);
    break;
  case LogLevel.VERBOSE:
    logger.verbose(message, logData);
    break;
  }
}

/**
 * Creates a new trace for a function call.
 *
 * @param name - The name of the function being traced.
 * @return A new Trace instance.
 */
export function startTrace(name: string): Trace {
  return new Trace(name);
}

export {LogLevel, Trace};
