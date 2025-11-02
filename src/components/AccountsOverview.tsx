import { useQuery, useMutation } from "convex/react";
import { api } from "../../backend/_generated/api";
import { useState } from "react";
import { toast } from "sonner";

interface AccountsOverviewProps {
  detailed?: boolean;
}

export function AccountsOverview({ detailed = false }: AccountsOverviewProps) {
  const accounts = useQuery(api.accounts.getUserAccounts);
  const totalBalance = useQuery(api.accounts.getTotalBalance);
  const [showCreateForm, setShowCreateForm] = useState(false);

  if (!accounts || !totalBalance) {
    return <div className="animate-pulse bg-white rounded-xl h-48"></div>;
  }

  return (
    <div className="space-y-6">
      {/* Balance Overview */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-8 text-white">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-blue-100 mb-2">Total Balance</p>
            <h2 className="text-4xl font-bold mb-4">
              ${totalBalance.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </h2>
            <div className="flex items-center space-x-4 text-sm text-blue-100">
              <span>{totalBalance.accounts} Accounts</span>
              <span>•</span>
              <span>USD</span>
            </div>
          </div>
          <div className="text-right">
            <div className="bg-white/20 rounded-lg p-3">
              <div className="text-2xl mb-1">📈</div>
              <div className="text-xs">+2.5%</div>
            </div>
          </div>
        </div>
      </div>

      {/* Accounts Grid */}
      <div>
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-semibold text-slate-900">Your Accounts</h3>
          <button
            onClick={() => setShowCreateForm(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
          >
            + Add Account
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {accounts.map((account) => (
            <AccountCard key={account._id} account={account} detailed={detailed} />
          ))}
        </div>
      </div>

      {/* Create Account Modal */}
      {showCreateForm && (
        <CreateAccountModal onClose={() => setShowCreateForm(false)} />
      )}
    </div>
  );
}

function AccountCard({ account, detailed }: { account: any; detailed: boolean }) {
  const getAccountIcon = (type: string) => {
    switch (type) {
      case "checking": return "🏦";
      case "savings": return "💰";
      case "investment": return "📈";
      case "credit": return "💳";
      default: return "🏦";
    }
  };

  const getAccountColor = (type: string) => {
    switch (type) {
      case "checking": return "from-blue-500 to-blue-600";
      case "savings": return "from-green-500 to-green-600";
      case "investment": return "from-purple-500 to-purple-600";
      case "credit": return "from-red-500 to-red-600";
      default: return "from-gray-500 to-gray-600";
    }
  };

  return (
    <div className={`bg-gradient-to-br ${getAccountColor(account.accountType)} rounded-xl p-6 text-white`}>
      <div className="flex justify-between items-start mb-4">
        <div>
          <div className="text-2xl mb-2">{getAccountIcon(account.accountType)}</div>
          <h4 className="font-semibold text-lg">{account.name}</h4>
          <p className="text-white/80 text-sm capitalize">{account.accountType}</p>
        </div>
        <div className="text-right">
          <p className="text-white/80 text-sm">Balance</p>
          <p className="text-2xl font-bold">
            ${account.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </p>
        </div>
      </div>
      
      {detailed && (
        <div className="border-t border-white/20 pt-4 mt-4">
          <div className="flex justify-between text-sm text-white/80">
            <span>Account Number</span>
            <span>****{account.accountNumber.slice(-4)}</span>
          </div>
          {account.interestRate && (
            <div className="flex justify-between text-sm text-white/80 mt-1">
              <span>Interest Rate</span>
              <span>{(account.interestRate * 100).toFixed(2)}%</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function CreateAccountModal({ onClose }: { onClose: () => void }) {
  const [accountType, setAccountType] = useState<"checking" | "savings" | "investment">("checking");
  const [name, setName] = useState("");
  const [initialBalance, setInitialBalance] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const createAccount = useMutation(api.accounts.createAccount);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) {
      toast.error("Please enter an account name");
      return;
    }

    setIsLoading(true);
    try {
      await createAccount({
        accountType,
        name,
        initialBalance: initialBalance ? parseFloat(initialBalance) : undefined,
      });
      toast.success("Account created successfully!");
      onClose();
    } catch (error) {
      toast.error("Failed to create account");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl p-8 w-full max-w-md">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-semibold text-slate-900">Create New Account</h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Account Type
            </label>
            <select
              value={accountType}
              onChange={(e) => setAccountType(e.target.value as any)}
              className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
            >
              <option value="checking">Checking Account</option>
              <option value="savings">Savings Account</option>
              <option value="investment">Investment Account</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Account Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
              placeholder="e.g., Emergency Fund"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Initial Balance (Optional)
            </label>
            <input
              type="number"
              value={initialBalance}
              onChange={(e) => setInitialBalance(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
              placeholder="0.00"
              min="0"
              step="0.01"
            />
          </div>

          <div className="flex space-x-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-colors disabled:opacity-50"
            >
              {isLoading ? "Creating..." : "Create Account"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
