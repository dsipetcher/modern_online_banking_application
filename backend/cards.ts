import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const getUserCards = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const cards = await ctx.db
      .query("cards")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .filter((q) => q.eq(q.field("isActive"), true))
      .collect();

    // Get associated account info
    const cardsWithAccounts = await Promise.all(
      cards.map(async (card) => {
        const account = await ctx.db.get(card.accountId);
        return {
          ...card,
          account,
        };
      })
    );

    return cardsWithAccounts;
  },
});

export const createCard = mutation({
  args: {
    accountId: v.id("accounts"),
    cardType: v.union(v.literal("debit"), v.literal("credit")),
    cardName: v.string(),
    cardProvider: v.union(
      v.literal("visa"),
      v.literal("mastercard"),
      v.literal("amex")
    ),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Verify account ownership
    const account = await ctx.db.get(args.accountId);
    if (!account || account.userId !== userId) {
      throw new Error("Account not found or not owned by user");
    }

    // Generate card details (mock)
    const cardNumber = `4${Math.floor(Math.random() * 1000000000000000).toString().padStart(15, '0')}`;
    const expiryDate = new Date();
    expiryDate.setFullYear(expiryDate.getFullYear() + 4);
    const cvv = Math.floor(Math.random() * 900 + 100).toString();

    const cardId = await ctx.db.insert("cards", {
      userId,
      accountId: args.accountId,
      cardNumber,
      cardType: args.cardType,
      cardName: args.cardName,
      expiryDate: `${(expiryDate.getMonth() + 1).toString().padStart(2, '0')}/${expiryDate.getFullYear().toString().slice(-2)}`,
      cvv,
      isActive: true,
      isFrozen: false,
      dailyLimit: 1000,
      monthlyLimit: 10000,
      cardProvider: args.cardProvider,
    });

    return cardId;
  },
});

export const toggleCardFreeze = mutation({
  args: {
    cardId: v.id("cards"),
    freeze: v.boolean(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const card = await ctx.db.get(args.cardId);
    if (!card || card.userId !== userId) {
      throw new Error("Card not found or not owned by user");
    }

    await ctx.db.patch(args.cardId, {
      isFrozen: args.freeze,
    });

    // Create notification
    await ctx.db.insert("notifications", {
      userId,
      title: args.freeze ? "Card Frozen" : "Card Unfrozen",
      message: `Your ${card.cardName} has been ${args.freeze ? "frozen" : "unfrozen"}.`,
      type: "security",
      isRead: false,
      priority: "medium",
    });

    return args.cardId;
  },
});

export const updateCardLimits = mutation({
  args: {
    cardId: v.id("cards"),
    dailyLimit: v.optional(v.number()),
    monthlyLimit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const card = await ctx.db.get(args.cardId);
    if (!card || card.userId !== userId) {
      throw new Error("Card not found or not owned by user");
    }

    await ctx.db.patch(args.cardId, {
      dailyLimit: args.dailyLimit ?? card.dailyLimit,
      monthlyLimit: args.monthlyLimit ?? card.monthlyLimit,
    });

    return args.cardId;
  },
});
