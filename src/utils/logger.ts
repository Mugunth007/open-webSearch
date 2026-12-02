export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LOG_LEVEL_PRIORITY: Record<LogLevel, number> = {
    debug: 0,
    info: 1,
    warn: 2,
    error: 3
};

const VALID_LOG_LEVELS = new Set<string>(Object.keys(LOG_LEVEL_PRIORITY));

export function parseLogLevel(rawValue: string | undefined): { level: LogLevel; invalidValue?: string } {
    const normalized = rawValue?.trim().toLowerCase();
    if (!normalized) {
        return { level: 'info' };
    }
    if (VALID_LOG_LEVELS.has(normalized)) {
        return { level: normalized as LogLevel };
    }
    return { level: 'info', invalidValue: rawValue };
}

export function getLogLevel(): LogLevel {
    return parseLogLevel(process.env.LOG_LEVEL).level;
}

export function shouldLog(level: LogLevel, currentLevel: LogLevel = getLogLevel()): boolean {
    return LOG_LEVEL_PRIORITY[level] >= LOG_LEVEL_PRIORITY[currentLevel];
}

export function formatCompactError(error: unknown): string {
    if (error == null) {
        return 'Unknown error';
    }
    if (typeof error === 'string') {
        return error;
    }
    if (typeof error === 'object') {
        const errObj = error as {
            message?: unknown;
            code?: unknown;
            response?: { status?: unknown; statusText?: unknown };
            config?: { url?: unknown };
        };
        const parts: string[] = [];
        const status = errObj.response?.status;
        if (typeof status === 'number') {
            const statusText = typeof errObj.response?.statusText === 'string' && errObj.response.statusText
                ? ` ${errObj.response.statusText}`
                : '';
            parts.push(`status=${status}${statusText}`);
        }
        if (typeof errObj.code === 'string' && errObj.code) {
            parts.push(`code=${errObj.code}`);
        }
        if (typeof errObj.config?.url === 'string' && errObj.config.url) {
            parts.push(`url=${errObj.config.url}`);
        }
        if (typeof errObj.message === 'string' && errObj.message) {
            parts.push(errObj.message);
        }
        if (parts.length > 0) {
            return parts.join(' ');
        }
    }
    return String(error);
}

// All MCP logs write to stderr/console.warn so stdout stays clean for STDIO JSON-RPC.
export const logger = {
    debug(message: string, ...args: unknown[]): void {
        if (shouldLog('debug')) {
            console.error(message, ...args);
        }
    },
    info(message: string, ...args: unknown[]): void {
        if (shouldLog('info')) {
            console.error(message, ...args);
        }
    },
    warn(message: string, ...args: unknown[]): void {
        if (shouldLog('warn')) {
            console.warn(message, ...args);
        }
    },
    error(message: string, ...args: unknown[]): void {
        if (shouldLog('error')) {
            console.error(message, ...args);
        }
    },
    logFailure(context: string, error: unknown, level: 'warn' | 'error' = 'error'): void {
        if (!shouldLog(level)) {
            return;
        }
        const write = level === 'warn' ? console.warn : console.error;
        if (shouldLog('debug')) {
            write(`${context}:`, error);
            return;
        }
        write(`${context}: ${formatCompactError(error)}`);
    }
};
