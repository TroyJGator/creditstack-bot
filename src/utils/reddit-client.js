/**
 * Reddit API client wrapper with rate limiting
 *
 * Wraps snoowrap with additional rate limiting, retry logic,
 * and dry-run support for safe development.
 */

const Snoowrap = require('snoowrap');
const { RateLimiter } = require('./rate-limiter');
const { createLogger } = require('./logger');

const logger = createLogger('reddit-client');

class RedditClient {
  constructor(options) {
    this.clientId = options.clientId;
    this.clientSecret = options.clientSecret;
    this.username = options.username;
    this.password = options.password;
    this.subreddit = options.subreddit;
    this.dryRun = options.dryRun || false;
    this.client = null;
    this.rateLimiter = new RateLimiter({
      maxRequests: 55, // Stay under Reddit's 60/min limit
      windowMs: 60000,
    });
  }

  async authenticate() {
    if (this.dryRun) {
      logger.info('Dry run mode — skipping Reddit authentication');
      return;
    }

    this.client = new Snoowrap({
      userAgent: `node:creditstack-bot:v0.1.0 (by /u/${this.username})`,
      clientId: this.clientId,
      clientSecret: this.clientSecret,
      username: this.username,
      password: this.password,
    });

    // Configure snoowrap
    this.client.config({
      requestDelay: 1100, // ~55 requests per minute
      continueAfterRatelimitError: true,
      retryErrorCodes: [502, 503, 504, 522],
      maxRetryAttempts: 3,
    });

    // Verify authentication
    const me = await this.client.getMe();
    logger.info(`Authenticated as /u/${me.name}`);
  }

  async getSubreddit() {
    await this.rateLimiter.acquire();
    return this.client.getSubreddit(this.subreddit);
  }

  async getNewPosts(limit = 25) {
    if (this.dryRun) {
      logger.info(`[DRY RUN] Would fetch ${limit} new posts from r/${this.subreddit}`);
      return [];
    }
    await this.rateLimiter.acquire();
    const sub = this.client.getSubreddit(this.subreddit);
    return sub.getNew({ limit });
  }

  async submitPost(title, body, options = {}) {
    if (this.dryRun) {
      logger.info(`[DRY RUN] Would post: "${title}" to r/${this.subreddit}`);
      return { id: 'dry-run', title };
    }
    await this.rateLimiter.acquire();
    const sub = this.client.getSubreddit(this.subreddit);
    return sub.submitSelfpost({
      title,
      text: body,
      ...options,
    });
  }

  async submitComment(postId, body) {
    if (this.dryRun) {
      logger.info(`[DRY RUN] Would comment on ${postId}: "${body.slice(0, 50)}..."`);
      return { id: 'dry-run' };
    }
    await this.rateLimiter.acquire();
    const post = this.client.getSubmission(postId);
    return post.reply(body);
  }

  async setFlair(postId, flairText, flairCssClass) {
    if (this.dryRun) {
      logger.info(`[DRY RUN] Would set flair "${flairText}" on ${postId}`);
      return;
    }
    await this.rateLimiter.acquire();
    const post = this.client.getSubmission(postId);
    return post.selectFlair({ flair_template_id: flairCssClass, text: flairText });
  }

  async getSubredditStats() {
    if (this.dryRun) return { subscribers: 0, active: 0 };
    await this.rateLimiter.acquire();
    const sub = await this.client.getSubreddit(this.subreddit).fetch();
    return {
      subscribers: sub.subscribers,
      active: sub.active_user_count,
      title: sub.title,
      description: sub.public_description,
    };
  }
}

module.exports = { RedditClient };
