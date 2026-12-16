# Subscriptions feature

Status: built.

- `SubscriptionsPage` (`/feed/subscriptions`): latest videos from subscribed channels (one row per subscribed channel, then newest first), channel chips to filter, and an empty state when nothing is subscribed.
- Subscribe/unsubscribe is on the watch page and channel pages.
- Notifications about new uploads from subscribed channels appear on `/notifications` (demo templates from `DEMO_NOTIFICATIONS`; Supabase trigger `notify_new_video`).
- Data: `getSubscribedChannelIds`, `setSubscription`, `listSubscriptionVideos`.
