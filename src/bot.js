#!/usr/bin/env node
/**
 * CreditStack Bot — Community management for r/CreditStack
 *
 * Usage:
 *   node src/bot.js              # Run all enabled features
 *   node src/bot.js --dry-run    # Preview actions without executing
 *   node src/bot.js --post-only  # Only run scheduled posts
 *   node src/bot.js --flair-only # Only run auto-flair
 */

require('dotenv').config();
const { createLogger } = require('./utils/logger');
const { RedditClient } = require('./utils/reddit-client');
const { Scheduler } = require('./scheduler');
const { EngagementEngine } = require('./engagement');
const { FlairManager } = require('./flair');
const { ModerationAssist } = require('./moderation');
const { Analytics } = require('./analytics');

const logger = createLogger('bot');

const DRY_RUN = process.argv.includes('--dry-run') || process.env.DRY_RUN === 'true';
const POST_ONLY = process.argv.includes('--post-only');
const FLAIR_ONLY = process.argv.includes('--flair-only');

async function main() {
  logger.info('CreditStack Bot starting...', { dryRun: DRY_RUN });

  // Initialize Reddit client
  const reddit = new RedditClient({
    clientId: process.env.REDDIT_CLIENT_ID,
    clientSecret: process.env.REDDIT_CLIENT_SECRET,
    username: process.env.REDDIT_USERNAME,
    password: process.env.REDDIT_PASSWORD,
    subreddit: process.env.SUBREDDIT || 'CreditStack',
    dryRun: DRY_RUN,
  });

  await reddit.authenticate();
  logger.info('Authenticated with Reddit API');

  // Load configuration
  const config = require('../config/config.json');

  // Initialize modules
  const modules = {};

  if (config.features.scheduledPosts && !FLAIR_ONLY) {
    modules.scheduler = new Scheduler(reddit, config.schedule);
    logger.info('Scheduler loaded');
  }

  if (config.features.autoFlair && !POST_ONLY) {
    modules.flair = new FlairManager(reddit, config.flair || {});
    logger.info('Flair manager loaded');
  }

  if (config.features.communityResponses && !POST_ONLY && !FLAIR_ONLY) {
    modules.engagement = new EngagementEngine(reddit, config.engagement || {});
    logger.info('Engagement engine loaded');
  }

  if (config.features.moderationAssist && !POST_ONLY && !FLAIR_ONLY) {
    modules.moderation = new ModerationAssist(reddit, config.moderation || {});
    logger.info('Moderation assist loaded');
  }

  if (config.features.analytics) {
    modules.analytics = new Analytics(reddit, config.analytics || {});
    logger.info('Analytics loaded');
  }

  // Run active modules
  logger.info(`Running ${Object.keys(modules).length} module(s)...`);

  if (modules.scheduler) {
    const posted = await modules.scheduler.runDueContent();
    logger.info('Scheduler complete', { postsCreated: posted });
  }

  if (modules.flair) {
    const flaired = await modules.flair.processUnflaired();
    logger.info('Flair processing complete', { postsFlaired: flaired });
  }

  if (modules.engagement) {
    const responses = await modules.engagement.processNewPosts();
    logger.info('Engagement complete', { responsesPosted: responses });
  }

  if (modules.moderation) {
    const flagged = await modules.moderation.reviewRecent();
    logger.info('Moderation review complete', { postsFlagged: flagged });
  }

  if (modules.analytics) {
    await modules.analytics.collectDaily();
    logger.info('Analytics collected');
  }

  logger.info('CreditStack Bot run complete');
}

main().catch(err => {
  logger.error('Fatal error', { error: err.message, stack: err.stack });
  process.exit(1);
});
