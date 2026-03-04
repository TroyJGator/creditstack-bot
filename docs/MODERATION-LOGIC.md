# Moderation Logic

## Core Principle: Flag Only, Never Auto-Remove

The bot assists moderators by identifying potentially problematic content. It **never** removes or bans automatically. All flagged content goes to the mod queue for human review.

## What Gets Flagged

### Spam Patterns
Posts containing known spam phrases are flagged:
- "DM me", "check my profile", "link in bio"
- "Guaranteed approval", "free money"
- CPN/synthetic identity mentions (illegal activity)
- Tradeline selling promotion

### Excessive Links
Posts with more than 3 links are flagged for review (configurable).

### Low-Quality Indicators
- Very short posts with no context
- All-caps titles
- Duplicate content (same user posting similar content repeatedly)

## Scoring System

Each flag has a severity:
- **High (3 points)**: Likely spam or rule violation
- **Medium (2 points)**: Possibly problematic
- **Low (1 point)**: Minor concern

Posts with a total score >= 2 (configurable via `spamThreshold`) are flagged.

## What Does NOT Get Flagged

- Legitimate questions, even basic ones
- Strategy discussions mentioning specific cards
- Links to reputable sources (credit bureaus, government sites)
- Success stories and data points

## Transparency

All moderation actions are logged with:
- Timestamp
- Post details
- Flags triggered
- Score
- Whether the post was ultimately approved or removed by a human mod
