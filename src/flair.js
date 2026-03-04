/**
 * Auto-Flair Manager
 *
 * Classifies posts by content type and applies appropriate flair.
 * Uses keyword matching against configured flair rules.
 */

const fs = require('fs');
const path = require('path');
const { createLogger } = require('./utils/logger');

const logger = createLogger('flair');
const FLAIR_CONFIG = path.join(__dirname, '../config/flairs.json');

class FlairManager {
  constructor(reddit, config) {
    this.reddit = reddit;
    this.config = config;
    this.rules = this.loadRules();
  }

  loadRules() {
    try {
      return JSON.parse(fs.readFileSync(FLAIR_CONFIG, 'utf8'));
    } catch (e) {
      logger.warn('No flair config found, using defaults');
      return {
        flairs: [
          { name: 'Strategy', keywords: ['strategy', 'stacking', 'approach', 'method', 'plan'], cssClass: 'strategy' },
          { name: 'Beginner', keywords: ['beginner', 'new to', 'first card', 'starting', 'help me'], cssClass: 'beginner' },
          { name: 'Discussion', keywords: ['what do you think', 'thoughts on', 'opinions', 'discuss'], cssClass: 'discussion' },
          { name: 'Success Story', keywords: ['success', 'approved', 'got my', 'finally', 'milestone'], cssClass: 'success' },
          { name: 'Question', keywords: ['how do', 'what is', 'can i', 'should i', 'is it'], cssClass: 'question' },
        ],
      };
    }
  }

  classify(post) {
    const text = `${post.title} ${post.selftext || ''}`.toLowerCase();
    let bestMatch = null;
    let bestScore = 0;

    for (const flair of this.rules.flairs) {
      const hits = flair.keywords.filter(kw => text.includes(kw));
      if (hits.length > bestScore) {
        bestScore = hits.length;
        bestMatch = flair;
      }
    }

    return bestMatch;
  }

  async processUnflaired() {
    const posts = await this.reddit.getNewPosts(50);
    const unflaired = posts.filter(p => !p.link_flair_text);
    let count = 0;

    for (const post of unflaired) {
      const flair = this.classify(post);
      if (flair) {
        try {
          await this.reddit.setFlair(post.id, flair.name, flair.cssClass);
          count++;
          logger.info(`Flaired "${post.title}" as ${flair.name}`);
        } catch (e) {
          logger.error(`Flair failed for "${post.title}"`, { error: e.message });
        }
      }
    }

    return count;
  }
}

module.exports = { FlairManager };
