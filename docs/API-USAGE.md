# Reddit API Usage

## Overview

CreditStack Bot uses the Reddit API via OAuth2 (`script` application type). This document details our API usage patterns, rate limiting strategy, and compliance approach.

## Authentication

We use Reddit's OAuth2 `script` flow for server-side bots:

```
POST https://www.reddit.com/api/v1/access_token
Authorization: Basic base64(client_id:client_secret)
Content-Type: application/x-www-form-urlencoded

grant_type=password&username=BOT_USERNAME&password=BOT_PASSWORD
```

## Endpoints Used

| Endpoint | Method | Purpose | Frequency |
|----------|--------|---------|-----------|
| `/r/{sub}/new` | GET | Monitor new posts | Every 5 min |
| `/api/submit` | POST | Post scheduled content | 1-2/day |
| `/api/comment` | POST | Community responses | 3-5/day |
| `/api/flair` | POST | Auto-flair posts | As needed |
| `/r/{sub}/about` | GET | Subreddit stats | 1/day |

## Estimated Daily Usage

For a subreddit with <10K subscribers:
- **Read operations**: ~300-500/day (post monitoring, comment checking)
- **Write operations**: ~10-20/day (posts, comments, flair assignments)
- **Total**: ~500-1,000 requests/day

This is well within Reddit's API limits.

## Rate Limiting

Reddit's OAuth API allows **60 requests per minute**. Our implementation:

1. **Token bucket algorithm** with 55 tokens/minute (leaving 5 as headroom)
2. **Request queuing** — excess requests wait in a FIFO queue
3. **Exponential backoff** on 429 responses (starting at 1s, max 60s)
4. **Snoowrap built-in** — we also leverage snoowrap's internal rate limiting

## User Agent

Per Reddit's API rules, we use a descriptive user agent:

```
node:creditstack-bot:v0.1.0 (by /u/CreditStackBot)
```

## Compliance

- Bot account is clearly identified as automated in its profile
- All actions are logged for audit purposes
- Moderation actions flag only — never auto-remove without human review
- Content is curated templates, not AI-generated spam
- Bot respects subreddit rules and Reddit's content policy
