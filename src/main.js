import { Actor, log } from "apify";
import { downloadRssFeed } from "./downloader.js";
import { parseRssFeed } from "./parser.js";
import { sendRssWebhook } from "./webhookClient.js";

await Actor.init();

try {
  const input = await Actor.getInput();
  const { rssSourceId, rssUrl, webhookUrl, webhookFailUrl } = input ?? {};

  if (!rssSourceId || typeof rssSourceId !== "string" || !rssSourceId.trim()) {
    const errorMsg = 'Missing or invalid "rssSourceId" in actor input';
    log.error(errorMsg);
    await Actor.setValue("OUTPUT", { status: "error", error: errorMsg });
    await Actor.fail(errorMsg);
  }

  if (!rssUrl || typeof rssUrl !== "string" || !rssUrl.trim()) {
    const errorMsg = 'Missing or invalid "rssUrl" in actor input';
    log.error(errorMsg);
    await Actor.setValue("OUTPUT", { status: "error", error: errorMsg });
    await Actor.fail(errorMsg);
  }

  log.info(
    `Starting RSS Parser Actor run for rssSourceId: ${rssSourceId}, URL: ${rssUrl}`,
  );

  // 1. Download RSS feed XML
  const xmlText = await downloadRssFeed(rssUrl);

  // 2. Parse RSS feed XML into articles array
  const articles = await parseRssFeed(xmlText, rssUrl);

  const result = {
    rssSourceId,
    rssUrl,
    articlesCount: articles.length,
    articles,
  };

  // 3. Save output item into Apify Dataset
  await Actor.pushData(result);

  // 4. Deliver success webhook payload if webhookUrl was provided
  if (webhookUrl) {
    await sendRssWebhook(webhookUrl, {
      rssSourceId,
      rssUrl,
      articles,
    });
  }

  log.info(`Successfully parsed ${articles.length} articles from ${rssUrl}`);

  // Flush storage and exit cleanly with status SUCCEEDED
  await Actor.exit();
} catch (error) {
  log.error(`RSS Parser Actor encountered an error: ${error.message}`);

  // Push failure status payload to Key-Value store
  await Actor.setValue("OUTPUT", {
    status: "failed",
    error: error.message,
  });

  // Deliver failure webhook to webhookFailUrl (or webhookUrl fallback) if provided
  try {
    const input = await Actor.getInput();
    const { rssSourceId, rssUrl, webhookUrl, webhookFailUrl } = input ?? {};
    const targetFailUrl = webhookFailUrl || webhookUrl;
    if (targetFailUrl) {
      await sendRssWebhook(targetFailUrl, {
        rssSourceId,
        rssUrl,
        status: "FAILED",
        error: error.message,
      });
    }
  } catch (webhookErr) {
    log.warning(`Failed to deliver error webhook: ${webhookErr.message}`);
  }

  // Mark actor run status as FAILED so Apify platform-level webhooks trigger
  await Actor.fail(`RSS Parser Actor execution failed: ${error.message}`);
}
