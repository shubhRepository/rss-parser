import { log } from 'apify';

/**
 * Downloads raw RSS or Atom XML content from an RSS feed URL.
 *
 * @param {string} rssUrl - Absolute URL of the RSS feed
 * @param {number} [timeoutMs=10000] - Request timeout in milliseconds
 * @returns {Promise<string>} Raw XML string
 */
export async function downloadRssFeed(rssUrl, timeoutMs = 10000) {
    if (!rssUrl || typeof rssUrl !== 'string' || !rssUrl.trim()) {
        throw new Error('Valid rssUrl string is required for downloading feed.');
    }

    log.info(`[RSS Downloader] Fetching RSS feed from: ${rssUrl}`);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
        const response = await fetch(rssUrl, {
            method: 'GET',
            headers: {
                'User-Agent':
                    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*;q=0.8',
            },
            signal: controller.signal,
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status} ${response.statusText}`);
        }

        const xmlText = await response.text();
        if (!xmlText || !xmlText.trim()) {
            throw new Error('Downloaded RSS feed content is empty.');
        }

        log.info(`[RSS Downloader] Successfully downloaded ${xmlText.length} bytes from ${rssUrl}`);
        return xmlText;
    } catch (error) {
        if (error.name === 'AbortError') {
            throw new Error(`Request timed out after ${timeoutMs}ms while fetching ${rssUrl}`);
        }
        throw error;
    } finally {
        clearTimeout(timer);
    }
}
