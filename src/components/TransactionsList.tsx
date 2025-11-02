import { useQuery } from "convex/react";
import { api } from "../../backend/_generated/api";

interface TransactionsListProps {
  limit?: number;
  accountId?: string;
}

export function TransactionsList({ limit, accountId }: TransactionsListProps) {
  const transactions = useQuery(api.transactions.getUserTransactions, {
    limit,
    accountId: accountId as any,
  });

  if (!transactions) {
    return <div className="animate-pulse bg-white rounded-xl h-64"></div>;
  }

  return (
    <div className="bg-white rounded-xl shadow-sm">
      <div className="p-6 border-b border-slate-200">
        <h3 className="text-lg font-semibold text-slate-900">
          Recent Transactions
        </h3>
      </div>
      
      <div className="divide-y divide-slate-200">
        {transactions.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            <div className="text-4xl mb-4">📊</div>
            <p>No transactions yet</p>
          </div>
        ) : (
          transactions.map((transaction) => (
            <TransactionItem key={transaction._id} transaction={transaction} />
          ))
        )}
      </div>
      
      {limit && transactions.length >= limit && (
        <div className="p-4 border-t border-slate-200">
          <button className="w-full text-blue-600 hover:text-blue-700 font-medium">
            View All Transactions
          </button>
        </div>
      )}
    </div>
  );
}

function TransactionItem({ transaction }: { transaction: any }) {
  const getTransactionIcon = (type: string) => {
    switch (type) {
      case "deposit": return "💰";
      case "withdrawal": return "💸";
      case "transfer": return "🔄";
      case "payment": return "💳";
      case "interest": return "📈";
      case "fee": return "📋";
      default: return "💰";
    }
  };

  const getAmountColor = (type: string, amount: number) => {
    if (type === "deposit" || (type === "transfer" && amount > 0)) {
      return "text-green-600";
    }
    return "text-red-600";
  };

  const formatAmount = (amount: number, type: string) => {
    const sign = type === "deposit" || (type === "transfer" && amount > 0) ? "+" : "-";
    return `${sign}$${Math.abs(amount).toFixed(2)}`;
  };

  return (
    <div className="p-4 hover:bg-slate-50 transition-colors">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center">
            <span className="text-lg">{getTransactionIcon(transaction.type)}</span>
          </div>
          <div>
            <p className="font-medium text-slate-900">{transaction.description}</p>
            <div className="flex items-center space-x-2 text-sm text-slate-500">
              <span className="capitalize">{transaction.type}</span>
              <span>•</span>
              <span>{transaction.account?.name}</span>
              <span>•</span>
              <span>{new Date(transaction._creationTime).toLocaleDateString()}</span>
            </div>
          </div>
        </div>
        <div className="text-right">
          <p className={`font-semibold ${getAmountColor(transaction.type, transaction.amount)}`}>
            {formatAmount(transaction.amount, transaction.type)}
          </p>
          <p className="text-sm text-slate-500">
            Balance: ${transaction.balanceAfter.toFixed(2)}
          </p>
        </div>
      </div>
    </div>
  );
}
