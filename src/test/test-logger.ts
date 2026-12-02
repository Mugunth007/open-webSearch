import assert from 'node:assert/strict';
import { formatCompactError, logger, parseLogLevel, shouldLog } from '../utils/logger.js';

function testParseLogLevel() {
    assert.deepStrictEqual(parseLogLevel(undefined), { level: 'info' });
    assert.deepStrictEqual(parseLogLevel(''), { level: 'info' });
    assert.deepStrictEqual(parseLogLevel('WARN'), { level: 'warn' });
    assert.deepStrictEqual(parseLogLevel(' debug '), { level: 'debug' });
    assert.deepStrictEqual(parseLogLevel('error'), { level: 'error' });
    assert.deepStrictEqual(parseLogLevel('verbose'), { level: 'info', invalidValue: 'verbose' });
    console.log('✅ parseLogLevel handles defaults, casing, and invalid values');
}

function testShouldLog() {
    assert.equal(shouldLog('debug', 'debug'), true);
    assert.equal(shouldLog('info', 'debug'), true);
    assert.equal(shouldLog('info', 'info'), true);
    assert.equal(shouldLog('debug', 'info'), false);
    assert.equal(shouldLog('info', 'warn'), false);
    assert.equal(shouldLog('warn', 'warn'), true);
    assert.equal(shouldLog('error', 'warn'), true);
    assert.equal(shouldLog('warn', 'error'), false);
    assert.equal(shouldLog('error', 'error'), true);
    console.log('✅ shouldLog filters levels correctly');
}

function testCompactErrorFormatting() {
    const axiosLikeError = {
        isAxiosError: true,
        code: 'ERR_BAD_REQUEST',
        message: 'Request failed with status code 404',
        response: { status: 404, statusText: 'Not Found' },
        config: { url: 'https://example.com/missing', headers: { secret: 'huge-dump' } }
    };
    const formatted = formatCompactError(axiosLikeError);
    assert.equal(formatted.includes('status=404 Not Found'), true);
    assert.equal(formatted.includes('code=ERR_BAD_REQUEST'), true);
    assert.equal(formatted.includes('url=https://example.com/missing'), true);
    assert.equal(formatted.includes('huge-dump'), false);
    console.log('✅ formatCompactError produces concise single-line summaries without dumping request config');
}

function testLoggerRespectsEnvLogLevel() {
    const origLevel = process.env.LOG_LEVEL;
    const origError = console.error;
    const origWarn = console.warn;
    const capturedError: unknown[][] = [];
    const capturedWarn: unknown[][] = [];

    console.error = (...args: unknown[]) => capturedError.push(args);
    console.warn = (...args: unknown[]) => capturedWarn.push(args);

    try {
        process.env.LOG_LEVEL = 'warn';
        logger.info('Searching for "test" using engines: bing');
        logger.info('Fetching web content: https://example.com');
        assert.equal(capturedError.length, 0);

        const axiosLikeError = {
            message: 'Request failed with status code 404',
            response: { status: 404, statusText: 'Not Found' },
            config: { url: 'https://example.com/404', headers: { Authorization: 'hidden' } }
        };
        logger.logFailure('Failed to fetch web content', axiosLikeError);
        assert.equal(capturedError.length, 1);
        assert.equal(capturedError[0].length, 1);
        assert.match(String(capturedError[0][0]), /^Failed to fetch web content: status=404 Not Found/);
        assert.equal(String(capturedError[0][0]).includes('hidden'), false);

        capturedError.length = 0;
        process.env.LOG_LEVEL = 'debug';
        logger.logFailure('Failed to fetch web content', axiosLikeError);
        assert.equal(capturedError.length, 1);
        assert.equal(capturedError[0].length, 2);
        assert.equal(capturedError[0][1], axiosLikeError);
    } finally {
        console.error = origError;
        console.warn = origWarn;
        if (origLevel === undefined) {
            delete process.env.LOG_LEVEL;
        } else {
            process.env.LOG_LEVEL = origLevel;
        }
    }
    console.log('✅ logger honors LOG_LEVEL=warn and LOG_LEVEL=debug');
}

testParseLogLevel();
testShouldLog();
testCompactErrorFormatting();
testLoggerRespectsEnvLogLevel();
console.log('\nLogger tests passed.');
