/**
 * Community Engagement Engine
 *
 * Monitors new posts and provides helpful responses to common
 * credit questions. Uses curated response templates — not AI generation.
 */

const fs = require('fs');
const path = require('path');
const { createLogger } = require('./utils/logger');

const logger = createLogger('engagement');
const RESPONSES_DIR = path.join(__dirname, '../content/responses');

class EngagementEngine {
  constructor(reddit, config) {
    this.reddit = reddit;
    this.config = config;
    this.responses = this.loadResponses();
  }

  loadResponses() {
    const responses = {};
    try {
      const files = fs.readdirSync(RESPONSES_DIR).filter(f => f.endsWith('.md'));
      for (const file of files) {
        const name = path.basename(file, '.md');
        const content = fs.readFileSync(path.join(RESPONSES_DIR, file), 'utf8');
        // Parse front matter (keywords to match)
        const match = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
        if (match) {
          const meta = {};
          match[1].split('\n').forEach(line => {
            const [key, ...val] = line.split(':');
            if (key && val.length) meta[key.trim()] = val.join(':').trim();
          });
          responses[name] = {
            keywords: (meta.keywords || '').split(',').map(k => k.trim().toLowerCase()),
            response: match[2].trim(),
            cooldownHours: parseInt(meta.cooldownHours) || 24,
          };
        }
      }
    } catch (e) {
      logger.warn('Failed to load responses', { error: e.message });
    }
    logger.info(`Loaded ${Object.keys(responses).length} response templates`);
    return responses;
  }

  matchPost(post) {
    const text = `${post.title} ${post.selftext || ''}`.toLowerCase();
    const matches = [];

    for (const [name, template] of Object.entries(this.responses)) {
      const keywordHits = template.keywords.filter(kw => text.includes(kw));
      if (keywordHits.length >= 2) { // Require 2+ keyword matches to reduce false positives
        matches.push({ name, template, score: keywordHits.length });
      }
    }

    return matches.sort((a, b) => b.score - a.score);
  }

  async processNewPosts() {
    const posts = await this.reddit.getNewPosts(25);
    let responses = 0;

    for (const post of posts) {
      const matches = this.matchPost(post);
      if (matches.length > 0) {
        const best = matches[0];
        try {
          await this.reddit.submitComment(post.id, best.template.response);
          responses++;
          logger.info(`Responded to "${post.title}"`, { template: best.name, score: best.score });
        } catch (e) {
          logger.error(`Response failed for "${post.title}"`, { error: e.message });
        }
      }
    }

    return responses;
  }
}

module.exports = { EngagementEngine };
