import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../backend/_generated/api";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { AccountsOverview } from "./AccountsOverview";
import { TransactionsList } from "./TransactionsList";
import { CardsView } from "./CardsView";
import { TransfersView } from "./TransfersView";
import { NotificationsView } from "./NotificationsView";

type View = "dashboard" | "accounts" | "cards" | "transfers" | "transactions" | "notifications" | "profile";

export function Dashboard() {
  const [currentView, setCurrentView] = useState<View>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const user = useQuery(api.users.getCurrentUser);
  const accounts = useQuery(api.accounts.getUserAccounts);
  const totalBalance = useQuery(api.accounts.getTotalBalance);

  if (!user || !accounts || !totalBalance) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const renderContent = () => {
    switch (currentView) {
      case "dashboard":
        return (
          <div className="space-y-6">
            <AccountsOverview />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <TransactionsList limit={5} />
              <div className="bg-white rounded-xl shadow-sm p-6">
                <h3 className="text-lg font-semibold text-slate-900 mb-4">Quick Actions</h3>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setCurrentView("transfers")}
                    className="p-4 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors text-left"
                  >
                    <div className="text-blue-600 text-2xl mb-2">💸</div>
                    <div className="font-medium text-slate-900">Transfer</div>
                    <div className="text-sm text-slate-600">Send money</div>
                  </button>
                  <button
                    onClick={() => setCurrentView("cards")}
                    className="p-4 bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors text-left"
                  >
                    <div className="text-purple-600 text-2xl mb-2">💳</div>
                    <div className="font-medium text-slate-900">Cards</div>
                    <div className="text-sm text-slate-600">Manage cards</div>
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      case "accounts":
        return <AccountsOverview detailed />;
      case "cards":
        return <CardsView />;
      case "transfers":
        return <TransfersView />;
      case "transactions":
        return <TransactionsList />;
      case "notifications":
        return <NotificationsView />;
      default:
        return <AccountsOverview />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar
        currentView={currentView}
        setCurrentView={setCurrentView}
        isOpen={sidebarOpen}
        setIsOpen={setSidebarOpen}
      />
      
      <div className="flex-1 lg:ml-64 flex flex-col min-h-screen">
        <Header
          user={user}
          totalBalance={totalBalance}
          onMenuClick={() => setSidebarOpen(true)}
        />
        
        <main className="flex-1 p-6">
          <div className="max-w-7xl mx-auto">
            {renderContent()}
          </div>
        </main>
      </div>
    </div>
  );
}
