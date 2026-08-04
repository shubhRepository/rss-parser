import { log } from 'apify';
import { setTimeout } from 'timers/promises';

/**
 * Sends the RSS webhook payload ({ rssUrl, articles }) to the destination URL with backoff retries.
 *
 * @param {string} webhookUrl - Destination HTTP POST URL
 * @param {object} payload - Webhook payload object ({ rssUrl, articles })
 * @param {number} [maxRetries=3] - Maximum retries
 * @param {number} [initialDelayMs=1000] - Backoff initial delay
 */
export async function sendRssWebhook(webhookUrl, payload, maxRetries = 3, initialDelayMs = 1000) {
    if (!webhookUrl) {
        log.info('[RSS Webhook] No webhookUrl provided. Skipping webhook delivery.');
        return;
    }

    const { rssSourceId, rssUrl, articles = [] } = payload ?? {};

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            log.info(
                `[RSS Webhook] Sending ${articles.length} articles for rssSourceId: ${rssSourceId || 'N/A'}, rssUrl: ${rssUrl} -> ${webhookUrl} (Attempt ${attempt}/${maxRetries})`,
            );

            const response = await fetch(webhookUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    rssSourceId: rssSourceId || null,
                    rssUrl: rssUrl || null,
                    articles,
                }),
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status} ${response.statusText}`);
            }

            log.info(`[RSS Webhook] Delivered successfully on attempt ${attempt}. Status: ${response.status} ${response.statusText}`);
            return;
        } catch (error) {
            log.warning(`[RSS Webhook] Attempt ${attempt}/${maxRetries} failed: ${error.message}`);
            if (attempt === maxRetries) {
                log.error(`[RSS Webhook] All ${maxRetries} attempts failed to deliver webhook: ${error.message}`);
            } else {
                const delay = initialDelayMs * 2 ** (attempt - 1);
                log.info(`[RSS Webhook] Retrying in ${delay}ms...`);
                await setTimeout(delay);
            }
        }
    }
}
