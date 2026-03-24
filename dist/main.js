"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const apify_1 = require("apify");
const crawlee_1 = require("crawlee");
async function main() {
    await apify_1.Actor.init();
    const input = await apify_1.Actor.getInput();
    if (!input?.subreddit)
        throw new Error('Subreddit required');
    const url = `https://www.reddit.com/r/${input.subreddit}/`;
    const crawler = new crawlee_1.PlaywrightCrawler({
        maxConcurrency: 1,
        requestHandlerTimeoutSecs: 90,
        requestHandler: async ({ page }) => {
            await page.waitForSelector('shreddit-post', { timeout: 30000 }).catch(() => { });
            const posts = await page.evaluate(() => {
                const items = [];
                document.querySelectorAll('shreddit-post').forEach((post) => {
                    items.push({
                        title: post.getAttribute('post-title'),
                        author: post.getAttribute('author'),
                        upvotes: post.getAttribute('score'),
                        comments: post.getAttribute('num-comments'),
                        url: 'https://reddit.com' + post.getAttribute('permalink')
                    });
                });
                return items;
            });
            await apify_1.Dataset.pushData({ subreddit: input.subreddit, count: posts.length, posts });
            apify_1.log.info(`Found ${posts.length} posts`);
        }
    });
    await crawler.run([{ url }]);
    await apify_1.Actor.exit();
}
main().catch(e => { console.error(e); process.exit(1); });
