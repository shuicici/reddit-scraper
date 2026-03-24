import { Dataset, Actor, log } from 'apify';
import { PlaywrightCrawler } from 'crawlee';

interface Input {
    subreddit: string;
    limit?: number;
}

async function main() {
    await Actor.init();
    const input = await Actor.getInput<Input>() as Input;
    if (!input?.subreddit) throw new Error('Subreddit required');
    
    const url = `https://www.reddit.com/r/${input.subreddit}/`;
    
    const crawler = new PlaywrightCrawler({
        maxConcurrency: 1,
        requestHandlerTimeoutSecs: 90,
        requestHandler: async ({ page }) => {
            await page.waitForSelector('shreddit-post', { timeout: 30000 }).catch(() => {});
            
            const posts = await page.evaluate(() => {
                const items: any[] = [];
                document.querySelectorAll('shreddit-post').forEach((post: any) => {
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
            
            await Dataset.pushData({ subreddit: input.subreddit, count: posts.length, posts });
            log.info(`Found ${posts.length} posts`);
        }
    });
    
    await crawler.run([{ url }]);
    await Actor.exit();
}
main().catch(e => { console.error(e); process.exit(1); });
