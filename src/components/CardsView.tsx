import { useQuery, useMutation } from "convex/react";
import { api } from "../../backend/_generated/api";
import { useState } from "react";
import { toast } from "sonner";

export function CardsView() {
  const cards = useQuery(api.cards.getUserCards);
  const [showCreateForm, setShowCreateForm] = useState(false);

  if (!cards) {
    return <div className="animate-pulse bg-white rounded-xl h-64"></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-900">Your Cards</h2>
        <button
          onClick={() => setShowCreateForm(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
        >
          + Add Card
        </button>
      </div>

      {cards.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center">
          <div className="text-6xl mb-4">💳</div>
          <h3 className="text-xl font-semibold text-slate-900 mb-2">No Cards Yet</h3>
          <p className="text-slate-600 mb-6">Add your first card to get started</p>
          <button
            onClick={() => setShowCreateForm(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
          >
            Add Your First Card
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {cards.map((card) => (
            <CardComponent key={card._id} card={card} />
          ))}
        </div>
      )}

      {showCreateForm && (
        <CreateCardModal onClose={() => setShowCreateForm(false)} />
      )}
    </div>
  );
}

function CardComponent({ card }: { card: any }) {
  const toggleFreeze = useMutation(api.cards.toggleCardFreeze);
  const [isLoading, setIsLoading] = useState(false);

  const handleToggleFreeze = async () => {
    setIsLoading(true);
    try {
      await toggleFreeze({
        cardId: card._id,
        freeze: !card.isFrozen,
      });
      toast.success(card.isFrozen ? "Card unfrozen" : "Card frozen");
    } catch (error) {
      toast.error("Failed to update card");
    } finally {
      setIsLoading(false);
    }
  };

  const getCardColor = (provider: string) => {
    switch (provider) {
      case "visa": return "from-blue-600 to-blue-800";
      case "mastercard": return "from-red-600 to-red-800";
      case "amex": return "from-green-600 to-green-800";
      default: return "from-gray-600 to-gray-800";
    }
  };

  return (
    <div className="relative">
      {/* Card */}
      <div className={`bg-gradient-to-br ${getCardColor(card.cardProvider)} rounded-2xl p-6 text-white aspect-[1.6/1] relative overflow-hidden`}>
        {card.isFrozen && (
          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
            <div className="text-center">
              <div className="text-4xl mb-2">🧊</div>
              <p className="font-semibold">Card Frozen</p>
            </div>
          </div>
        )}
        
        <div className="flex justify-between items-start mb-8">
          <div>
            <p className="text-white/80 text-sm">{card.cardName}</p>
            <p className="text-white/60 text-xs capitalize">{card.cardType} Card</p>
          </div>
          <div className="text-right">
            <p className="text-white/80 text-xs uppercase tracking-wider">{card.cardProvider}</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <p className="text-white/60 text-xs mb-1">Card Number</p>
            <p className="font-mono text-lg tracking-wider">
              **** **** **** {card.cardNumber.slice(-4)}
            </p>
          </div>
          
          <div className="flex justify-between">
            <div>
              <p className="text-white/60 text-xs mb-1">Expires</p>
              <p className="font-mono">{card.expiryDate}</p>
            </div>
            <div>
              <p className="text-white/60 text-xs mb-1">CVV</p>
              <p className="font-mono">***</p>
            </div>
          </div>
        </div>
      </div>

      {/* Card Actions */}
      <div className="mt-4 bg-white rounded-lg p-4 shadow-sm">
        <div className="flex justify-between items-center mb-3">
          <span className="font-medium text-slate-900">Card Controls</span>
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
            card.isActive ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
          }`}>
            {card.isActive ? "Active" : "Inactive"}
          </span>
        </div>
        
        <div className="space-y-2 text-sm text-slate-600">
          <div className="flex justify-between">
            <span>Daily Limit</span>
            <span>${card.dailyLimit.toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span>Monthly Limit</span>
            <span>${card.monthlyLimit.toLocaleString()}</span>
          </div>
        </div>

        <button
          onClick={handleToggleFreeze}
          disabled={isLoading}
          className={`w-full mt-4 px-4 py-2 rounded-lg font-medium transition-colors ${
            card.isFrozen
              ? "bg-green-600 hover:bg-green-700 text-white"
              : "bg-red-600 hover:bg-red-700 text-white"
          } disabled:opacity-50`}
        >
          {isLoading ? "Updating..." : card.isFrozen ? "Unfreeze Card" : "Freeze Card"}
        </button>
      </div>
    </div>
  );
}

function CreateCardModal({ onClose }: { onClose: () => void }) {
  const accounts = useQuery(api.accounts.getUserAccounts);
  const createCard = useMutation(api.cards.createCard);
  
  const [accountId, setAccountId] = useState("");
  const [cardType, setCardType] = useState<"debit" | "credit">("debit");
  const [cardName, setCardName] = useState("");
  const [cardProvider, setCardProvider] = useState<"visa" | "mastercard" | "amex">("visa");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountId || !cardName) {
      toast.error("Please fill in all required fields");
      return;
    }

    setIsLoading(true);
    try {
      await createCard({
        accountId: accountId as any,
        cardType,
        cardName,
        cardProvider,
      });
      toast.success("Card created successfully!");
      onClose();
    } catch (error) {
      toast.error("Failed to create card");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  if (!accounts) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl p-8 w-full max-w-md">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-semibold text-slate-900">Create New Card</h3>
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
              Link to Account
            </label>
            <select
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
              required
            >
              <option value="">Select an account</option>
              {accounts.map((account) => (
                <option key={account._id} value={account._id}>
                  {account.name} - ${account.balance.toFixed(2)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Card Type
            </label>
            <select
              value={cardType}
              onChange={(e) => setCardType(e.target.value as any)}
              className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
            >
              <option value="debit">Debit Card</option>
              <option value="credit">Credit Card</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Card Name
            </label>
            <input
              type="text"
              value={cardName}
              onChange={(e) => setCardName(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
              placeholder="e.g., Main Debit Card"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Card Provider
            </label>
            <select
              value={cardProvider}
              onChange={(e) => setCardProvider(e.target.value as any)}
              className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
            >
              <option value="visa">Visa</option>
              <option value="mastercard">Mastercard</option>
              <option value="amex">American Express</option>
            </select>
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
              {isLoading ? "Creating..." : "Create Card"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
