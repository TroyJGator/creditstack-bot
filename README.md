# CreditStack Bot

Community management and engagement bot for [r/CreditStack](https://reddit.com/r/CreditStack) — a subreddit dedicated to credit stacking strategies, credit building education, and responsible credit management.

## What It Does

CreditStack Bot automates community management tasks for the r/CreditStack subreddit:

- **Scheduled Content Posting** — Publishes educational content on a weekly calendar (strategy guides, beginner tips, discussion threads)
- **Community Engagement** — Monitors and responds to common credit questions with helpful, sourced answers
- **Flair Management** — Auto-flairs posts based on content type (Strategy, Beginner, Discussion, Success Story)
- **Weekly Threads** — Generates recurring community threads (Wins Wednesday, FAQ Friday, Strategy Saturday)
- **Moderation Assist** — Flags potential spam, off-topic posts, and rule violations for human review
- **Analytics** — Tracks community growth, engagement metrics, and top-performing content

## Architecture

```
creditstack-bot/
├── src/
│   ├── bot.js              # Main bot entry point
│   ├── scheduler.js        # Content scheduling engine
│   ├── engagement.js       # Community response logic
│   ├── flair.js            # Auto-flair classification
│   ├── moderation.js       # Spam detection + rule enforcement
│   ├── analytics.js        # Metrics collection + reporting
│   └── utils/
│       ├── reddit-client.js    # Reddit API wrapper (PRAW-compatible)
│       ├── rate-limiter.js     # Respects Reddit API rate limits
│       ├── content-templates.js # Post/comment templates
│       └── logger.js           # Structured logging
├── content/
│   ├── weekly-schedule.json    # Content calendar
│   ├── templates/              # Post templates by category
│   │   ├── strategy-guide.md
│   │   ├── beginner-tip.md
│   │   ├── discussion-thread.md
│   │   └── weekly-recurring.md
│   └── responses/              # Auto-response templates
│       ├── credit-score-basics.md
│       ├── first-card-advice.md
│       └── stacking-101.md
├── config/
│   ├── config.example.json     # Configuration template
│   ├── flairs.json             # Flair rules and keywords
│   ├── moderation-rules.json   # AutoMod-style rule definitions
│   └── schedule.json           # Posting schedule (times, frequencies)
├── tests/
│   ├── scheduler.test.js
│   ├── engagement.test.js
│   ├── flair.test.js
│   └── moderation.test.js
├── docs/
│   ├── SETUP.md                # Installation and configuration
│   ├── CONTENT-STRATEGY.md     # How the content calendar works
│   ├── API-USAGE.md            # Reddit API integration details
│   └── MODERATION-LOGIC.md     # How auto-moderation works
├── .env.example
├── package.json
└── LICENSE
```

## Design Principles

1. **Human-in-the-loop** — The bot assists moderators, it doesn't replace them. Flagged content goes to a review queue; the bot never bans or removes without human approval.

2. **Rate limit compliance** — Strictly adheres to Reddit API rate limits (60 requests/minute for OAuth). Includes exponential backoff and request queuing.

3. **Content quality** — All auto-generated content uses curated templates reviewed by the subreddit team. No AI-generated spam — every post template is hand-written and approved.

4. **Transparency** — Bot actions are logged and the bot account is clearly identified as automated in its profile and flair.

5. **Educational focus** — r/CreditStack exists to help people learn credit strategies. The bot prioritizes helpful, accurate information over engagement metrics.

## Reddit API Usage

This bot uses the Reddit API via OAuth2 (`script` application type):

- **Read operations**: Monitoring new posts, checking flairs, reading comments
- **Write operations**: Posting scheduled content, applying flairs, posting auto-responses
- **Moderation**: Flagging posts for review (mod queue), flair assignment

**Estimated API usage**: ~500-1,000 requests/day for a subreddit of <10K members.

### Rate Limiting Strategy

```
┌─────────────────────────────────────────┐
│           Request Queue                  │
│  ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐      │
│  │ Req │ │ Req │ │ Req │ │ Req │ ...   │
│  └──┬──┘ └──┬──┘ └──┬──┘ └──┬──┘      │
│     └───────┴───────┴───────┘           │
│              ▼                           │
│     ┌──────────────┐                    │
│     │ Rate Limiter │ 60 req/min max     │
│     │  + Backoff   │ Token bucket       │
│     └──────┬───────┘                    │
│            ▼                             │
│     ┌──────────────┐                    │
│     │  Reddit API  │                    │
│     └──────────────┘                    │
└─────────────────────────────────────────┘
```

## Content Calendar

The bot manages a structured weekly content calendar:

| Day | Thread Type | Description |
|-----|------------|-------------|
| Monday | Strategy Deep Dive | In-depth credit stacking strategy post |
| Wednesday | Wins Wednesday | Community success stories thread |
| Thursday | Beginner Q&A | Open thread for newcomers |
| Friday | FAQ Friday | Addresses most-asked questions from the week |
| Saturday | Strategy Saturday | Advanced discussion for experienced stackers |

## Setup

```bash
# Clone the repo
git clone https://github.com/TroyJGator/creditstack-bot.git
cd creditstack-bot

# Install dependencies
npm install

# Configure
cp .env.example .env
# Edit .env with your Reddit API credentials

cp config/config.example.json config/config.json
# Edit config.json with your subreddit settings

# Run in dry-run mode (no API calls)
node src/bot.js --dry-run

# Run for real
node src/bot.js
```

## Configuration

```json
{
  "subreddit": "CreditStack",
  "botAccount": "CreditStackBot",
  "features": {
    "scheduledPosts": true,
    "autoFlair": true,
    "communityResponses": true,
    "moderationAssist": true,
    "analytics": true
  },
  "schedule": {
    "timezone": "America/New_York",
    "postTimes": {
      "monday": "09:00",
      "wednesday": "09:00",
      "thursday": "12:00",
      "friday": "09:00",
      "saturday": "10:00"
    }
  },
  "moderation": {
    "flagOnly": true,
    "autoRemove": false,
    "spamThreshold": 0.85
  }
}
```

## Tech Stack

- **Runtime**: Node.js 18+
- **Reddit API**: [snoowrap](https://github.com/not-an-aardvark/snoowrap) (Reddit API wrapper)
- **Scheduling**: node-cron
- **Logging**: winston
- **Testing**: jest

## Status

**In Development** — Currently building out the core scheduling and content posting features. Community engagement and moderation assist modules are planned for v2.

### Roadmap

- [x] Project structure and architecture
- [x] Content calendar and templates
- [ ] Reddit API client with rate limiting
- [ ] Scheduled content posting (v1.0)
- [ ] Auto-flair classification (v1.1)
- [ ] Community response engine (v1.2)
- [ ] Moderation assist (v2.0)
- [ ] Analytics dashboard (v2.1)

## License

MIT

## Contributing

This bot is purpose-built for r/CreditStack. If you're building a similar community management bot, feel free to fork and adapt. PRs welcome for bug fixes and improvements.
