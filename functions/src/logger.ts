export enum LogLevel {
    ERROR = 0,
    WARN = 1,
    INFO = 2,
    DEBUG = 3,
    VERBOSE = 4,
  }

// Set the current log level to DEBUG for Verbosity Level 4
const CURRENT_LOG_LEVEL: LogLevel = LogLevel.VERBOSE;

class Logger {
  private log(level: LogLevel, message: string, data?: unknown) {
    if (level <= CURRENT_LOG_LEVEL) {
      const timestamp = new Date().toISOString();
      const logObject = {
        timestamp,
        level: LogLevel[level],
        message,
        ...(typeof data === "object" && data !== null ? data : {data}),
      };
      console.log(JSON.stringify(logObject));
    }
  }

  public error(message: string, error?: Error, data?: unknown) {
    if (LogLevel.ERROR <= CURRENT_LOG_LEVEL) {
      const timestamp = new Date().toISOString();
      const logObject = {
        timestamp,
        level: "ERROR",
        message,
        stack: error ? error.stack : new Error().stack,
        ...(typeof data === "object" && data !== null ? data : {data}),
      };
      console.error(JSON.stringify(logObject));
    }
  }

  public warn(message: string, data?: unknown) {
    this.log(LogLevel.WARN, message, data);
  }

  public info(message: string, data?: unknown) {
    this.log(LogLevel.INFO, message, data);
  }

  public debug(message: string, data?: unknown) {
    this.log(LogLevel.DEBUG, message, data);
  }

  public verbose(message: string, data?: unknown) {
    this.log(LogLevel.VERBOSE, message, data);
  }
}

export const logger = new Logger();
