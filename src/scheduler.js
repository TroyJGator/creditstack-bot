/**
 * Content Scheduler — Manages the weekly content calendar
 *
 * Checks the schedule, determines what content is due,
 * loads the appropriate template, and posts to Reddit.
 */

const fs = require('fs');
const path = require('path');
const { loadTemplate, render } = require('./utils/content-templates');
const { createLogger } = require('./utils/logger');

const logger = createLogger('scheduler');

const SCHEDULE_PATH = path.join(__dirname, '../content/weekly-schedule.json');

class Scheduler {
  constructor(reddit, scheduleConfig) {
    this.reddit = reddit;
    this.config = scheduleConfig;
    this.schedule = this.loadSchedule();
  }

  loadSchedule() {
    try {
      return JSON.parse(fs.readFileSync(SCHEDULE_PATH, 'utf8'));
    } catch (e) {
      logger.warn('No weekly schedule found, using defaults');
      return { entries: [] };
    }
  }

  getDayOfWeek() {
    return new Date().toLocaleDateString('en-US', { weekday: 'lowercase' });
  }

  getCurrentHour() {
    // Use configured timezone
    const tz = this.config.timezone || 'America/New_York';
    return parseInt(new Date().toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: tz }));
  }

  getDueContent() {
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
    const hour = this.getCurrentHour();

    return this.schedule.entries.filter(entry => {
      if (entry.dayOfWeek.toLowerCase() !== today) return false;
      if (entry.posted) return false; // Already posted today
      const [postHour] = (entry.time || '09:00').split(':').map(Number);
      return hour >= postHour;
    });
  }

  async runDueContent() {
    const dueItems = this.getDueContent();

    if (dueItems.length === 0) {
      logger.info('No content due for posting');
      return 0;
    }

    let posted = 0;
    for (const item of dueItems) {
      try {
        const template = loadTemplate(item.template);
        const body = render(template, {
          title: item.title,
          category: item.category,
          ...item.vars,
        });

        await this.reddit.submitPost(item.title, body, {
          flairId: item.flairId,
          sendReplies: true,
        });

        item.posted = true;
        item.postedAt = new Date().toISOString();
        posted++;

        logger.info(`Posted: "${item.title}"`, { template: item.template, category: item.category });
      } catch (e) {
        logger.error(`Failed to post: "${item.title}"`, { error: e.message });
      }
    }

    // Save updated schedule
    fs.writeFileSync(SCHEDULE_PATH, JSON.stringify(this.schedule, null, 2));
    return posted;
  }
}

module.exports = { Scheduler };
