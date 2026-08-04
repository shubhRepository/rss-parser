import { describe, expect, it, vi } from "vitest";
import { downloadRssFeed } from "../src/downloader.js";
import { parseRssFeed } from "../src/parser.js";
import { sendRssWebhook } from "../src/webhookClient.js";

describe("RSS Parser Actor", () => {
  describe("parseRssFeed", () => {
    it("should parse valid RSS XML and extract all 8 metadata fields", async () => {
      const sampleXml = `
                <?xml version="1.0" encoding="UTF-8" ?>
                <rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:media="http://search.yahoo.com/mrss/">
                    <channel>
                        <title>Sample Feed</title>
                        <link>https://example.com</link>
                        <description>Sample Description</description>
                        <item>
                            <title>Test Article Title</title>
                            <link>https://example.com/article-1</link>
                            <guid>guid-12345</guid>
                            <pubDate>Mon, 28 Jul 2026 12:00:00 GMT</pubDate>
                            <dc:creator>John Doe</dc:creator>
                            <description><![CDATA[<p>This is <b>HTML description</b> text.</p>]]></description>
                            <category>Technology</category>
                            <media:thumbnail url="https://example.com/thumb.jpg" />
                        </item>
                    </channel>
                </rss>
            `;

      const articles = await parseRssFeed(
        sampleXml,
        "https://example.com/feed.xml",
      );
      expect(articles).toHaveLength(1);

      const article = articles[0];
      expect(article.title).toBe("Test Article Title");
      expect(article.description).toBe("This is HTML description text.");
      expect(article.url).toBe("https://example.com/article-1");
      expect(article.guid).toBe("guid-12345");
      expect(article.publishedAt).toBe("2026-07-28T12:00:00.000Z");
      expect(article.author).toBe("John Doe");
      expect(article.category).toEqual(["Technology"]);
      expect(article.image).toBe("https://example.com/thumb.jpg");
    });

    it("should throw error for invalid XML content", async () => {
      await expect(
        parseRssFeed("Not XML content", "https://example.com/feed"),
      ).rejects.toThrow(/Invalid RSS XML format/);
    });

    it("should throw error for empty XML string", async () => {
      await expect(
        parseRssFeed("", "https://example.com/feed"),
      ).rejects.toThrow(/Valid XML string is required/);
    });
  });

  describe("downloadRssFeed", () => {
    it("should throw error for invalid input URL", async () => {
      await expect(downloadRssFeed("")).rejects.toThrow(
        /Valid rssUrl string is required/,
      );
    });
  });

  describe("sendRssWebhook", () => {
    it("should POST payload with rssSourceId, rssUrl, and articles to webhookUrl", async () => {
      const mockFetch = vi
        .fn()
        .mockResolvedValue({ ok: true, status: 200, statusText: "OK" });
      vi.stubGlobal("fetch", mockFetch);

      const payload = {
        rssSourceId: "65b1234567890abcdef12345",
        rssUrl: "https://example.com/rss.xml",
        articles: [{ title: "Article 1" }],
      };

      await sendRssWebhook("https://webhook.site/test", payload);

      expect(mockFetch).toHaveBeenCalledWith(
        "https://webhook.site/test",
        expect.objectContaining({
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            rssSourceId: "65b1234567890abcdef12345",
            rssUrl: "https://example.com/rss.xml",
            articles: [{ title: "Article 1" }],
          }),
        }),
      );

      vi.unstubAllGlobals();
    });
  });
});
