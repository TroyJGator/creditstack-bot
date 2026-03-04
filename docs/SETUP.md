# Setup Guide

## Prerequisites

- Node.js 18 or higher
- A Reddit account for the bot
- Reddit API credentials (see below)

## Getting Reddit API Credentials

1. Go to https://www.reddit.com/prefs/apps
2. Click "create another app..."
3. Select "script" as the application type
4. Fill in the name and description
5. Set the redirect URI to `http://localhost:8080` (required but not used for script apps)
6. Note your `client_id` (under the app name) and `client_secret`

## Installation

```bash
git clone https://github.com/TroyJGator/creditstack-bot.git
cd creditstack-bot
npm install
```

## Configuration

1. Copy environment template:
```bash
cp .env.example .env
```

2. Edit `.env` with your Reddit API credentials

3. Copy config template:
```bash
cp config/config.example.json config/config.json
```

4. Edit `config/config.json` with your subreddit settings

## Running

### Dry Run (recommended first)
```bash
node src/bot.js --dry-run
```

This simulates all actions without making any API calls.

### Production
```bash
node src/bot.js
```

### Specific Features Only
```bash
node src/bot.js --post-only   # Only scheduled posts
node src/bot.js --flair-only  # Only auto-flair
```

## Scheduling with Cron

Add to crontab for automated runs:
```bash
# Run bot every 5 minutes for monitoring
*/5 * * * * cd /path/to/creditstack-bot && node src/bot.js >> logs/bot.log 2>&1

# Run scheduled posts at 9am ET
0 13 * * * cd /path/to/creditstack-bot && node src/bot.js --post-only >> logs/posts.log 2>&1
```
