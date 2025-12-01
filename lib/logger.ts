/**
 * Centralized logging utility
 * Replaces console.log/error with structured logging
 */

type LogLevel = 'info' | 'warn' | 'error' | 'debug';

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  context?: string;
  error?: Error;
  metadata?: Record<string, any>;
}

class Logger {
  private isDevelopment = process.env.NODE_ENV === 'development';
  private isProduction = process.env.NODE_ENV === 'production';

  private formatLog(level: LogLevel, message: string, context?: string, error?: Error, metadata?: Record<string, any>): LogEntry {
    return {
      timestamp: new Date().toISOString(),
      level,
      message,
      context,
      error: error ? {
        name: error.name,
        message: error.message,
        stack: this.isDevelopment ? error.stack : undefined,
      } as any : undefined,
      metadata: this.sanitizeMetadata(metadata),
    };
  }

  private sanitizeMetadata(metadata?: Record<string, any>): Record<string, any> | undefined {
    if (!metadata) return undefined;

    const sanitized: Record<string, any> = {};
    const sensitiveKeys = ['password', 'token', 'secret', 'key', 'authorization', 'cookie'];

    for (const [key, value] of Object.entries(metadata)) {
      if (sensitiveKeys.some(sensitive => key.toLowerCase().includes(sensitive))) {
        sanitized[key] = '***REDACTED***';
      } else if (typeof value === 'object' && value !== null) {
        sanitized[key] = this.sanitizeMetadata(value);
      } else {
        sanitized[key] = value;
      }
    }

    return sanitized;
  }

  private log(level: LogLevel, message: string, context?: string, error?: Error, metadata?: Record<string, any>) {
    const logEntry = this.formatLog(level, message, context, error, metadata);

    if (this.isDevelopment) {
      // In development, use console with colors
      const colors = {
        info: '\x1b[36m', // Cyan
        warn: '\x1b[33m', // Yellow
        error: '\x1b[31m', // Red
        debug: '\x1b[90m', // Gray
        reset: '\x1b[0m',
      };

      const color = colors[level] || colors.reset;
      console.log(`${color}[${level.toUpperCase()}]${colors.reset} [${logEntry.timestamp}] ${context ? `[${context}] ` : ''}${message}`);
      
      if (error && this.isDevelopment) {
        console.error(error);
      }
      
      if (metadata && Object.keys(metadata).length > 0) {
        console.log('Metadata:', metadata);
      }
    } else {
      // In production, use structured JSON logging
      console.log(JSON.stringify(logEntry));
    }
  }

  info(message: string, context?: string, metadata?: Record<string, any>) {
    this.log('info', message, context, undefined, metadata);
  }

  warn(message: string, context?: string, metadata?: Record<string, any>) {
    this.log('warn', message, context, undefined, metadata);
  }

  error(message: string, context?: string, error?: Error, metadata?: Record<string, any>) {
    this.log('error', message, context, error, metadata);
  }

  debug(message: string, context?: string, metadata?: Record<string, any>) {
    if (this.isDevelopment) {
      this.log('debug', message, context, undefined, metadata);
    }
  }
}

export const logger = new Logger();

