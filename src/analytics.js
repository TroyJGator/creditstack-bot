/**
 * Analytics Collector
 *
 * Tracks subreddit growth, engagement metrics, and content performance.
 * Stores daily snapshots for trend analysis.
 */

const fs = require('fs');
const path = require('path');
const { createLogger } = require('./utils/logger');

const logger = createLogger('analytics');
const DATA_PATH = path.join(__dirname, '../data/analytics.json');

class Analytics {
  constructor(reddit, config) {
    this.reddit = reddit;
    this.config = config;
  }

  loadData() {
    try {
      if (fs.existsSync(DATA_PATH)) {
        return JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
      }
    } catch (e) { /* ignore */ }
    return { snapshots: [] };
  }

  saveData(data) {
    const dir = path.dirname(DATA_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2));
  }

  async collectDaily() {
    const stats = await this.reddit.getSubredditStats();

    const snapshot = {
      date: new Date().toISOString().slice(0, 10),
      timestamp: new Date().toISOString(),
      subscribers: stats.subscribers,
      activeUsers: stats.active,
    };

    const data = this.loadData();

    // Don't duplicate today's snapshot
    const today = snapshot.date;
    data.snapshots = data.snapshots.filter(s => s.date !== today);
    data.snapshots.push(snapshot);

    // Keep last 365 days
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 365);
    data.snapshots = data.snapshots.filter(s => new Date(s.date) >= cutoff);

    this.saveData(data);

    logger.info('Daily snapshot collected', snapshot);
    return snapshot;
  }

  getGrowthTrend(days = 30) {
    const data = this.loadData();
    const recent = data.snapshots.slice(-days);
    if (recent.length < 2) return null;

    const first = recent[0];
    const last = recent[recent.length - 1];
    return {
      period: `${first.date} to ${last.date}`,
      subscriberGrowth: last.subscribers - first.subscribers,
      growthRate: ((last.subscribers - first.subscribers) / first.subscribers * 100).toFixed(2) + '%',
    };
  }
}

module.exports = { Analytics };
