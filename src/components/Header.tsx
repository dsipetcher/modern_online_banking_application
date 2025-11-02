import { useQuery } from "convex/react";
import { api } from "../../backend/_generated/api";

interface HeaderProps {
  user: any;
  totalBalance: any;
  onMenuClick: () => void;
}

export function Header({ user, totalBalance, onMenuClick }: HeaderProps) {
  const unreadCount = useQuery(api.notifications.getUnreadCount);

  return (
    <header className="bg-white border-b border-slate-200 px-6 py-4">
      <div className="flex items-center justify-between">
        {/* Mobile menu button */}
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-lg hover:bg-slate-100"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        {/* Welcome message */}
        <div className="hidden lg:block">
          <h2 className="text-xl font-semibold text-slate-900">
            Welcome back, {user.profile?.firstName}!
          </h2>
          <p className="text-slate-600">
            Total Balance: <span className="font-semibold text-green-600">
              ${totalBalance.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </span>
          </p>
        </div>

        {/* User info */}
        <div className="flex items-center space-x-4">
          {/* Notifications */}
          <div className="relative">
            <button className="p-2 rounded-lg hover:bg-slate-100 relative">
              <svg className="w-6 h-6 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-5 5v-5zM11 19H7a2 2 0 01-2-2V7a2 2 0 012-2h5m4 0v6m0 0l3-3m-3 3l-3-3" />
              </svg>
              {unreadCount && unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>
          </div>

          {/* User avatar */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full flex items-center justify-center">
              <span className="text-white font-semibold">
                {user.profile?.firstName?.[0]}{user.profile?.lastName?.[0]}
              </span>
            </div>
            <div className="hidden md:block">
              <p className="text-sm font-medium text-slate-900">
                {user.profile?.firstName} {user.profile?.lastName}
              </p>
              <p className="text-xs text-slate-500">{user.email}</p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
