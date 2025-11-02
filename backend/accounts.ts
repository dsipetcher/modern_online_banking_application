import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const getUserAccounts = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const accounts = await ctx.db
      .query("accounts")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .filter((q) => q.eq(q.field("isActive"), true))
      .collect();

    return accounts;
  },
});

export const getAccountById = query({
  args: { accountId: v.id("accounts") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const account = await ctx.db.get(args.accountId);
    if (!account || account.userId !== userId) return null;

    return account;
  },
});

export const createAccount = mutation({
  args: {
    accountType: v.union(
      v.literal("checking"),
      v.literal("savings"),
      v.literal("investment")
    ),
    name: v.string(),
    initialBalance: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const accountNumber = `${args.accountType.toUpperCase().slice(0, 3)}${Date.now()}${Math.floor(Math.random() * 1000)}`;
    
    const accountId = await ctx.db.insert("accounts", {
      userId,
      accountNumber,
      accountType: args.accountType,
      name: args.name,
      balance: args.initialBalance || 0,
      currency: "USD",
      isActive: true,
      interestRate: args.accountType === "savings" ? 0.025 : undefined,
      minimumBalance: args.accountType === "savings" ? 100 : 0,
    });

    // Create initial transaction if there's a balance
    if (args.initialBalance && args.initialBalance > 0) {
      await ctx.db.insert("transactions", {
        userId,
        accountId,
        type: "deposit",
        amount: args.initialBalance,
        currency: "USD",
        description: "Initial deposit",
        status: "completed",
        balanceAfter: args.initialBalance,
        reference: `INIT${Date.now()}`,
      });
    }

    return accountId;
  },
});

export const getAccountBalance = query({
  args: { accountId: v.id("accounts") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const account = await ctx.db.get(args.accountId);
    if (!account || account.userId !== userId) return null;

    return {
      balance: account.balance,
      currency: account.currency,
      accountType: account.accountType,
    };
  },
});

export const getTotalBalance = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return { total: 0, currency: "USD" };

    const accounts = await ctx.db
      .query("accounts")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .filter((q) => q.eq(q.field("isActive"), true))
      .collect();

    const total = accounts.reduce((sum, account) => {
      if (account.accountType === "credit") {
        return sum - account.balance; // Credit balances are negative
      }
      return sum + account.balance;
    }, 0);

    return {
      total,
      currency: "USD",
      accounts: accounts.length,
    };
  },
});
