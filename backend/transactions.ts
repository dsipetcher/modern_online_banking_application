import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const getUserTransactions = query({
  args: {
    accountId: v.optional(v.id("accounts")),
    limit: v.optional(v.number()),
    type: v.optional(v.union(
      v.literal("deposit"),
      v.literal("withdrawal"),
      v.literal("transfer"),
      v.literal("payment"),
      v.literal("interest"),
      v.literal("fee")
    )),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    let query = ctx.db
      .query("transactions")
      .withIndex("by_user", (q) => q.eq("userId", userId));

    if (args.accountId) {
      query = ctx.db
        .query("transactions")
        .withIndex("by_account", (q) => q.eq("accountId", args.accountId!));
    }

    if (args.type) {
      query = query.filter((q) => q.eq(q.field("type"), args.type));
    }

    const transactions = await query
      .order("desc")
      .take(args.limit || 50);

    // Get account info for each transaction
    const transactionsWithAccounts = await Promise.all(
      transactions.map(async (transaction) => {
        const account = await ctx.db.get(transaction.accountId);
        return {
          ...transaction,
          account,
        };
      })
    );

    return transactionsWithAccounts;
  },
});

export const createTransaction = mutation({
  args: {
    accountId: v.id("accounts"),
    type: v.union(
      v.literal("deposit"),
      v.literal("withdrawal"),
      v.literal("payment")
    ),
    amount: v.number(),
    description: v.string(),
    category: v.optional(v.string()),
    merchant: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Verify account ownership
    const account = await ctx.db.get(args.accountId);
    if (!account || account.userId !== userId) {
      throw new Error("Account not found or not owned by user");
    }

    // Calculate new balance
    let newBalance = account.balance;
    if (args.type === "deposit") {
      newBalance += args.amount;
    } else if (args.type === "withdrawal" || args.type === "payment") {
      if (account.balance < args.amount) {
        throw new Error("Insufficient funds");
      }
      newBalance -= args.amount;
    }

    // Update account balance
    await ctx.db.patch(args.accountId, {
      balance: newBalance,
    });

    // Create transaction record
    const transactionId = await ctx.db.insert("transactions", {
      userId,
      accountId: args.accountId,
      type: args.type,
      amount: args.amount,
      currency: account.currency,
      description: args.description,
      category: args.category,
      merchant: args.merchant,
      status: "completed",
      balanceAfter: newBalance,
      reference: `TXN${Date.now()}${Math.floor(Math.random() * 1000)}`,
    });

    // Create notification
    await ctx.db.insert("notifications", {
      userId,
      title: `${args.type.charAt(0).toUpperCase() + args.type.slice(1)} Completed`,
      message: `${args.type === "deposit" ? "+" : "-"}$${args.amount.toFixed(2)} - ${args.description}`,
      type: "transaction",
      isRead: false,
      priority: "low",
      metadata: {
        transactionId,
        accountId: args.accountId,
        amount: args.amount,
      },
    });

    return transactionId;
  },
});

export const getTransactionStats = query({
  args: {
    accountId: v.optional(v.id("accounts")),
    days: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const daysAgo = args.days || 30;
    const startDate = Date.now() - (daysAgo * 24 * 60 * 60 * 1000);

    let query = ctx.db
      .query("transactions")
      .withIndex("by_user", (q) => q.eq("userId", userId));

    if (args.accountId) {
      query = ctx.db
        .query("transactions")
        .withIndex("by_account", (q) => q.eq("accountId", args.accountId!));
    }

    const transactions = await query
      .filter((q) => q.gte(q.field("_creationTime"), startDate))
      .collect();

    const stats = {
      totalTransactions: transactions.length,
      totalIncome: 0,
      totalExpenses: 0,
      categories: {} as Record<string, number>,
      dailyActivity: {} as Record<string, number>,
    };

    transactions.forEach((transaction) => {
      if (transaction.type === "deposit") {
        stats.totalIncome += transaction.amount;
      } else if (transaction.type === "withdrawal" || transaction.type === "payment") {
        stats.totalExpenses += transaction.amount;
      }

      // Category breakdown
      const category = transaction.category || "Other";
      stats.categories[category] = (stats.categories[category] || 0) + transaction.amount;

      // Daily activity
      const date = new Date(transaction._creationTime).toISOString().split('T')[0];
      stats.dailyActivity[date] = (stats.dailyActivity[date] || 0) + 1;
    });

    return stats;
  },
});
