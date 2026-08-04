# RSS Parser Actor

Standalone Apify Actor designed to download, parse, and send RSS/Atom feeds to a webhook URL.

## Input

```json
{
    "rssUrl": "https://news.ycombinator.com/rss",
    "webhookUrl": "https://example.com/api/rss/webhook"
}
```

## Output Webhook Payload

```json
{
    "rssUrl": "https://news.ycombinator.com/rss",
    "articles": [
        {
            "title": "Article Title",
            "description": "Article plain text summary",
            "url": "https://example.com/article-1",
            "guid": "guid-12345",
            "publishedAt": "2026-07-30T10:00:00Z",
            "author": "Author Name",
            "category": "Technology",
            "image": "https://example.com/image.jpg"
        }
    ]
}
```
