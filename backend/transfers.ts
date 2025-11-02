import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const createTransfer = mutation({
  args: {
    fromAccountId: v.id("accounts"),
    toAccountId: v.id("accounts"),
    amount: v.number(),
    description: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Verify source account ownership
    const fromAccount = await ctx.db.get(args.fromAccountId);
    if (!fromAccount || fromAccount.userId !== userId) {
      throw new Error("Source account not found or not owned by user");
    }

    // Get destination account
    const toAccount = await ctx.db.get(args.toAccountId);
    if (!toAccount) {
      throw new Error("Destination account not found");
    }

    // Check sufficient funds
    if (fromAccount.balance < args.amount) {
      throw new Error("Insufficient funds");
    }

    // Generate transfer reference
    const reference = `TRF${Date.now()}${Math.floor(Math.random() * 1000)}`;

    // Create transfer record
    const transferId = await ctx.db.insert("transfers", {
      fromUserId: userId,
      toUserId: toAccount.userId,
      fromAccountId: args.fromAccountId,
      toAccountId: args.toAccountId,
      amount: args.amount,
      currency: fromAccount.currency,
      description: args.description,
      status: "completed",
      completedDate: Date.now(),
      reference,
    });

    // Update account balances
    await ctx.db.patch(args.fromAccountId, {
      balance: fromAccount.balance - args.amount,
    });

    await ctx.db.patch(args.toAccountId, {
      balance: toAccount.balance + args.amount,
    });

    // Create transaction records
    await ctx.db.insert("transactions", {
      userId,
      accountId: args.fromAccountId,
      type: "transfer",
      amount: -args.amount,
      currency: fromAccount.currency,
      description: `Transfer to ${toAccount.name}`,
      status: "completed",
      balanceAfter: fromAccount.balance - args.amount,
      reference,
      metadata: { transferId },
    });

    await ctx.db.insert("transactions", {
      userId: toAccount.userId,
      accountId: args.toAccountId,
      type: "transfer",
      amount: args.amount,
      currency: toAccount.currency,
      description: `Transfer from ${fromAccount.name}`,
      status: "completed",
      balanceAfter: toAccount.balance + args.amount,
      reference,
      metadata: { transferId },
    });

    // Create notifications
    await ctx.db.insert("notifications", {
      userId,
      title: "Transfer Sent",
      message: `$${args.amount.toFixed(2)} sent to ${toAccount.name}`,
      type: "transaction",
      isRead: false,
      priority: "medium",
    });

    if (toAccount.userId !== userId) {
      await ctx.db.insert("notifications", {
        userId: toAccount.userId,
        title: "Transfer Received",
        message: `$${args.amount.toFixed(2)} received from ${fromAccount.name}`,
        type: "transaction",
        isRead: false,
        priority: "medium",
      });
    }

    return transferId;
  },
});

export const getUserTransfers = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const sentTransfers = await ctx.db
      .query("transfers")
      .withIndex("by_from_user", (q) => q.eq("fromUserId", userId))
      .order("desc")
      .take(args.limit || 25);

    const receivedTransfers = await ctx.db
      .query("transfers")
      .withIndex("by_to_user", (q) => q.eq("toUserId", userId))
      .order("desc")
      .take(args.limit || 25);

    // Combine and sort by creation time
    const allTransfers = [...sentTransfers, ...receivedTransfers]
      .sort((a, b) => b._creationTime - a._creationTime)
      .slice(0, args.limit || 50);

    // Get account details
    const transfersWithAccounts = await Promise.all(
      allTransfers.map(async (transfer) => {
        const fromAccount = await ctx.db.get(transfer.fromAccountId);
        const toAccount = await ctx.db.get(transfer.toAccountId);
        return {
          ...transfer,
          fromAccount,
          toAccount,
          direction: transfer.fromUserId === userId ? "sent" : "received",
        };
      })
    );

    return transfersWithAccounts;
  },
});

export const searchAccounts = query({
  args: { query: v.string() },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    if (args.query.length < 3) return [];

    // Search by account number or name
    const accounts = await ctx.db
      .query("accounts")
      .filter((q) => 
        q.or(
          q.eq(q.field("accountNumber"), args.query),
          q.eq(q.field("name"), args.query)
        )
      )
      .filter((q) => q.neq(q.field("userId"), userId)) // Exclude own accounts
      .filter((q) => q.eq(q.field("isActive"), true))
      .take(10);

    // Get user profiles for the accounts
    const accountsWithProfiles = await Promise.all(
      accounts.map(async (account) => {
        const profile = await ctx.db
          .query("profiles")
          .withIndex("by_user", (q) => q.eq("userId", account.userId))
          .unique();
        return {
          ...account,
          ownerName: profile ? `${profile.firstName} ${profile.lastName}` : "Unknown User",
        };
      })
    );

    return accountsWithProfiles;
  },
});
