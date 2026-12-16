# Subscriptions feature (piece 4)

The data layer already supports subscriptions:

- `repository.getSubscribedChannelIds(userId)`
- `repository.setSubscription(userId, channelId, subscribed)`
- Table: `subscriptions` (counter trigger keeps `channels.subscribers_count` in sync)

Add here in piece 4:

- `useSubscriptions(userId)` hook (subscribed channel list, feed query)
- Subscriptions feed page at `/feed/subscriptions` (currently a coming-soon page)
- Notification bell dropdown at `/feed/notifications` (currently a coming-soon page)
