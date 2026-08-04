import Parser from 'rss-parser';
import { log } from 'apify';

const parser = new Parser({
    customFields: {
        item: [
            ['content:encoded', 'contentEncoded'],
            ['dc:creator', 'dcCreator'],
            ['media:content', 'mediaContent', { keepArray: true }],
            ['media:thumbnail', 'mediaThumbnail', { keepArray: true }],
        ],
    },
});

/**
 * Extracts article hero/thumbnail image URL from enclosure, media tags, or HTML body.
 * @param {object} item - Raw parsed item from rss-parser
 * @returns {string|null} Image URL or null
 */
function extractArticleImage(item) {
    // 1. Check enclosure tag
    if (item.enclosure && item.enclosure.url) {
        const type = (item.enclosure.type || '').toLowerCase();
        if (!type || type.startsWith('image/') || /\.(jpg|jpeg|png|gif|webp|svg)/i.test(item.enclosure.url)) {
            return item.enclosure.url;
        }
    }

    // 2. Check media:content tags
    if (Array.isArray(item.mediaContent)) {
        for (const media of item.mediaContent) {
            const url = media?.$?.url || media?.url;
            if (url) return url;
        }
    } else if (item.mediaContent?.$?.url) {
        return item.mediaContent.$.url;
    }

    // 3. Check media:thumbnail tags
    if (Array.isArray(item.mediaThumbnail)) {
        for (const thumb of item.mediaThumbnail) {
            const url = thumb?.$?.url || thumb?.url;
            if (url) return url;
        }
    } else if (item.mediaThumbnail?.$?.url) {
        return item.mediaThumbnail.$.url;
    }

    // 4. Extract first <img> src from HTML content/description
    const htmlBody = item.contentEncoded || item.content || item.description || '';
    if (typeof htmlBody === 'string' && htmlBody) {
        const match = htmlBody.match(/<img[^>]+src=["']([^"']+)["']/i);
        if (match && match[1]) {
            return match[1];
        }
    }

    return null;
}

/**
 * Parses raw RSS/Atom XML text into standardized article objects.
 *
 * @param {string} xmlString - Raw XML content
 * @param {string} [feedUrl] - Source RSS feed URL
 * @returns {Promise<Array<object>>} Array of article metadata objects
 */
export async function parseRssFeed(xmlString, feedUrl = null) {
    if (!xmlString || typeof xmlString !== 'string') {
        throw new Error('Valid XML string is required for RSS feed parsing.');
    }

    try {
        const feed = await parser.parseString(xmlString);
        const rawItems = Array.isArray(feed?.items) ? feed.items : [];

        log.info(`[RSS Parser] Parsed feed "${feed.title || feedUrl || 'Untitled'}" containing ${rawItems.length} items.`);

        const articles = rawItems.map((item) => {
            const title = (item.title || '').trim() || null;
            const url = item.link || item.guid || null;
            const guid = item.guid || item.id || item.link || null;
            const publishedAt = item.isoDate || item.pubDate || item.date || null;
            const author = item.creator || item.dcCreator || item.author || null;

            // Description / summary (strip HTML tags)
            let description = item.summary || item.contentSnippet || item.description || null;
            if (typeof description === 'string') {
                description = description.replace(/<[^>]+>/g, '').trim() || null;
            }

            // Categories
            let category = null;
            if (Array.isArray(item.categories) && item.categories.length > 0) {
                category = item.categories.map((c) => (typeof c === 'string' ? c : c?._ || c?.name || '')).filter(Boolean);
            } else if (item.category) {
                category = typeof item.category === 'string' ? item.category : item.category?._ || null;
            }

            // Image URL
            const image = extractArticleImage(item);

            return {
                title,
                description,
                url,
                guid,
                publishedAt,
                author,
                category,
                image,
            };
        });

        return articles;
    } catch (err) {
        log.warning(`[RSS Parser] Parsing error: ${err.message}`);
        throw new Error(`Invalid RSS XML format: ${err.message}`);
    }
}
