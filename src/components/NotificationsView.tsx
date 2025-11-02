import { useQuery, useMutation } from "convex/react";
import { api } from "../../backend/_generated/api";
import { toast } from "sonner";

export function NotificationsView() {
  const notifications = useQuery(api.notifications.getUserNotifications, {});
  const unreadCount = useQuery(api.notifications.getUnreadCount);
  const markAsRead = useMutation(api.notifications.markNotificationAsRead);
  const markAllAsRead = useMutation(api.notifications.markAllNotificationsAsRead);

  const handleMarkAsRead = async (notificationId: string) => {
    try {
      await markAsRead({ notificationId: notificationId as any });
    } catch (error) {
      toast.error("Failed to mark notification as read");
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllAsRead();
      toast.success("All notifications marked as read");
    } catch (error) {
      toast.error("Failed to mark all notifications as read");
    }
  };

  if (!notifications) {
    return <div className="animate-pulse bg-white rounded-xl h-64"></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Notifications</h2>
          {unreadCount && unreadCount > 0 && (
            <p className="text-slate-600">{unreadCount} unread notifications</p>
          )}
        </div>
        {unreadCount && unreadCount > 0 && (
          <button
            onClick={handleMarkAllAsRead}
            className="text-blue-600 hover:text-blue-700 font-medium"
          >
            Mark all as read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center">
          <div className="text-6xl mb-4">🔔</div>
          <h3 className="text-xl font-semibold text-slate-900 mb-2">No Notifications</h3>
          <p className="text-slate-600">You're all caught up!</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm divide-y divide-slate-200">
          {notifications.map((notification) => (
            <NotificationItem
              key={notification._id}
              notification={notification}
              onMarkAsRead={handleMarkAsRead}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function NotificationItem({ notification, onMarkAsRead }: { 
  notification: any; 
  onMarkAsRead: (id: string) => void; 
}) {
  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "transaction": return "💰";
      case "security": return "🔒";
      case "account": return "🏦";
      case "promotion": return "🎉";
      case "system": return "⚙️";
      default: return "🔔";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high": return "border-l-red-500";
      case "medium": return "border-l-yellow-500";
      case "low": return "border-l-green-500";
      default: return "border-l-gray-500";
    }
  };

  return (
    <div
      className={`p-4 border-l-4 ${getPriorityColor(notification.priority)} ${
        !notification.isRead ? "bg-blue-50" : "hover:bg-slate-50"
      } transition-colors cursor-pointer`}
      onClick={() => !notification.isRead && onMarkAsRead(notification._id)}
    >
      <div className="flex items-start space-x-4">
        <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center flex-shrink-0">
          <span className="text-lg">{getNotificationIcon(notification.type)}</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h4 className={`font-medium ${!notification.isRead ? "text-slate-900" : "text-slate-700"}`}>
                {notification.title}
              </h4>
              <p className={`text-sm mt-1 ${!notification.isRead ? "text-slate-700" : "text-slate-500"}`}>
                {notification.message}
              </p>
              <div className="flex items-center space-x-2 mt-2 text-xs text-slate-500">
                <span className="capitalize">{notification.type}</span>
                <span>•</span>
                <span>{new Date(notification._creationTime).toLocaleString()}</span>
                <span>•</span>
                <span className="capitalize">{notification.priority} priority</span>
              </div>
            </div>
            {!notification.isRead && (
              <div className="w-2 h-2 bg-blue-600 rounded-full flex-shrink-0 mt-2"></div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
