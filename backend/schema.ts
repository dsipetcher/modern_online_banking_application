import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  // User profiles extending auth
  profiles: defineTable({
    userId: v.id("users"),
    firstName: v.string(),
    lastName: v.string(),
    phone: v.optional(v.string()),
    dateOfBirth: v.optional(v.string()),
    address: v.optional(v.object({
      street: v.string(),
      city: v.string(),
      state: v.string(),
      zipCode: v.string(),
      country: v.string(),
    })),
    avatar: v.optional(v.id("_storage")),
    theme: v.optional(v.union(v.literal("light"), v.literal("dark"))),
    currency: v.optional(v.string()),
    isActive: v.boolean(),
  }).index("by_user", ["userId"]),

  // Bank accounts
  accounts: defineTable({
    userId: v.id("users"),
    accountNumber: v.string(),
    accountType: v.union(
      v.literal("checking"),
      v.literal("savings"),
      v.literal("investment"),
      v.literal("credit")
    ),
    name: v.string(),
    balance: v.number(),
    currency: v.string(),
    isActive: v.boolean(),
    interestRate: v.optional(v.number()),
    creditLimit: v.optional(v.number()),
    minimumBalance: v.optional(v.number()),
  })
    .index("by_user", ["userId"])
    .index("by_account_number", ["accountNumber"]),

  // Debit and credit cards
  cards: defineTable({
    userId: v.id("users"),
    accountId: v.id("accounts"),
    cardNumber: v.string(),
    cardType: v.union(v.literal("debit"), v.literal("credit")),
    cardName: v.string(),
    expiryDate: v.string(),
    cvv: v.string(),
    isActive: v.boolean(),
    isFrozen: v.boolean(),
    dailyLimit: v.number(),
    monthlyLimit: v.number(),
    cardProvider: v.union(
      v.literal("visa"),
      v.literal("mastercard"),
      v.literal("amex")
    ),
  })
    .index("by_user", ["userId"])
    .index("by_account", ["accountId"])
    .index("by_card_number", ["cardNumber"]),

  // Transactions
  transactions: defineTable({
    userId: v.id("users"),
    accountId: v.id("accounts"),
    cardId: v.optional(v.id("cards")),
    type: v.union(
      v.literal("deposit"),
      v.literal("withdrawal"),
      v.literal("transfer"),
      v.literal("payment"),
      v.literal("interest"),
      v.literal("fee")
    ),
    amount: v.number(),
    currency: v.string(),
    description: v.string(),
    category: v.optional(v.string()),
    merchant: v.optional(v.string()),
    location: v.optional(v.string()),
    status: v.union(
      v.literal("pending"),
      v.literal("completed"),
      v.literal("failed"),
      v.literal("cancelled")
    ),
    balanceAfter: v.number(),
    reference: v.optional(v.string()),
    metadata: v.optional(v.object({
      transferId: v.optional(v.id("transfers")),
      originalAmount: v.optional(v.number()),
      exchangeRate: v.optional(v.number()),
    })),
  })
    .index("by_user", ["userId"])
    .index("by_account", ["accountId"])
    .index("by_status", ["status"])
    .index("by_type", ["type"]),

  // Internal transfers
  transfers: defineTable({
    fromUserId: v.id("users"),
    toUserId: v.id("users"),
    fromAccountId: v.id("accounts"),
    toAccountId: v.id("accounts"),
    amount: v.number(),
    currency: v.string(),
    description: v.string(),
    status: v.union(
      v.literal("pending"),
      v.literal("completed"),
      v.literal("failed"),
      v.literal("cancelled")
    ),
    scheduledDate: v.optional(v.number()),
    completedDate: v.optional(v.number()),
    reference: v.string(),
  })
    .index("by_from_user", ["fromUserId"])
    .index("by_to_user", ["toUserId"])
    .index("by_status", ["status"]),

  // Savings goals
  savingsGoals: defineTable({
    userId: v.id("users"),
    accountId: v.id("accounts"),
    name: v.string(),
    targetAmount: v.number(),
    currentAmount: v.number(),
    currency: v.string(),
    targetDate: v.optional(v.number()),
    isActive: v.boolean(),
    category: v.optional(v.string()),
    description: v.optional(v.string()),
  })
    .index("by_user", ["userId"])
    .index("by_account", ["accountId"]),

  // Notifications
  notifications: defineTable({
    userId: v.id("users"),
    title: v.string(),
    message: v.string(),
    type: v.union(
      v.literal("transaction"),
      v.literal("security"),
      v.literal("account"),
      v.literal("promotion"),
      v.literal("system")
    ),
    isRead: v.boolean(),
    priority: v.union(
      v.literal("low"),
      v.literal("medium"),
      v.literal("high")
    ),
    metadata: v.optional(v.object({
      transactionId: v.optional(v.id("transactions")),
      accountId: v.optional(v.id("accounts")),
      amount: v.optional(v.number()),
    })),
  }).index("by_user", ["userId"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
