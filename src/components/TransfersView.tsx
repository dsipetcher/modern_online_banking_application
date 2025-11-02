import { useQuery, useMutation } from "convex/react";
import { api } from "../../backend/_generated/api";
import { useState } from "react";
import { toast } from "sonner";

export function TransfersView() {
  const transfers = useQuery(api.transfers.getUserTransfers, {});
  const [showTransferForm, setShowTransferForm] = useState(false);

  if (!transfers) {
    return <div className="animate-pulse bg-white rounded-xl h-64"></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-900">Transfers</h2>
        <button
          onClick={() => setShowTransferForm(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
        >
          + New Transfer
        </button>
      </div>

      {/* Quick Transfer Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          onClick={() => setShowTransferForm(true)}
          className="bg-white rounded-xl p-6 border-2 border-dashed border-slate-300 hover:border-blue-400 hover:bg-blue-50 transition-colors text-center"
        >
          <div className="text-3xl mb-2">💸</div>
          <h3 className="font-semibold text-slate-900">Send Money</h3>
          <p className="text-sm text-slate-600">Transfer to another account</p>
        </button>
        
        <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-xl p-6 text-white">
          <div className="text-3xl mb-2">📱</div>
          <h3 className="font-semibold">Quick Pay</h3>
          <p className="text-sm text-green-100">Coming Soon</p>
        </div>
        
        <div className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl p-6 text-white">
          <div className="text-3xl mb-2">🔄</div>
          <h3 className="font-semibold">Recurring</h3>
          <p className="text-sm text-purple-100">Coming Soon</p>
        </div>
      </div>

      {/* Transfer History */}
      <div className="bg-white rounded-xl shadow-sm">
        <div className="p-6 border-b border-slate-200">
          <h3 className="text-lg font-semibold text-slate-900">Transfer History</h3>
        </div>
        
        <div className="divide-y divide-slate-200">
          {transfers.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              <div className="text-4xl mb-4">💸</div>
              <p>No transfers yet</p>
            </div>
          ) : (
            transfers.map((transfer) => (
              <TransferItem key={transfer._id} transfer={transfer} />
            ))
          )}
        </div>
      </div>

      {showTransferForm && (
        <TransferModal onClose={() => setShowTransferForm(false)} />
      )}
    </div>
  );
}

function TransferItem({ transfer }: { transfer: any }) {
  return (
    <div className="p-4 hover:bg-slate-50 transition-colors">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
            transfer.direction === "sent" ? "bg-red-100" : "bg-green-100"
          }`}>
            <span className="text-lg">
              {transfer.direction === "sent" ? "📤" : "📥"}
            </span>
          </div>
          <div>
            <p className="font-medium text-slate-900">
              {transfer.direction === "sent" ? "Sent to" : "Received from"} {
                transfer.direction === "sent" 
                  ? transfer.toAccount?.name 
                  : transfer.fromAccount?.name
              }
            </p>
            <div className="flex items-center space-x-2 text-sm text-slate-500">
              <span>{transfer.description}</span>
              <span>•</span>
              <span>{new Date(transfer._creationTime).toLocaleDateString()}</span>
              <span>•</span>
              <span className={`capitalize px-2 py-1 rounded-full text-xs ${
                transfer.status === "completed" 
                  ? "bg-green-100 text-green-800"
                  : transfer.status === "pending"
                  ? "bg-yellow-100 text-yellow-800"
                  : "bg-red-100 text-red-800"
              }`}>
                {transfer.status}
              </span>
            </div>
          </div>
        </div>
        <div className="text-right">
          <p className={`font-semibold ${
            transfer.direction === "sent" ? "text-red-600" : "text-green-600"
          }`}>
            {transfer.direction === "sent" ? "-" : "+"}${transfer.amount.toFixed(2)}
          </p>
          <p className="text-sm text-slate-500">
            Ref: {transfer.reference}
          </p>
        </div>
      </div>
    </div>
  );
}

function TransferModal({ onClose }: { onClose: () => void }) {
  const accounts = useQuery(api.accounts.getUserAccounts);
  const createTransfer = useMutation(api.transfers.createTransfer);
  const searchAccounts = useQuery(api.transfers.searchAccounts, { query: "" });
  
  const [fromAccountId, setFromAccountId] = useState("");
  const [toAccountId, setToAccountId] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [transferType, setTransferType] = useState<"internal" | "external">("internal");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromAccountId || !toAccountId || !amount || !description) {
      toast.error("Please fill in all fields");
      return;
    }

    if (fromAccountId === toAccountId) {
      toast.error("Cannot transfer to the same account");
      return;
    }

    const transferAmount = parseFloat(amount);
    if (transferAmount <= 0) {
      toast.error("Transfer amount must be greater than 0");
      return;
    }

    setIsLoading(true);
    try {
      await createTransfer({
        fromAccountId: fromAccountId as any,
        toAccountId: toAccountId as any,
        amount: transferAmount,
        description,
      });
      toast.success("Transfer completed successfully!");
      onClose();
    } catch (error: any) {
      toast.error(error.message || "Failed to complete transfer");
    } finally {
      setIsLoading(false);
    }
  };

  if (!accounts) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl p-8 w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-semibold text-slate-900">New Transfer</h3>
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
              Transfer Type
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTransferType("internal")}
                className={`p-3 rounded-lg border text-sm font-medium transition-colors ${
                  transferType === "internal"
                    ? "border-blue-500 bg-blue-50 text-blue-700"
                    : "border-slate-300 text-slate-700 hover:bg-slate-50"
                }`}
              >
                My Accounts
              </button>
              <button
                type="button"
                onClick={() => setTransferType("external")}
                className={`p-3 rounded-lg border text-sm font-medium transition-colors ${
                  transferType === "external"
                    ? "border-blue-500 bg-blue-50 text-blue-700"
                    : "border-slate-300 text-slate-700 hover:bg-slate-50"
                }`}
              >
                Other Users
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              From Account
            </label>
            <select
              value={fromAccountId}
              onChange={(e) => setFromAccountId(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
              required
            >
              <option value="">Select source account</option>
              {accounts.map((account) => (
                <option key={account._id} value={account._id}>
                  {account.name} - ${account.balance.toFixed(2)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              To Account
            </label>
            <select
              value={toAccountId}
              onChange={(e) => setToAccountId(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
              required
            >
              <option value="">Select destination account</option>
              {transferType === "internal" ? (
                accounts
                  .filter(account => account._id !== fromAccountId)
                  .map((account) => (
                    <option key={account._id} value={account._id}>
                      {account.name} - ${account.balance.toFixed(2)}
                    </option>
                  ))
              ) : (
                searchAccounts?.map((account) => (
                  <option key={account._id} value={account._id}>
                    {account.name} - {account.ownerName}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Amount
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-500">$</span>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full pl-8 pr-4 py-3 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                placeholder="0.00"
                min="0.01"
                step="0.01"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
              placeholder="What's this transfer for?"
              required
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
              {isLoading ? "Processing..." : "Send Transfer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
