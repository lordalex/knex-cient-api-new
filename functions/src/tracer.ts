import {logger} from "./logger";

export class Trace {
  private readonly stack: string[] = [];
  private readonly startTime: number;
  public readonly traceId: string;

  constructor(private readonly name: string) {
    this.startTime = Date.now();
    this.traceId = this.generateTraceId();
    // Log the start of the trace
    this.push(`Trace started: ${name}`);
  }

  private generateTraceId(length = 16): string {
    const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
    let result = "";
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  /**
   * Pushes a step onto the trace stack and logs it immediately.
   * @param step Description of the step
   * @param data Optional data associated with the step
   */
  push(step: string, data?: unknown) {
    const duration = Date.now() - this.startTime;
    const message = `[+${duration}ms] ${step}`;
    this.stack.push(message);
    // Always log at DEBUG level for verbose tracking
    logger.debug(message, {trace: this.name, traceId: this.traceId, stepData: data});
  }

  /**
   * Returns the current stack of the trace.
   */
  getStack(): string[] {
    return this.stack;
  }
}
