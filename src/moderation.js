/**
 * Moderation Assist
 *
 * Monitors posts for potential rule violations and flags them
 * for human moderator review. Never auto-removes content.
 */

const fs = require('fs');
const path = require('path');
const { createLogger } = require('./utils/logger');

const logger = createLogger('moderation');
const RULES_PATH = path.join(__dirname, '../config/moderation-rules.json');

class ModerationAssist {
  constructor(reddit, config) {
    this.reddit = reddit;
    this.config = config;
    this.rules = this.loadRules();
  }

  loadRules() {
    try {
      return JSON.parse(fs.readFileSync(RULES_PATH, 'utf8'));
    } catch (e) {
      return {
        spamPatterns: [
          'dm me', 'check my profile', 'link in bio',
          'guaranteed approval', 'free money', 'act now',
        ],
        minAccountAge: 1, // days
        minKarma: 5,
        maxLinksPerPost: 3,
      };
    }
  }

  evaluatePost(post) {
    const flags = [];
    const text = `${post.title} ${post.selftext || ''}`.toLowerCase();

    // Check spam patterns
    for (const pattern of this.rules.spamPatterns) {
      if (text.includes(pattern.toLowerCase())) {
        flags.push({ reason: 'spam_pattern', detail: pattern, severity: 'medium' });
      }
    }

    // Check excessive links
    const linkCount = (post.selftext || '').match(/https?:\/\//g)?.length || 0;
    if (linkCount > this.rules.maxLinksPerPost) {
      flags.push({ reason: 'excessive_links', detail: `${linkCount} links`, severity: 'low' });
    }

    // Calculate overall score
    const score = flags.reduce((sum, f) => {
      return sum + (f.severity === 'high' ? 3 : f.severity === 'medium' ? 2 : 1);
    }, 0);

    return { flags, score, shouldFlag: score >= (this.config.spamThreshold || 2) };
  }

  async reviewRecent() {
    const posts = await this.reddit.getNewPosts(25);
    let flagged = 0;

    for (const post of posts) {
      const result = this.evaluatePost(post);
      if (result.shouldFlag) {
        logger.warn(`Flagged: "${post.title}"`, {
          score: result.score,
          flags: result.flags.map(f => f.reason),
        });
        flagged++;
        // In a real implementation, this would add to mod queue
        // We flag only — never auto-remove
      }
    }

    return flagged;
  }
}

module.exports = { ModerationAssist };
