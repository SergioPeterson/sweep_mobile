import { NotificationList } from '@/components/notifications/NotificationList';

export default function AdminNotificationsScreen() {
  return (
    <NotificationList
      title="Notifications"
      description="Trust reviews, disputes, payout failures, and other operational alerts appear here."
    />
  );
}
