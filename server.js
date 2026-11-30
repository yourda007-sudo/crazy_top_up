// server.ts
import "dotenv/config";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import express from "express";

// src/data/spinData.ts
var DEFAULT_OFFER_RULES = {
  expiryHours: 24,
  bigPercentThreshold: 40,
  bigFlatThreshold: 200,
  minOrderBdt: 300,
  maxDiscountBdt: 150
};
var DEFAULT_PAYMENT_NUMBERS = {
  bkash: "01700-000024",
  nagad: "01800-000024",
  rocket: "01900-000024"
};
var DEFAULT_SUPPORT_CONFIG = {
  whatsapp: "8801700000024",
  telegram: "https://t.me/crazy_top_up_24"
};
var REGULAR_WHEEL_WEDGES = [
  { id: "w-50-off", line1: "50%", line2: "OFF", color: "pink", rewardType: "percent_discount", value: 50, title: "50% Mega Top-Up Discount", description: "Half-price discount on your next top-up order!", weight: 6 },
  { id: "w-15-off", line1: "15%", line2: "OFF", color: "blue", rewardType: "percent_discount", value: 15, title: "15% Instant Discount", description: "Save 15% on any game package at checkout.", weight: 14 },
  { id: "w-20-bonus", line1: "+20%", line2: "Bonus", color: "green", rewardType: "bonus_percent", value: 20, title: "+20% Bonus Currency", description: "Get 20% extra Diamonds / Cash on your next top-up.", weight: 12 },
  { id: "w-200-off", line1: "\u09F3200", line2: "OFF", color: "pink", rewardType: "flat_discount", value: 200, title: "\u09F3200 Flat Cash Discount", description: "Instant \u09F3200 off any top-up order.", weight: 7 },
  { id: "w-10-off", line1: "10%", line2: "OFF", color: "blue", rewardType: "percent_discount", value: 10, title: "10% Instant Discount", description: "Enjoy 10% off your next top-up checkout.", weight: 16 },
  { id: "w-epic-box", line1: "Epic Box", line2: "", color: "purple", rewardType: "mystery_box", value: 2, title: "Epic Mystery Box", description: "Open in Boxes vault for a high-value discount or bonus offer!", weight: 7 },
  { id: "w-scratcher", line1: "Scratcher", line2: "", color: "yellow", rewardType: "scratcher", value: 1, title: "Bonus Scratch Offer Card", description: "Reveals a hidden top-up promo code in the Scratch tab!", weight: 10 },
  { id: "w-25-off", line1: "25%", line2: "OFF", color: "blue", rewardType: "percent_discount", value: 25, title: "25% Flash Discount", description: "Quarter off your next top-up bundle.", weight: 10 },
  { id: "w-rare-box", line1: "Rare Box", line2: "", color: "green", rewardType: "mystery_box", value: 1, title: "Rare Mystery Box", description: "Crack it open in the Boxes tab for a surprise top-up deal!", weight: 9 },
  { id: "w-100-off", line1: "\u09F3100", line2: "Voucher", color: "purple", rewardType: "flat_discount", value: 100, title: "\u09F3100 Top-Up Voucher", description: "Instant \u09F3100 price reduction on any package.", weight: 9 },
  { id: "w-75-jackpot", line1: "75%", line2: "OFF", color: "red", rewardType: "percent_discount", value: 75, title: "75% JACKPOT Top-Up Deal", description: "Mega jackpot discount \u2014 75% off your selected top-up!", weight: 3 },
  { id: "w-5-off", line1: "5%", line2: "OFF", color: "blue", rewardType: "percent_discount", value: 5, title: "5% Instant Discount", description: "Quick 5% savings on your next top-up.", weight: 18 },
  { id: "w-35-bonus", line1: "+35%", line2: "Bonus", color: "green", rewardType: "bonus_percent", value: 35, title: "+35% Bonus Top-Up", description: "Get 35% extra bonus delivered with your order.", weight: 8 },
  { id: "w-50-flat", line1: "\u09F350", line2: "OFF", color: "blue", rewardType: "flat_discount", value: 50, title: "\u09F350 Instant Discount", description: "Flat \u09F350 off any top-up package.", weight: 14 }
];
var GOLDEN_WHEEL_WEDGES = [
  { id: "g-80-off", line1: "80%", line2: "OFF", color: "pink", rewardType: "percent_discount", value: 80, title: "80% Golden VIP Discount", description: "Massive 80% off any top-up package!", weight: 6 },
  { id: "g-30-off", line1: "30%", line2: "OFF", color: "blue", rewardType: "percent_discount", value: 30, title: "30% Golden Discount", description: "Instant 30% discount at checkout.", weight: 14 },
  { id: "g-50-bonus", line1: "+50%", line2: "Bonus", color: "green", rewardType: "bonus_percent", value: 50, title: "+50% Bonus Credits", description: "50% extra Diamonds / Bonus on your order.", weight: 12 },
  { id: "g-500-off", line1: "\u09F3500", line2: "OFF", color: "pink", rewardType: "flat_discount", value: 500, title: "\u09F3500 Golden Voucher", description: "Flat \u09F3500 off any major top-up bundle.", weight: 7 },
  { id: "g-25-off", line1: "25%", line2: "OFF", color: "blue", rewardType: "percent_discount", value: 25, title: "25% VIP Discount", description: "25% off any game top-up.", weight: 15 },
  { id: "g-legend-box", line1: "Legend Box", line2: "", color: "purple", rewardType: "mystery_box", value: 3, title: "Legendary Mystery Box", description: "Guaranteed high-tier voucher inside!", weight: 8 },
  { id: "g-2x-scratch", line1: "2x", line2: "Scratch", color: "yellow", rewardType: "scratcher", value: 2, title: "2x Bonus Scratch Cards", description: "Unlocks two Golden Scratch offer cards!", weight: 10 },
  { id: "g-40-off", line1: "40%", line2: "OFF", color: "blue", rewardType: "percent_discount", value: 40, title: "40% Super Saver", description: "40% off your next top-up checkout.", weight: 10 },
  { id: "g-epic-box", line1: "Epic Box", line2: "", color: "green", rewardType: "mystery_box", value: 2, title: "Epic Mystery Box", description: "Open in Boxes vault for a premium offer!", weight: 10 },
  { id: "g-300-off", line1: "\u09F3300", line2: "Voucher", color: "purple", rewardType: "flat_discount", value: 300, title: "\u09F3300 Golden Cashback", description: "Flat \u09F3300 discount applied instantly.", weight: 9 },
  { id: "g-90-jackpot", line1: "90%", line2: "JACKPOT", color: "red", rewardType: "percent_discount", value: 90, title: "90% MEGA JACKPOT", description: "Pay only 10% for your next top-up package!", weight: 3 },
  { id: "g-20-off", line1: "20%", line2: "OFF", color: "blue", rewardType: "percent_discount", value: 20, title: "20% Instant Discount", description: "Save 20% on any order.", weight: 16 },
  { id: "g-100-bonus", line1: "2X", line2: "Bonus", color: "green", rewardType: "bonus_percent", value: 100, title: "2X Double Top-Up Bonus", description: "Double your diamonds / top-up bonus on one order!", weight: 5 },
  { id: "g-150-off", line1: "\u09F3150", line2: "OFF", color: "blue", rewardType: "flat_discount", value: 150, title: "\u09F3150 Instant Off", description: "Flat \u09F3150 discount on your top-up.", weight: 12 }
];
var TOPUP_GAMES = [
  {
    id: "ff-likes",
    name: "FF Likes",
    publisher: "Free Fire Top-Up",
    currencyName: "Likes",
    uidLabel: "\u09AA\u09CD\u09B2\u09C7\u09AF\u09BC\u09BE\u09B0 \u0986\u0987\u09A1\u09BF \u09AC\u09B8\u09BE\u09A8",
    uidPlaceholder: "\u09AA\u09CD\u09B2\u09C7\u09AF\u09BC\u09BE\u09B0 \u0986\u0987\u09A1\u09BF \u09AC\u09B8\u09BE\u09A8",
    accentColor: "#2563eb",
    active: true
  },
  {
    id: "uid-topup",
    name: "UID Topup (BD)",
    publisher: "Garena Free Fire",
    currencyName: "Diamonds",
    uidLabel: "\u098F\u0996\u09BE\u09A8\u09C7 \u0997\u09C7\u09AE\u09C7\u09B0 \u0986\u0987\u09A1\u09BF \u0995\u09CB\u09A1 \u09A6\u09BF\u09A8",
    uidPlaceholder: "\u098F\u0996\u09BE\u09A8\u09C7 \u0997\u09C7\u09AE\u09C7\u09B0 \u0986\u0987\u09A1\u09BF \u0995\u09CB\u09A1 \u09A6\u09BF\u09A8",
    accentColor: "#2563eb",
    active: true
  },
  {
    id: "weekly-monthly",
    name: "Weekly/Monthly",
    publisher: "Garena Membership",
    currencyName: "Membership",
    uidLabel: "\u09AA\u09CD\u09B2\u09C7\u09AF\u09BC\u09BE\u09B0 \u0986\u0987\u09A1\u09BF \u09AC\u09B8\u09BE\u09A8",
    uidPlaceholder: "\u09AA\u09CD\u09B2\u09C7\u09AF\u09BC\u09BE\u09B0 \u0986\u0987\u09A1\u09BF \u09AC\u09B8\u09BE\u09A8",
    accentColor: "#1d4ed8",
    active: true
  },
  {
    id: "weekly-lite",
    name: "Weekly Lite",
    publisher: "Garena Free Fire",
    currencyName: "Weekly Lite",
    uidLabel: "\u09AA\u09CD\u09B2\u09C7\u09AF\u09BC\u09BE\u09B0 \u0986\u0987\u09A1\u09BF \u09AC\u09B8\u09BE\u09A8",
    uidPlaceholder: "\u09AA\u09CD\u09B2\u09C7\u09AF\u09BC\u09BE\u09B0 \u0986\u0987\u09A1\u09BF \u09AC\u09B8\u09BE\u09A8",
    accentColor: "#3b82f6",
    active: true
  },
  {
    id: "level-up-pass",
    name: "Level Up Pass",
    publisher: "Garena Free Fire",
    currencyName: "Level Up Pass",
    uidLabel: "\u09AA\u09CD\u09B2\u09C7\u09AF\u09BC\u09BE\u09B0 \u0986\u0987\u09A1\u09BF \u09AC\u09B8\u09BE\u09A8",
    uidPlaceholder: "\u09AA\u09CD\u09B2\u09C7\u09AF\u09BC\u09BE\u09B0 \u0986\u0987\u09A1\u09BF \u09AC\u09B8\u09BE\u09A8",
    accentColor: "#2563eb",
    active: true
  },
  {
    id: "indonesia-server",
    name: "Indonesia Server",
    publisher: "Free Fire Indonesia",
    currencyName: "Diamonds",
    uidLabel: "\u0987\u09A8\u09CD\u09A6\u09CB\u09A8\u09C7\u09B6\u09BF\u09DF\u09BE \u09AA\u09CD\u09B2\u09C7\u09AF\u09BC\u09BE\u09B0 \u0986\u0987\u09A1\u09BF \u09AC\u09B8\u09BE\u09A8",
    uidPlaceholder: "\u09AA\u09CD\u09B2\u09C7\u09AF\u09BC\u09BE\u09B0 \u0986\u0987\u09A1\u09BF \u09AC\u09B8\u09BE\u09A8",
    accentColor: "#1d4ed8",
    active: true
  },
  {
    id: "guild-glory-bot",
    name: "Guild Glory Bot",
    publisher: "Special Product",
    currencyName: "Glory Bot",
    uidLabel: "Guild ID",
    uidPlaceholder: "\u098F\u0996\u09BE\u09A8\u09C7 \u0986\u09AA\u09A8\u09BE\u09B0 Guild ID \u09B2\u09BF\u0996\u09C1\u09A8...",
    accentColor: "#7c3aed",
    active: true
  },
  {
    id: "8ball",
    name: "8 Ball Pool",
    publisher: "Miniclip",
    currencyName: "Pool Cash & Coins",
    uidLabel: "Unique ID",
    uidPlaceholder: "e.g. 318-492-014-8",
    accentColor: "#0284c7",
    active: true
  },
  {
    id: "pubg",
    name: "PUBG Mobile",
    publisher: "Krafton",
    currencyName: "UC",
    uidLabel: "Character ID",
    uidPlaceholder: "e.g. 5189304721",
    accentColor: "#eab308",
    active: true
  },
  {
    id: "mlbb",
    name: "Mobile Legends",
    publisher: "Moonton",
    currencyName: "Diamonds",
    uidLabel: "User ID (Zone)",
    uidPlaceholder: "e.g. 10492831 (2041)",
    requiresZone: true,
    accentColor: "#8b5cf6",
    active: true
  }
];
var TOPUP_PACKAGES = [
  // FF Likes
  { id: "fl-200", gameId: "ff-likes", amountLabel: "200 FF LIKE", bonusLabel: "\u09AA\u09CD\u09B0\u09A4\u09BF\u09A6\u09BF\u09A8 \u09E7 \u0986\u0987\u09A1\u09BF\u09A4\u09C7 \u09E7\u09AC\u09BE\u09B0", priceBdt: 30, inStock: true },
  { id: "fl-3000", gameId: "ff-likes", amountLabel: "3000 FF LIKE", bonusLabel: "15 \u09A6\u09BF\u09A8 \u098F \u09AA\u09BE\u09AC\u09C7\u09A8", priceBdt: 450, inStock: true },
  { id: "fl-6000", gameId: "ff-likes", amountLabel: "6000 FF LIKE", bonusLabel: "30 \u09A6\u09BF\u09A8 \u098F \u09AA\u09BE\u09AC\u09C7\u09A8", priceBdt: 900, popular: true, inStock: true },
  { id: "fl-12000", gameId: "ff-likes", amountLabel: "12000 FF LIKE", bonusLabel: "60 \u09A6\u09BF\u09A8 \u098F \u09AA\u09BE\u09AC\u09C7\u09A8", priceBdt: 1800, inStock: true },
  // UID Topup (BD)
  { id: "ut-weekly", gameId: "uid-topup", amountLabel: "WEEKLY", bonusLabel: "\u09E8 \u09B8\u09C7\u0995\u09C7\u09A8\u09CD\u09A1\u09C7 \u099F\u09AA\u0986\u09AA", priceBdt: 158, inStock: true },
  { id: "ut-monthly", gameId: "uid-topup", amountLabel: "MONTHLY", bonusLabel: "\u09E8 \u09B8\u09C7\u0995\u09C7\u09A8\u09CD\u09A1\u09C7 \u099F\u09AA\u0986\u09AA", priceBdt: 790, inStock: true },
  { id: "ut-25", gameId: "uid-topup", amountLabel: "25 Diamond", bonusLabel: "BD Server UID", priceBdt: 22, inStock: true },
  { id: "ut-50", gameId: "uid-topup", amountLabel: "50 Diamond", bonusLabel: "BD Server UID", priceBdt: 36, inStock: true },
  { id: "ut-115", gameId: "uid-topup", amountLabel: "115 Diamond", bonusLabel: "\u09E8 \u09B8\u09C7\u0995\u09C7\u09A8\u09CD\u09A1\u09C7 \u099F\u09AA\u0986\u09AA", priceBdt: 79, popular: true, inStock: true },
  { id: "ut-240", gameId: "uid-topup", amountLabel: "240 Diamond", bonusLabel: "BD Server UID", priceBdt: 158, inStock: true },
  { id: "ut-355", gameId: "uid-topup", amountLabel: "355 Diamond", bonusLabel: "BD Server UID", priceBdt: 237, inStock: true },
  { id: "ut-480", gameId: "uid-topup", amountLabel: "480 Diamond", bonusLabel: "BD Server UID", priceBdt: 316, inStock: true },
  { id: "ut-610", gameId: "uid-topup", amountLabel: "610 Diamond", bonusLabel: "BD Server UID", priceBdt: 400, inStock: true },
  { id: "ut-850", gameId: "uid-topup", amountLabel: "850 Diamond", bonusLabel: "BD Server UID", priceBdt: 558, inStock: true },
  { id: "ut-1240", gameId: "uid-topup", amountLabel: "1240 Diamond", bonusLabel: "BD Server UID", priceBdt: 800, inStock: true },
  { id: "ut-2530", gameId: "uid-topup", amountLabel: "2530 Diamond", bonusLabel: "BD Server UID", priceBdt: 1610, inStock: true },
  { id: "ut-5060", gameId: "uid-topup", amountLabel: "5060 Diamond", bonusLabel: "BD Server UID", priceBdt: 3220, inStock: true },
  { id: "ut-10120", gameId: "uid-topup", amountLabel: "10120 Diamond", bonusLabel: "BD Server UID", priceBdt: 6440, inStock: true },
  // Weekly / Monthly
  { id: "wm-1w", gameId: "weekly-monthly", amountLabel: "WEEKLY", bonusLabel: "\u09E8 \u09B8\u09C7\u0995\u09C7\u09A8\u09CD\u09A1\u09C7 \u099F\u09AA\u0986\u09AA", priceBdt: 155, inStock: true },
  { id: "wm-2w", gameId: "weekly-monthly", amountLabel: "2X WEEKLY", bonusLabel: "Instant Delivery", priceBdt: 310, inStock: true },
  { id: "wm-3w", gameId: "weekly-monthly", amountLabel: "3X WEEKLY", bonusLabel: "Instant Delivery", priceBdt: 465, inStock: true },
  { id: "wm-1m", gameId: "weekly-monthly", amountLabel: "MONTHLY", bonusLabel: "\u09E8 \u09B8\u09C7\u0995\u09C7\u09A8\u09CD\u09A1\u09C7 \u099F\u09AA\u0986\u09AA", priceBdt: 770, popular: true, inStock: true },
  { id: "wm-2m", gameId: "weekly-monthly", amountLabel: "2X MONTHLY", bonusLabel: "Instant Delivery", priceBdt: 1540, inStock: true },
  { id: "wm-1w1m", gameId: "weekly-monthly", amountLabel: "1X WEEKLY+1X MONTHLY", bonusLabel: "Combo Pack", priceBdt: 925, inStock: true },
  { id: "wm-3w1m", gameId: "weekly-monthly", amountLabel: "3X WEEKLY+1X MONTHLY", bonusLabel: "Mega Combo", priceBdt: 1235, inStock: true },
  // Weekly Lite
  { id: "wl-1x", gameId: "weekly-lite", amountLabel: "1X Weekly Lite", bonusLabel: "\u09E8 \u09B8\u09C7\u0995\u09C7\u09A8\u09CD\u09A1\u09C7 \u099F\u09AA\u0986\u09AA", priceBdt: 40, inStock: true },
  { id: "wl-2x", gameId: "weekly-lite", amountLabel: "2X Weekly Lite", bonusLabel: "Instant Delivery", priceBdt: 80, inStock: true },
  { id: "wl-3x", gameId: "weekly-lite", amountLabel: "3X Weekly Lite", bonusLabel: "Instant Delivery", priceBdt: 120, inStock: true },
  { id: "wl-5x", gameId: "weekly-lite", amountLabel: "5X Weekly Lite", bonusLabel: "Best Combo", priceBdt: 200, popular: true, inStock: true },
  // Level Up Pass
  { id: "lu-6", gameId: "level-up-pass", amountLabel: "Level Up Package - Level 6", bonusLabel: "Instant UID", priceBdt: 43, inStock: true },
  { id: "lu-10", gameId: "level-up-pass", amountLabel: "Level Up Package - Level 10", bonusLabel: "Instant UID", priceBdt: 75, inStock: true },
  { id: "lu-15", gameId: "level-up-pass", amountLabel: "Level Up Package - Level 15", bonusLabel: "Instant UID", priceBdt: 75, inStock: true },
  { id: "lu-20", gameId: "level-up-pass", amountLabel: "Level Up Package - Level 20", bonusLabel: "Instant UID", priceBdt: 75, inStock: true },
  { id: "lu-25", gameId: "level-up-pass", amountLabel: "Level Up Package - Level 25", bonusLabel: "Instant UID", priceBdt: 75, inStock: true },
  { id: "lu-30", gameId: "level-up-pass", amountLabel: "Level Up Package - Level 30", bonusLabel: "Instant UID", priceBdt: 105, inStock: true },
  { id: "lu-full", gameId: "level-up-pass", amountLabel: "Full Level Up (1270 Diamond)", bonusLabel: "Lv.6 to Lv.30 Complete", priceBdt: 448, popular: true, inStock: true },
  // Indonesia Server
  { id: "in-50", gameId: "indonesia-server", amountLabel: "50 Diamond (Indo)", bonusLabel: "Indonesia Server", priceBdt: 65, inStock: true },
  { id: "in-70", gameId: "indonesia-server", amountLabel: "70 Diamond (Indo)", bonusLabel: "Indonesia Server", priceBdt: 90, inStock: true },
  { id: "in-100", gameId: "indonesia-server", amountLabel: "100 Diamond (Indo)", bonusLabel: "Indonesia Server", priceBdt: 130, inStock: true },
  { id: "in-140", gameId: "indonesia-server", amountLabel: "140 Diamond (Indo)", bonusLabel: "Indonesia Server", priceBdt: 180, inStock: true },
  { id: "in-355", gameId: "indonesia-server", amountLabel: "355 Diamond (Indo)", bonusLabel: "Indonesia Server", priceBdt: 445, popular: true, inStock: true },
  { id: "in-720", gameId: "indonesia-server", amountLabel: "720 Diamond (Indo)", bonusLabel: "Indonesia Server", priceBdt: 890, inStock: true },
  { id: "in-7290", gameId: "indonesia-server", amountLabel: "7290 Diamond (Indo)", bonusLabel: "Indonesia Server", priceBdt: 8800, inStock: true },
  { id: "in-w", gameId: "indonesia-server", amountLabel: "Weekly (Indo)", bonusLabel: "Indonesia Server", priceBdt: 255, inStock: true },
  { id: "in-m", gameId: "indonesia-server", amountLabel: "Monthly (Indo)", bonusLabel: "Indonesia Server", priceBdt: 800, inStock: true },
  // Guild Glory Bot
  { id: "gb-4", gameId: "guild-glory-bot", amountLabel: "4 Glory Bot", bonusLabel: "\u26A1 \u09E8 \u09B8\u09C7\u0995\u09C7\u09A8\u09CD\u09A1\u09C7 \u099F\u09AA\u0986\u09AA", priceBdt: 145, inStock: true },
  { id: "gb-8", gameId: "guild-glory-bot", amountLabel: "8 Glory Bot", bonusLabel: "\u26A1 \u09E8 \u09B8\u09C7\u0995\u09C7\u09A8\u09CD\u09A1\u09C7 \u099F\u09AA\u0986\u09AA", priceBdt: 290, popular: true, inStock: true },
  { id: "gb-12", gameId: "guild-glory-bot", amountLabel: "12 Glory Bot", bonusLabel: "\u26A1 \u09E8 \u09B8\u09C7\u0995\u09C7\u09A8\u09CD\u09A1\u09C7 \u099F\u09AA\u0986\u09AA", priceBdt: 430, inStock: true },
  { id: "gb-16", gameId: "guild-glory-bot", amountLabel: "16 Glory Bot", bonusLabel: "\u26A1 \u09E8 \u09B8\u09C7\u0995\u09C7\u09A8\u09CD\u09A1\u09C7 \u099F\u09AA\u0986\u09AA", priceBdt: 560, inStock: true },
  // Secondary Multi-Games
  { id: "8bp-1", gameId: "8ball", amountLabel: "60 Pool Cash", bonusLabel: "+10K Coins", priceBdt: 120, inStock: true },
  { id: "8bp-2", gameId: "8ball", amountLabel: "200 Pool Cash", bonusLabel: "+50K Coins", priceBdt: 340, popular: true, inStock: true },
  { id: "8bp-3", gameId: "8ball", amountLabel: "550 Pool Cash", bonusLabel: "+150K Coins", priceBdt: 820, inStock: true },
  { id: "8bp-4", gameId: "8ball", amountLabel: "1,250 Pool Cash", bonusLabel: "+500K Coins", priceBdt: 1650, inStock: true },
  { id: "8bp-5", gameId: "8ball", amountLabel: "Pro Membership", bonusLabel: "30 Days VIP", priceBdt: 590, inStock: true },
  { id: "8bp-6", gameId: "8ball", amountLabel: "3,000 Pool Cash", bonusLabel: "+2M Coins", priceBdt: 3450, inStock: true },
  { id: "pubg-1", gameId: "pubg", amountLabel: "60 UC", bonusLabel: "Global UID", priceBdt: 115, inStock: true },
  { id: "pubg-2", gameId: "pubg", amountLabel: "325 UC", bonusLabel: "+25 Bonus UC", priceBdt: 540, popular: true, inStock: true },
  { id: "pubg-3", gameId: "pubg", amountLabel: "660 UC", bonusLabel: "+60 Bonus UC", priceBdt: 1080, inStock: true },
  { id: "pubg-4", gameId: "pubg", amountLabel: "1,800 UC", bonusLabel: "+300 Bonus UC", priceBdt: 2700, inStock: true },
  { id: "pubg-5", gameId: "pubg", amountLabel: "Royale Pass Pack", bonusLabel: "Instant Code", priceBdt: 1120, inStock: true },
  { id: "pubg-6", gameId: "pubg", amountLabel: "3,850 UC", bonusLabel: "+850 Bonus UC", priceBdt: 5400, inStock: true },
  { id: "ml-1", gameId: "mlbb", amountLabel: "86 Diamonds", bonusLabel: "78 + 8 Bonus", priceBdt: 145, inStock: true },
  { id: "ml-2", gameId: "mlbb", amountLabel: "257 Diamonds", bonusLabel: "234 + 23 Bonus", priceBdt: 425, popular: true, inStock: true },
  { id: "ml-3", gameId: "mlbb", amountLabel: "514 Diamonds", bonusLabel: "468 + 46 Bonus", priceBdt: 840, inStock: true },
  { id: "ml-4", gameId: "mlbb", amountLabel: "Weekly Diamond Pass", bonusLabel: "220 Diamonds", priceBdt: 210, inStock: true },
  { id: "ml-5", gameId: "mlbb", amountLabel: "1,050 Diamonds", bonusLabel: "955 + 95 Bonus", priceBdt: 1680, inStock: true },
  { id: "ml-6", gameId: "mlbb", amountLabel: "2,195 Diamonds", bonusLabel: "1995 + 200 Bonus", priceBdt: 3350, inStock: true }
];
var VIP_RANKS = [
  {
    rank: "Bronze",
    multiplier: 1,
    minSpendBdt: 0,
    discountPercent: 0,
    spinBonusExtra: 0,
    emoji: "\u{1F949}",
    perks: ["Daily free spin & regular offers", "Eligible for Promo & Spin Offer stacking"]
  },
  {
    rank: "Silver",
    multiplier: 2,
    minSpendBdt: 1e3,
    discountPercent: 2,
    spinBonusExtra: 5,
    emoji: "\u{1F948}",
    perks: [
      "2% Auto VIP Discount on every order",
      "+5% Spin Bonus Boost on checkout",
      "Rank-up bonus: +1 Golden Spin"
    ]
  },
  {
    rank: "Gold",
    multiplier: 3,
    minSpendBdt: 3e3,
    discountPercent: 4,
    spinBonusExtra: 10,
    emoji: "\u{1F947}",
    perks: [
      "4% Auto VIP Discount on every order",
      "+10% Spin Bonus Boost on checkout",
      "Rank-up bonus: +1 Golden Spin"
    ]
  },
  {
    rank: "Diamond",
    multiplier: 4,
    minSpendBdt: 8e3,
    discountPercent: 7,
    spinBonusExtra: 15,
    emoji: "\u{1F48E}",
    perks: [
      "7% Max Auto VIP Discount on every order",
      "+15% Spin Bonus Boost & priority delivery",
      "Rank-up bonus: +1 Golden Spin & Elite Status"
    ]
  }
];
function getVipRankMultiplier(rank) {
  const found = VIP_RANKS.find((r) => r.rank === rank);
  return found ? found.multiplier : 1;
}
function getVipSpendStatus(spendRaw) {
  const spend = Math.max(0, Number(spendRaw) || 0);
  let idx = 0;
  for (let i = 0; i < VIP_RANKS.length; i++) {
    if (spend >= VIP_RANKS[i].minSpendBdt) idx = i;
  }
  const current = VIP_RANKS[idx];
  const next = idx < VIP_RANKS.length - 1 ? VIP_RANKS[idx + 1] : null;
  if (!next) {
    return {
      rank: current.rank,
      multiplier: current.multiplier,
      lifetimeSpendBdt: spend,
      discountPercent: current.discountPercent,
      nextRank: null,
      nextThresholdBdt: current.minSpendBdt,
      progressPercent: 100
    };
  }
  const span = Math.max(1, next.minSpendBdt - current.minSpendBdt);
  const progressPercent = Math.min(100, Math.round((spend - current.minSpendBdt) / span * 100));
  return {
    rank: current.rank,
    multiplier: current.multiplier,
    lifetimeSpendBdt: spend,
    discountPercent: current.discountPercent,
    nextRank: next.rank,
    nextThresholdBdt: next.minSpendBdt,
    progressPercent
  };
}
function validatePlayerUid(game, rawUid) {
  const cleaned = rawUid.trim().replace(/\s+/g, " ");
  if (!cleaned) {
    return { valid: false, cleaned, error: `Please enter a valid ${game.uidLabel}.` };
  }
  const digitsOnly = cleaned.replace(/[^0-9]/g, "");
  if (game.id === "8ball") {
    if (!/^[0-9-]+$/.test(cleaned) || digitsOnly.length < 8 || digitsOnly.length > 14) {
      return {
        valid: false,
        cleaned,
        error: "8 Ball Pool Unique ID must be 8-14 digits (e.g. 318-492-014-8)."
      };
    }
    return { valid: true, cleaned, error: "" };
  }
  if ([
    "freefire",
    "ff-likes",
    "uid-topup",
    "weekly-monthly",
    "weekly-lite",
    "level-up-pass",
    "indonesia-server"
  ].includes(game.id)) {
    if (!/^\d{6,15}$/.test(cleaned)) {
      return {
        valid: false,
        cleaned,
        error: "\u09B8\u09A0\u09BF\u0995 Free Fire Player UID \u09A6\u09BF\u09A8 (\u09EC \u09A5\u09C7\u0995\u09C7 \u09E7\u09EB \u09B8\u0982\u0996\u09CD\u09AF\u09BE\u09B0 \u09A1\u09BF\u099C\u09BF\u099F)\u0964"
      };
    }
    return { valid: true, cleaned, error: "" };
  }
  if (game.id === "pubg") {
    if (!/^\d{8,14}$/.test(cleaned)) {
      return {
        valid: false,
        cleaned,
        error: "PUBG Mobile Character ID must be 8 to 14 digits."
      };
    }
    return { valid: true, cleaned, error: "" };
  }
  if (game.id === "mlbb" || game.requiresZone) {
    if (!/\d{5,12}[\s(-]+\d{3,6}\)?/.test(cleaned)) {
      return {
        valid: false,
        cleaned,
        error: "Enter both User ID and Zone ID for Mobile Legends (e.g. 10492831 (2041))."
      };
    }
    return { valid: true, cleaned, error: "" };
  }
  if (game.id === "guild-glory-bot") {
    if (!/^[A-Za-z0-9-]+$/.test(cleaned) || cleaned.length < 5) {
      return {
        valid: false,
        cleaned,
        error: "\u09B8\u09A0\u09BF\u0995 Guild ID \u09A6\u09BF\u09A8 (\u09A8\u09CD\u09AF\u09C2\u09A8\u09A4\u09AE \u09EB \u0985\u0995\u09CD\u09B7\u09B0\u09C7\u09B0 Guild ID)\u0964"
      };
    }
    return { valid: true, cleaned, error: "" };
  }
  if (cleaned.length < 4) {
    return { valid: false, cleaned, error: `Please enter a valid ${game.uidLabel} (min 4 characters).` };
  }
  return { valid: true, cleaned, error: "" };
}

// src/data/leaderboardData.ts
function getProfileRankForSpend(spendRaw) {
  const spend = Math.max(0, Math.round(Number(spendRaw) || 0));
  if (spend >= 100001) return { level: 8, name: "Grand Master" };
  if (spend >= 50001) return { level: 7, name: "Master" };
  if (spend >= 25001) return { level: 6, name: "Heroic" };
  if (spend >= 10001) return { level: 5, name: "Diamond" };
  if (spend >= 5001) return { level: 4, name: "Platinum" };
  if (spend >= 1001) return { level: 3, name: "Gold" };
  if (spend >= 101) return { level: 2, name: "Silver" };
  return { level: 1, name: "Bronze" };
}
var AVATAR_PALETTE = [
  "#ea580c",
  "#0f766e",
  "#15803d",
  "#7e22ce",
  "#be185d",
  "#4f46e5",
  "#0284c7",
  "#b45309",
  "#dc2626",
  "#059669"
];
var SEED_PLAYER_NAMES = [
  "mrkinges",
  "Prince Gaming",
  "FAHIM AL HASAN FF",
  "Zisan Vai YT",
  "Niloy Paul",
  "Habibur-Rahman 2205",
  "Setaj Uddin",
  "Bastob Kolpona",
  "Arefin Meraz",
  "Its Angon",
  "May Miraz",
  "DM RFFF",
  "Abir Hasan",
  "Iasin Arafat",
  "Saidul Alam",
  "ARMAN BHAI",
  "Samim Islam",
  "Md Saiful",
  "Sohan",
  "Free Fire 1",
  "Sakib Ahmed FF",
  "Tanvir Hasan",
  "Nabil Gaming 24",
  "Rafi Islam",
  "Arif Hossain",
  "Siam Chowdhury",
  "Mahmudul Hasan",
  "Mehedi Hasan RX",
  "Sajjad Vai",
  "Borno Hasan",
  "Shamim Khan",
  "Nayeem Ahmed",
  "Rakibul Islam",
  "Jubayer Hossain",
  "Tariqul Islam",
  "Ashikur Rahman",
  "Fahim Hossain",
  "Imran Khan FF",
  "Ridoy Ahmed",
  "Shuvo Sarkar",
  "Alamin Mia",
  "Rony Gaming BD",
  "Sumon Mia",
  "Noman Hossain",
  "Hasan Mahmud",
  "Tanjim Ahmed",
  "Rasel Mia",
  "Mizanur Rahman",
  "Kamrul Hasan",
  "Sohel Rana",
  "Foysal Ahmed",
  "Maruf Hossain",
  "Hridoy Khan",
  "Rubel Ahmed",
  "Biplob Hasan",
  "Jahidul Islam",
  "Farhan Sadik",
  "Tahmid Hasan",
  "Mustafizur FF",
  "Sabbir Hossain",
  "Tamim Iqbal FF",
  "Shakil Ahmed",
  "Mamun Mia",
  "Masud Rana",
  "Anisur Rahman",
  "Saifuddin Mia",
  "Emon Ahmed",
  "Limon Mia",
  "Rifat Hossain",
  "Sajib Khan",
  "Robin Ahmed",
  "Asif Mahmud",
  "Kawsar Mia",
  "Pappu Gaming",
  "Tuhin Sarkar",
  "Naimur Rahman",
  "Polash Ahmed",
  "Sharif Mia",
  "Ovi Hasan",
  "Naim Islam",
  "Sajol Ahmed",
  "Zihad Khan",
  "Mursalin FF",
  "Hasibul Islam",
  "Milon Mia",
  "Redwan Ahmed",
  "Tarek Aziz",
  "Habib Mia",
  "Shanto Gaming",
  "Rayhan Kabir",
  "Rashedul Islam",
  "Siyam Mia",
  "Miraj Hossain",
  "Nafis Iqbal",
  "Rana Ahmed",
  "Sujon Mia",
  "Jisan Khan",
  "Badhon Ahmed",
  "Tanimul Hasan",
  "Rakib FF Pro"
];
var TOP_LIFETIME_ANCHORS = [
  195218,
  178345,
  141904,
  130782,
  94e3,
  78732,
  74370,
  68156,
  64210,
  56838,
  54029,
  50741,
  50640,
  50033,
  46609,
  44652,
  43871,
  41452,
  40978,
  40760
];
function computeTieredSeedSpend(index, period) {
  let base;
  if (index < TOP_LIFETIME_ANCHORS.length) {
    base = TOP_LIFETIME_ANCHORS[index];
  } else {
    const progress = (index - 20) / 79;
    const raw = Math.round(39600 * Math.pow(1 - progress * 0.72, 1.45));
    const jitter = (index * 173 + 37) % 240 - 120;
    base = Math.max(8500, raw + jitter);
  }
  if (period === "lifetime") return base;
  if (period === "monthly") {
    const ratio = 0.34 - index % 5 * 0.012;
    return Math.max(2400, Math.round(base * ratio));
  }
  const weekRatio = 0.13 - index % 4 * 8e-3;
  return Math.max(850, Math.round(base * weekRatio));
}
var TOP_AVATAR_COLORS = {
  mrkinges: "#ea580c",
  "Prince Gaming": "#475569",
  "FAHIM AL HASAN FF": "#d97706",
  "Zisan Vai YT": "#0f766e",
  "Niloy Paul": "#15803d",
  "Habibur-Rahman 2205": "#dc2626",
  "Setaj Uddin": "#475569",
  "Bastob Kolpona": "#b45309",
  "Arefin Meraz": "#94a3b8",
  "Its Angon": "#1e293b",
  "May Miraz": "#be185d",
  "DM RFFF": "#ea580c",
  "Abir Hasan": "#7e22ce",
  "Iasin Arafat": "#be185d",
  "Saidul Alam": "#6366f1",
  "ARMAN BHAI": "#65a30d",
  "Samim Islam": "#166534",
  "Md Saiful": "#b45309",
  Sohan: "#0f172a",
  "Free Fire 1": "#4f46e5"
};
function pickAvatarColor(name) {
  if (TOP_AVATAR_COLORS[name]) return TOP_AVATAR_COLORS[name];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = hash * 31 + name.charCodeAt(i) >>> 0;
  }
  return AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
}
function buildSeededTop100(period) {
  const names = period === "lifetime" ? SEED_PLAYER_NAMES : period === "monthly" ? [...SEED_PLAYER_NAMES.slice(2, 6), ...SEED_PLAYER_NAMES.slice(0, 2), ...SEED_PLAYER_NAMES.slice(6)] : [...SEED_PLAYER_NAMES.slice(3, 8), ...SEED_PLAYER_NAMES.slice(0, 3), ...SEED_PLAYER_NAMES.slice(8)];
  return names.slice(0, 100).map((name, idx) => {
    const metricValue = computeTieredSeedSpend(idx, period);
    const rank = getProfileRankForSpend(metricValue);
    return {
      name,
      vipRank: rank.name,
      rankLevel: rank.level,
      metricValue,
      avatarColor: pickAvatarColor(name),
      isRealUser: false
    };
  });
}
function mergeRealUsersIntoTop100(realUsers, period) {
  const seeded = buildSeededTop100(period);
  const existingNames = /* @__PURE__ */ new Set();
  const realEntries = [];
  for (const u of realUsers) {
    const cleanName = String(u.name || "").trim();
    const val = Math.round(Number(u.metricValue) || 0);
    if (!cleanName || val <= 0) continue;
    const key = cleanName.toLowerCase();
    if (existingNames.has(key)) continue;
    existingNames.add(key);
    const rank = getProfileRankForSpend(val);
    realEntries.push({
      name: cleanName,
      vipRank: rank.name,
      rankLevel: rank.level,
      metricValue: val,
      avatarColor: pickAvatarColor(cleanName),
      isRealUser: true
    });
  }
  const filteredSeeded = seeded.filter((s) => !existingNames.has(s.name.toLowerCase()));
  return [...realEntries, ...filteredSeeded].sort((a, b) => b.metricValue - a.metricValue).slice(0, 100);
}

// server.ts
var DEFAULT_SITE_SETTINGS = {
  siteName: "Crazy_Top_Up (24)",
  logoUrl: "Main logo.jpg",
  themeColor: "#2563eb",
  themeAccent: "#3b82f6",
  fontStyle: "default",
  svgTitleStyle: "none",
  heroBanners: [
    { id: "hb-1", imageUrl: "Banner 1.jpg", linkUrl: "", alt: "Banner 1", active: true },
    { id: "hb-2", imageUrl: "Banner 2.jpg", linkUrl: "", alt: "Banner 2", active: true },
    { id: "hb-3", imageUrl: "Banner 3.jpg", linkUrl: "", alt: "Banner 3", active: true }
  ],
  popupActive: false,
  popupImageUrl: "Notification.jpg",
  popupText: "\u09B8\u09AC\u09A5\u09C7\u0995\u09C7 \u0995\u09AE \u09A6\u09BE\u09AE\u09C7 \u099F\u09AA \u0995\u09B0\u09BE\u09B0 \u099C\u09A8\u09CD\u09AF \u09B8\u09C7\u09B0\u09BE \u0993\u09AF\u09BC\u09C7\u09AC\u09B8\u09BE\u0987\u099F\n\u09E7\u09E6\u09E6% \u09AC\u09BF\u09B6\u09CD\u09AC\u09B8\u09CD\u09A4 \u0993 \u09A6\u09CD\u09B0\u09C1\u09A4 \u09A1\u09C7\u09B2\u09BF\u09AD\u09BE\u09B0\u09BF\u09A4\u09C7\n\u0985\u09B0\u09CD\u09A1\u09BE\u09B0 \u0995\u09B0\u09C1\u09A8 \u09A8\u09BF\u09B6\u09CD\u099A\u09BF\u09A8\u09CD\u09A4\u09C7 \u{1F970}",
  telegramChannel: "https://t.me/crazy_top_up_24",
  telegramGroup: "",
  youtubeChannel: "",
  helplineTitle: "Telegram HelpLine",
  helplineHours: "\u09B8\u0995\u09BE\u09B2 \u09EE\u099F\u09BE \u09A5\u09C7\u0995\u09C7 \u09B0\u09BE\u09A4 \u09E7\u09E8\u099F\u09BE",
  appDownloadMode: "auto",
  appDownloadUrl: "",
  appStoreLabel: "Google Play",
  footerNoticeTitle: "\u09A8\u09CB\u099F\u09BF\u09B6:",
  footerNoticeText: "\u09AF\u09C7\u0995\u09CB\u09A8\u09CB \u0985\u09B0\u09CD\u09A1\u09BE\u09B0-\u09B8\u0982\u0995\u09CD\u09B0\u09BE\u09A8\u09CD\u09A4 \u09B8\u09AE\u09B8\u09CD\u09AF\u09BE\u09B0 \u099C\u09A8\u09CD\u09AF Telegram-\u098F \u0985\u09B0\u09CD\u09A1\u09BE\u09B0\u09C7\u09B0 \u09B8\u09CD\u0995\u09CD\u09B0\u09BF\u09A8\u09B6\u099F \u098F\u09AC\u0982 \u09AA\u09C7\u09AE\u09C7\u09A8\u09CD\u099F\u09C7\u09B0 \u099F\u09CD\u09B0\u09BE\u09A8\u099C\u09C7\u0995\u09B6\u09A8 \u0986\u0987\u09A1\u09BF \u09B2\u09BF\u0996\u09C7 \u09AE\u09C7\u09B8\u09C7\u099C \u09A6\u09BF\u09A8\u0964",
  footerAlertTitle: "\u09AC\u09BF\u09B6\u09C7\u09B7 \u09B8\u09A4\u09B0\u09CD\u0995\u09A4\u09BE:",
  footerAlertText: "\u09E7\u09EE \u09AC\u099B\u09B0\u09C7\u09B0 \u09A8\u09BF\u099A\u09C7 \u0985\u09AD\u09BF\u09AD\u09BE\u09AC\u0995\u09C7\u09B0 \u0985\u09A8\u09C1\u09AE\u09A4\u09BF \u099B\u09BE\u09A1\u09BC\u09BE \u0985\u09B0\u09CD\u09A1\u09BE\u09B0 \u0995\u09B0\u09BE \u09B8\u09AE\u09CD\u09AA\u09C2\u09B0\u09CD\u09A3 \u09A8\u09BF\u09B7\u09BF\u09A6\u09CD\u09A7\u0964",
  productCards: [
    { id: "ff-likes", title: "FF Likes", imageUrl: "FF LIKES.jpg" },
    { id: "uid-topup", title: "UID Topup (BD)", imageUrl: "UID TOPUP (BD).jpg" },
    { id: "weekly-monthly", title: "Weekly/Monthly", imageUrl: "WEEKLYMONTHLY.jpg" },
    { id: "weekly-lite", title: "Weekly Lite", imageUrl: "WEEKLY LITE.jpg" },
    { id: "level-up-pass", title: "Level Up Pass", imageUrl: "LEVEL UP PASS.jpg" },
    { id: "indonesia-server", title: "Indonesia Server", imageUrl: "INDONESIA SERVER.jpg" },
    { id: "guild-glory-bot", title: "Guild Glory Bot", imageUrl: "guild-glory-bot.png" },
    { id: "uid-checker", title: "UID Checker", imageUrl: "uid checker.jpg" }
  ]
};
var DATA_DIR = path.resolve(process.cwd(), "data");
var DB_PATH = path.join(DATA_DIR, "spin-store.json");
function getTodayBD() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(/* @__PURE__ */ new Date());
}
function getYesterdayBD() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(
    new Date(Date.now() - 864e5)
  );
}
function formatTimeBD() {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Dhaka",
    hour: "2-digit",
    minute: "2-digit"
  }).format(/* @__PURE__ */ new Date());
}
function buildDefaultDb() {
  const regularWeights = {};
  REGULAR_WHEEL_WEDGES.forEach((w) => {
    regularWeights[w.id] = w.weight;
  });
  const goldenWeights = {};
  GOLDEN_WHEEL_WEDGES.forEach((w) => {
    goldenWeights[w.id] = w.weight;
  });
  return {
    config: {
      regularWeights,
      goldenWeights,
      rules: { ...DEFAULT_OFFER_RULES },
      paymentNumbers: { ...DEFAULT_PAYMENT_NUMBERS },
      support: { ...DEFAULT_SUPPORT_CONFIG },
      walletCashbackPercent: 3,
      flashSale: {
        active: true,
        title: "Happy Hour Flash Sale \xB7 Extra 5% OFF",
        extraPercent: 5,
        endsAt: Date.now() + 24 * 36e5
      },
      promoCodes: [
        {
          code: "CRAZY10",
          discountType: "percent",
          value: 10,
          minOrderBdt: 100,
          maxDiscountBdt: 120,
          maxUses: 100,
          usedCount: 0,
          active: true
        },
        {
          code: "VIP50",
          discountType: "flat",
          value: 50,
          minOrderBdt: 250,
          maxDiscountBdt: 50,
          maxUses: 50,
          usedCount: 0,
          active: true
        }
      ],
      catalog: {
        games: TOPUP_GAMES.map((g) => ({ ...g })),
        packages: TOPUP_PACKAGES.map((p) => ({ ...p }))
      },
      announcement: {
        active: true,
        tagLabel: "NOTICE",
        text: "24/7 Instant Top-Up active via bKash, Nagad & Rocket \xB7 Upload Payment Screenshot for faster verification!"
      },
      banners: [
        {
          id: "bn-1",
          badge: "DAILY REWARD",
          title: "Spin & Win up to 75% OFF + Mystery Boxes",
          subtitle: "Every order grants +1 Spin & +1 Golden Spin. Stack VIP discounts at checkout!",
          ctaLabel: "Open Spin Wheel",
          actionType: "spin",
          accent: "gold",
          active: true
        },
        {
          id: "bn-2",
          badge: "INSTANT CASHBACK",
          title: "Pay with Crazy Wallet & Earn Instant Cashback",
          subtitle: "Add money via bKash/Nagad/Rocket and enjoy 1-click checkout with zero delay.",
          ctaLabel: "Add Money Now",
          actionType: "wallet",
          accent: "emerald",
          active: true
        },
        {
          id: "bn-3",
          badge: "HOT PROMO",
          title: "Use Code CRAZY10 for Extra 10% OFF",
          subtitle: "Valid on orders \u09F3100+ across Free Fire Top-Up, Likes & Memberships!",
          ctaLabel: "Apply CRAZY10",
          actionType: "promo",
          actionTarget: "CRAZY10",
          accent: "blue",
          active: true
        }
      ],
      siteSettings: JSON.parse(JSON.stringify(DEFAULT_SITE_SETTINGS)),
      telegramBotToken: "",
      telegramChatId: "",
      telegramWebhookSecret: crypto.randomBytes(16).toString("hex"),
      smsWebhookSecret: crypto.randomBytes(16).toString("hex"),
      uddoktapay: {
        enabled: false,
        explicitlyDisabled: false,
        baseUrl: "",
        apiKey: ""
      },
      ucbot: {
        enabled: false,
        explicitlyDisabled: false,
        apiToken: "",
        shellCode: "shell",
        shellUsername: "",
        shellPassword: "",
        shellAutocode: "",
        discordWebhookUrl: "",
        packageRules: {}
      }
    },
    users: {},
    recentWinners: [
      { id: "seed-1", userName: "Sakib", rewardTitle: "\u09F350 Voucher", timeLabel: "2m ago" },
      { id: "seed-2", userName: "Nabil", rewardTitle: "25% OFF", timeLabel: "5m ago" },
      { id: "seed-3", userName: "Tanvir", rewardTitle: "+35% Bonus", timeLabel: "9m ago" },
      { id: "seed-4", userName: "Rafi", rewardTitle: "\u09F3100 Voucher", timeLabel: "14m ago" }
    ],
    spinsLog: [],
    ordersLog: [],
    walletDeposits: [],
    smsPayments: [],
    uddoktaPayments: [],
    unipinVault: [],
    activityLog: []
  };
}
function loadDb() {
  const defaults = buildDefaultDb();
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(DB_PATH)) {
      fs.writeFileSync(DB_PATH, JSON.stringify(defaults, null, 2), "utf8");
      return defaults;
    }
    const raw = fs.readFileSync(DB_PATH, "utf8");
    const parsed = JSON.parse(raw);
    const cfg = parsed.config ?? defaults.config;
    return {
      config: {
        regularWeights: { ...defaults.config.regularWeights, ...cfg.regularWeights || {} },
        goldenWeights: { ...defaults.config.goldenWeights, ...cfg.goldenWeights || {} },
        rules: { ...defaults.config.rules, ...cfg.rules || {} },
        paymentNumbers: { ...defaults.config.paymentNumbers, ...cfg.paymentNumbers || {} },
        support: { ...defaults.config.support, ...cfg.support || {} },
        walletCashbackPercent: typeof cfg.walletCashbackPercent === "number" ? cfg.walletCashbackPercent : defaults.config.walletCashbackPercent,
        flashSale: cfg.flashSale ? { ...defaults.config.flashSale, ...cfg.flashSale } : defaults.config.flashSale,
        promoCodes: Array.isArray(cfg.promoCodes) ? cfg.promoCodes : defaults.config.promoCodes,
        catalog: (() => {
          const cat = cfg.catalog && Array.isArray(cfg.catalog.games) && Array.isArray(cfg.catalog.packages) ? { games: [...cfg.catalog.games], packages: [...cfg.catalog.packages] } : defaults.config.catalog;
          TOPUP_GAMES.forEach((g) => {
            if (!cat.games.some((eg) => eg && eg.id === g.id)) {
              cat.games.push({ ...g });
            }
          });
          TOPUP_PACKAGES.forEach((pk) => {
            if (!cat.packages.some((ep) => ep && ep.id === pk.id)) {
              cat.packages.push({ ...pk });
            }
          });
          return cat;
        })(),
        announcement: cfg.announcement && typeof cfg.announcement.text === "string" ? { ...defaults.config.announcement, ...cfg.announcement } : defaults.config.announcement,
        banners: Array.isArray(cfg.banners) && cfg.banners.length > 0 ? cfg.banners : defaults.config.banners,
        siteSettings: cfg.siteSettings && typeof cfg.siteSettings === "object" ? (() => {
          const mergedCards = Array.isArray(cfg.siteSettings.productCards) && cfg.siteSettings.productCards.length > 0 ? [...cfg.siteSettings.productCards] : [...DEFAULT_SITE_SETTINGS.productCards];
          DEFAULT_SITE_SETTINGS.productCards.forEach((defCard) => {
            if (!mergedCards.some((pc) => pc && pc.id === defCard.id)) {
              mergedCards.push({ ...defCard });
            }
          });
          return {
            ...DEFAULT_SITE_SETTINGS,
            ...cfg.siteSettings,
            heroBanners: Array.isArray(cfg.siteSettings.heroBanners) && cfg.siteSettings.heroBanners.length > 0 ? cfg.siteSettings.heroBanners : DEFAULT_SITE_SETTINGS.heroBanners,
            productCards: mergedCards
          };
        })() : JSON.parse(JSON.stringify(DEFAULT_SITE_SETTINGS)),
        telegramBotToken: typeof cfg.telegramBotToken === "string" ? cfg.telegramBotToken : "",
        telegramChatId: typeof cfg.telegramChatId === "string" ? cfg.telegramChatId : "",
        telegramWebhookSecret: typeof cfg.telegramWebhookSecret === "string" && cfg.telegramWebhookSecret.trim().length >= 16 ? cfg.telegramWebhookSecret.trim() : defaults.config.telegramWebhookSecret,
        smsWebhookSecret: typeof cfg.smsWebhookSecret === "string" && cfg.smsWebhookSecret.trim().length >= 8 ? cfg.smsWebhookSecret.trim() : defaults.config.smsWebhookSecret,
        uddoktapay: cfg.uddoktapay && typeof cfg.uddoktapay === "object" ? {
          enabled: Boolean(cfg.uddoktapay.enabled),
          explicitlyDisabled: Boolean(cfg.uddoktapay.explicitlyDisabled),
          baseUrl: typeof cfg.uddoktapay.baseUrl === "string" ? cfg.uddoktapay.baseUrl.trim() : "",
          apiKey: typeof cfg.uddoktapay.apiKey === "string" ? cfg.uddoktapay.apiKey.trim() : ""
        } : defaults.config.uddoktapay,
        ucbot: cfg.ucbot && typeof cfg.ucbot === "object" ? {
          enabled: Boolean(cfg.ucbot.enabled),
          explicitlyDisabled: Boolean(cfg.ucbot.explicitlyDisabled),
          apiToken: typeof cfg.ucbot.apiToken === "string" ? cfg.ucbot.apiToken.trim() : "",
          shellCode: cfg.ucbot.shellCode === "sgshell" ? "sgshell" : "shell",
          shellUsername: typeof cfg.ucbot.shellUsername === "string" ? cfg.ucbot.shellUsername.trim() : "",
          shellPassword: typeof cfg.ucbot.shellPassword === "string" ? cfg.ucbot.shellPassword : "",
          shellAutocode: typeof cfg.ucbot.shellAutocode === "string" ? cfg.ucbot.shellAutocode.trim() : "",
          discordWebhookUrl: typeof cfg.ucbot.discordWebhookUrl === "string" ? cfg.ucbot.discordWebhookUrl.trim() : "",
          packageRules: cfg.ucbot.packageRules && typeof cfg.ucbot.packageRules === "object" ? cfg.ucbot.packageRules : {}
        } : defaults.config.ucbot
      },
      users: parsed.users && typeof parsed.users === "object" ? parsed.users : {},
      recentWinners: Array.isArray(parsed.recentWinners) ? parsed.recentWinners.map((w) => ({
        ...w,
        rewardTitle: String(w.rewardTitle || "").replace(/ভাউচার/g, "Voucher")
      })) : defaults.recentWinners,
      spinsLog: Array.isArray(parsed.spinsLog) ? parsed.spinsLog : [],
      ordersLog: Array.isArray(parsed.ordersLog) ? parsed.ordersLog : [],
      walletDeposits: Array.isArray(parsed.walletDeposits) ? parsed.walletDeposits : [],
      smsPayments: Array.isArray(parsed.smsPayments) ? parsed.smsPayments : [],
      uddoktaPayments: Array.isArray(parsed.uddoktaPayments) ? parsed.uddoktaPayments : [],
      unipinVault: Array.isArray(parsed.unipinVault) ? parsed.unipinVault : [],
      activityLog: Array.isArray(parsed.activityLog) ? parsed.activityLog : []
    };
  } catch {
    return defaults;
  }
}
function saveDb(db) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf8");
  } catch (err) {
    console.error("Failed saving spin-store.json:", err);
  }
}
function normalizeTrxId(raw) {
  return String(raw || "").trim().toUpperCase().replace(/\s+/g, "");
}
function findDuplicateTrxId(db, trxRaw) {
  const trxClean = normalizeTrxId(trxRaw);
  if (!trxClean) return null;
  const dupOrder = db.ordersLog.find(
    (o) => o.status !== "Rejected" && normalizeTrxId(o.trxId) === trxClean
  );
  if (dupOrder) return { type: "order", refId: dupOrder.id };
  const dupDep = db.walletDeposits.find(
    (d) => d.status !== "Rejected" && normalizeTrxId(d.trxId) === trxClean
  );
  if (dupDep) return { type: "deposit", refId: dupDep.id };
  return null;
}
function getSmsWebhookSecret(db) {
  const envSec = (process.env.SMS_WEBHOOK_SECRET || "").trim();
  if (envSec.length >= 8) return envSec;
  return (db.config.smsWebhookSecret || "").trim();
}
function timingSafeEqualsStr(a, b) {
  if (!a || !b) return false;
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}
function verifySmsWebhookSecret(req, db) {
  const expected = getSmsWebhookSecret(db);
  if (!expected) return false;
  const authHdr = String(req.header("authorization") || "");
  const bearer = authHdr.toLowerCase().startsWith("bearer ") ? authHdr.slice(7).trim() : "";
  const bodySecret = req.body && typeof req.body.secret === "string" ? String(req.body.secret).trim() : "";
  const candidate = (req.header("x-webhook-key") || bearer || bodySecret || "").trim();
  return timingSafeEqualsStr(candidate, expected);
}
function isDisallowedPrivateHost(hostnameRaw) {
  const host = hostnameRaw.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host) return true;
  if (host === "localhost" || host === "::1" || host === "0.0.0.0" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) {
    return true;
  }
  const m = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    if (a === 127 || a === 10 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
  }
  if (/^(fc|fd|fe80):/i.test(host)) return true;
  return false;
}
function validateUddoktaBaseUrl(rawUrl) {
  const trimmed = String(rawUrl || "").trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return "";
    if (parsed.username || parsed.password) return "";
    if (isDisallowedPrivateHost(parsed.hostname)) return "";
    const cleanPath = parsed.pathname.replace(/\/+$/, "").replace(/\/api(?:\/checkout-v2|\/verify-payment)?$/i, "");
    return `${parsed.origin}${cleanPath}`;
  } catch {
    return "";
  }
}
function getUddoktaCredentials(db) {
  const envKey = (process.env.UDDOKTAPAY_API_KEY || "").trim();
  const envBase = (process.env.UDDOKTAPAY_BASE_URL || "").trim();
  const dbCfg = db.config.uddoktapay || {
    enabled: false,
    explicitlyDisabled: false,
    baseUrl: "",
    apiKey: ""
  };
  const apiKey = envKey || String(dbCfg.apiKey || "").trim();
  const baseUrl = validateUddoktaBaseUrl(envBase || dbCfg.baseUrl || "");
  const envManaged = Boolean(envKey || envBase);
  const configured = Boolean(apiKey && baseUrl);
  const enabled = configured && (envManaged ? dbCfg.explicitlyDisabled !== true : Boolean(dbCfg.enabled));
  return { enabled, baseUrl, apiKey, envManaged };
}
function isUddoktaReady(db) {
  return getUddoktaCredentials(db).enabled;
}
function sanitizeReturnHash(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  return /^#[a-zA-Z0-9_-]{1,40}$/.test(s) ? s : "";
}
function getSafeRequestOrigin(req) {
  const envUrl = String(process.env.APP_URL || "").trim().replace(/\/+$/, "");
  if (envUrl && /^https?:\/\/[^/]+$/i.test(envUrl) && !envUrl.includes("MY_APP_URL")) {
    return envUrl;
  }
  const proto = String(req.header("x-forwarded-proto") || req.protocol || "https").split(",")[0].trim();
  const host = String(req.header("x-forwarded-host") || req.get("host") || "localhost:3000").split(",")[0].trim();
  return `${proto}://${host}`;
}
function parseMobileBankingSms(payload) {
  const rawSender = String(
    payload.sender ?? payload.from ?? payload.phone ?? payload.address ?? ""
  ).trim().slice(0, 64);
  const rawText = String(
    payload.text ?? payload.msg ?? payload.message ?? payload.body ?? payload.sms ?? payload.content ?? ""
  ).trim().slice(0, 1e3);
  const combined = `${rawSender} ${rawText}`.toLowerCase();
  const explicitProv = String(payload.provider || "").trim().toLowerCase();
  let provider = "Unknown";
  if (explicitProv.includes("bkash") || combined.includes("bkash") || combined.includes("b-kash") || combined.includes("\u09AC\u09BF\u0995\u09BE\u09B6")) {
    provider = "bKash";
  } else if (explicitProv.includes("nagad") || combined.includes("nagad") || combined.includes("\u09A8\u0997\u09A6")) {
    provider = "Nagad";
  } else if (explicitProv.includes("rocket") || combined.includes("rocket") || combined.includes("16216") || combined.includes("dbbl") || combined.includes("\u09B0\u0995\u09C7\u099F")) {
    provider = "Rocket";
  } else if (explicitProv.includes("upay") || combined.includes("upay") || combined.includes("\u0989\u09AA\u09BE\u09DF") || combined.includes("\u0989\u09AA\u09BE\u09AF\u09BC")) {
    provider = "Upay";
  }
  let trxId = normalizeTrxId(typeof payload.trxId === "string" ? payload.trxId : "");
  if (!trxId && rawText) {
    const trxMatch = rawText.match(/(?:TrxID|TxnID|TxnId|Transaction\s*ID|Trans\s*ID|Ref)\s*[:#\-]?\s*([A-Z0-9]{5,20})/i);
    if (trxMatch && trxMatch[1]) {
      trxId = normalizeTrxId(trxMatch[1]);
    }
  }
  let amountNum = Number(payload.amount);
  if (!Number.isFinite(amountNum) || amountNum <= 0) {
    const primaryAmt = rawText.match(/(?:received|cash\s*in|payment(?:\s*of)?|send\s*money|amount\s*[:\-]?)\s*(?:tk\.?|bdt|৳)?\s*([\d,]{1,10}(?:\.\d{1,2})?)/i) || rawText.match(/(?:tk\.?|bdt|৳)\s*([\d,]{1,10}(?:\.\d{1,2})?)/i) || rawText.match(/([\d,]{1,10}(?:\.\d{1,2})?)\s*(?:tk|bdt|টাকা)/i);
    if (primaryAmt && primaryAmt[1]) {
      amountNum = Number(primaryAmt[1].replace(/,/g, ""));
    }
  }
  const amountBdt = Number.isFinite(amountNum) && amountNum > 0 ? Math.round(amountNum) : 0;
  let senderPhone = rawSender;
  const phoneMatch = rawText.match(/(?:from|sender|a\/c)\s*[:\-]?\s*(01\d{9}|\+?8801\d{9})/i);
  if (phoneMatch && phoneMatch[1]) {
    senderPhone = phoneMatch[1];
  }
  if (!trxId || trxId.length < 4) {
    return { ok: false, error: "Could not extract a valid TrxID from SMS payload.", provider, amountBdt, trxId: "", sender: senderPhone || "SMS", rawText };
  }
  if (amountBdt < 10) {
    return { ok: false, error: "Could not extract a valid payment amount (>= \u09F310) from SMS.", provider, amountBdt: 0, trxId, sender: senderPhone || "SMS", rawText };
  }
  return {
    ok: true,
    provider,
    amountBdt,
    trxId,
    sender: senderPhone || provider,
    rawText: rawText || `${provider} Tk ${amountBdt} TrxID ${trxId}`
  };
}
function tryAutoMatchSmsWithPending(db, sms) {
  if (sms.status !== "Unused") return null;
  const pendingDep = db.walletDeposits.find(
    (d) => d.status === "Pending" && normalizeTrxId(d.trxId) === sms.trxId && Math.round(Number(d.amountBdt)) === Math.round(sms.amountBdt)
  );
  if (pendingDep) {
    pendingDep.status = "Approved";
    pendingDep.autoMatched = true;
    const owner = db.users[pendingDep.userIdentifier.toLowerCase()];
    if (owner) {
      owner.walletBalanceBdt = (owner.walletBalanceBdt || 0) + pendingDep.amountBdt;
      const rItem = (owner.walletRequests || []).find((r) => r.id === pendingDep.id);
      if (rItem) {
        rItem.status = "Approved";
        rItem.autoMatched = true;
      }
    }
    sms.status = "Matched";
    sms.matchedRefId = pendingDep.id;
    logActivity(
      db,
      "Auto-Approved via SMS",
      `${pendingDep.id} \xB7 \u09F3${pendingDep.amountBdt} (${sms.provider}, TrxID: ${sms.trxId}) credited automatically to ${pendingDep.userName}`,
      "success",
      "SMS Auto-Matcher"
    );
    return { matchedType: "deposit", refId: pendingDep.id, userName: pendingDep.userName, amountBdt: pendingDep.amountBdt };
  }
  const pendingOrd = db.ordersLog.find(
    (o) => o.status === "Pending" && o.trxId && normalizeTrxId(o.trxId) === sms.trxId && Math.round(Number(o.finalPrice)) === Math.round(sms.amountBdt)
  );
  if (pendingOrd) {
    pendingOrd.status = "Processing";
    pendingOrd.autoMatched = true;
    const owner = db.users[pendingOrd.userIdentifier.toLowerCase()];
    if (owner) {
      const uOrd = owner.orders.find((o) => o.id === pendingOrd.id);
      if (uOrd) {
        uOrd.status = "Processing";
        uOrd.autoMatched = true;
      }
    }
    sms.status = "Matched";
    sms.matchedRefId = pendingOrd.id;
    logActivity(
      db,
      "Order Verified via SMS",
      `${pendingOrd.id} \xB7 \u09F3${pendingOrd.finalPrice} (${sms.provider}, TrxID: ${sms.trxId}) moved to Processing automatically`,
      "success",
      "SMS Auto-Matcher"
    );
    return {
      matchedType: "order",
      refId: pendingOrd.id,
      userName: pendingOrd.userName,
      amountBdt: pendingOrd.finalPrice,
      matchedOrder: pendingOrd
    };
  }
  return null;
}
var UCBOT_API_BASE = "https://ffapi.ucbot.net";
function maskVoucherCode(code) {
  const clean = String(code || "").trim();
  if (clean.length <= 8) return "\u2022\u2022\u2022\u2022" + clean.slice(-3);
  return clean.slice(0, 5) + "\u2022\u2022\u2022\u2022" + clean.slice(-4);
}
function validateDiscordWebhookUrl(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  try {
    const u = new URL(s);
    if (u.protocol !== "https:") return "";
    const host = u.hostname.toLowerCase();
    if (host !== "discord.com" && host !== "discordapp.com") return "";
    if (!/^\/api\/webhooks\/\d{10,25}\/[A-Za-z0-9._-]{20,140}$/.test(u.pathname)) return "";
    return u.toString();
  } catch {
    return "";
  }
}
function getUcbotCredentials(db) {
  const envToken = (process.env.UCBOT_API_TOKEN || "").trim();
  const cfg = db.config.ucbot || {
    enabled: false,
    explicitlyDisabled: false,
    apiToken: "",
    shellCode: "shell",
    shellUsername: "",
    shellPassword: "",
    shellAutocode: "",
    discordWebhookUrl: "",
    packageRules: {}
  };
  const apiToken = envToken || String(cfg.apiToken || "").trim();
  const envManaged = Boolean(envToken);
  const configured = Boolean(apiToken);
  const enabled = configured && (envManaged ? cfg.explicitlyDisabled !== true : Boolean(cfg.enabled));
  return {
    enabled,
    apiToken,
    envManaged,
    shellCode: cfg.shellCode === "sgshell" ? "sgshell" : "shell",
    shellUsername: String(cfg.shellUsername || "").trim(),
    shellPassword: String(cfg.shellPassword || ""),
    shellAutocode: String(cfg.shellAutocode || "").trim(),
    discordWebhookUrl: validateDiscordWebhookUrl(String(cfg.discordWebhookUrl || "")),
    packageRules: cfg.packageRules && typeof cfg.packageRules === "object" ? cfg.packageRules : {}
  };
}
function getPublicAutoOrderBotMeta(db) {
  const c = getUcbotCredentials(db);
  if (!c.enabled) return { enabled: false, autoPackageIds: [] };
  const autoPackageIds = Object.entries(c.packageRules).filter(([, rule]) => rule && rule.mode !== "manual").map(([id]) => id);
  return {
    enabled: true,
    autoPackageIds
  };
}
function sanitizeUcbotForAdmin(db) {
  const c = getUcbotCredentials(db);
  return {
    enabled: c.enabled,
    hasApiToken: Boolean(c.apiToken),
    envManaged: c.envManaged,
    shellCode: c.shellCode,
    shellUsername: c.shellUsername,
    hasShellPassword: Boolean(c.shellPassword),
    hasShellAutocode: Boolean(c.shellAutocode),
    hasDiscordWebhook: Boolean(c.discordWebhookUrl),
    packageRules: c.packageRules
  };
}
async function sendDiscordAlert(db, opts) {
  const creds = getUcbotCredentials(db);
  if (!creds.discordWebhookUrl) {
    return { ok: false, error: "Discord Webhook URL is not configured." };
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8e3);
  try {
    const resp = await fetch(creds.discordWebhookUrl, {
      method: "POST",
      signal: ctrl.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "FF Auto Order Bot",
        embeds: [
          {
            title: opts.title.slice(0, 200),
            description: opts.description.slice(0, 1800),
            color: opts.color ?? 1357990,
            timestamp: (/* @__PURE__ */ new Date()).toISOString()
          }
        ]
      })
    });
    if (!resp.ok) return { ok: false, error: `Discord HTTP ${resp.status}` };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Discord webhook error" };
  } finally {
    clearTimeout(timer);
  }
}
function sanitizeVaultForAdmin(db) {
  const vault = Array.isArray(db.unipinVault) ? db.unipinVault : [];
  const stockByPackage = {};
  for (const item of vault) {
    if (item && item.status === "Unused" && item.packageId) {
      stockByPackage[item.packageId] = (stockByPackage[item.packageId] || 0) + 1;
    }
  }
  return {
    stockByPackage,
    items: vault.slice(0, 120).map((item) => ({
      id: item.id,
      packageId: item.packageId,
      maskedCode: maskVoucherCode(item.code),
      status: item.status,
      addedAt: item.addedAt,
      usedByOrderId: item.usedByOrderId,
      detail: item.detail
    }))
  };
}
function resolveOrderPackageRule(db, ord) {
  const c = getUcbotCredentials(db);
  let pkgId = String(ord.packageId || "").trim();
  if (!pkgId) {
    const cleanLbl = String(ord.packageLabel || "").trim();
    const matchedPkg = (db.config.catalog?.packages || []).find(
      (pk) => pk && pk.amountLabel && cleanLbl.indexOf(pk.amountLabel) === 0
    );
    if (matchedPkg) pkgId = matchedPkg.id;
  }
  if (!pkgId) return null;
  const rule = c.packageRules[pkgId];
  if (!rule || rule.mode === "manual") return null;
  return { packageId: pkgId, rule };
}
function syncOrderFieldsToOwner(db, ord) {
  const owner = db.users[String(ord.userIdentifier || "").toLowerCase()];
  if (!owner) return;
  const uOrd = (owner.orders || []).find((o) => o.id === ord.id);
  if (uOrd) {
    uOrd.status = ord.status;
    uOrd.autoMatched = ord.autoMatched;
    uOrd.autoDeliveryStatus = ord.autoDeliveryStatus;
    uOrd.autoDeliveryNote = ord.autoDeliveryNote;
    uOrd.deliveredNickname = ord.deliveredNickname;
    if (ord.packageId) uOrd.packageId = ord.packageId;
  }
}
async function tryAutoDeliverOrder(db, ord, actor = "UcBot Auto-Delivery") {
  const creds = getUcbotCredentials(db);
  if (!creds.enabled || !creds.apiToken) {
    return { attempted: false, delivered: false, error: "UCBOT_DISABLED" };
  }
  if (ord.autoDeliveryStatus === "InProgress" || ord.autoDeliveryStatus === "Delivered") {
    return { attempted: false, delivered: ord.autoDeliveryStatus === "Delivered", error: "ALREADY_HANDLED" };
  }
  const resolved = resolveOrderPackageRule(db, ord);
  if (!resolved) {
    return { attempted: false, delivered: false, error: "NO_AUTO_RULE" };
  }
  const cleanUid = String(ord.playerUid || "").trim();
  if (!/^\d{5,15}$/.test(cleanUid)) {
    ord.autoDeliveryStatus = "Failed";
    ord.autoDeliveryNote = "Invalid FF UID format for auto-delivery";
    syncOrderFieldsToOwner(db, ord);
    saveDb(db);
    return { attempted: true, delivered: false, error: ord.autoDeliveryNote };
  }
  const { packageId, rule } = resolved;
  ord.packageId = packageId;
  if (rule.mode === "unipin") {
    if (!Array.isArray(db.unipinVault)) db.unipinVault = [];
    const needed = Math.max(1, Math.min(5, Math.round(Number(rule.unipinCount) || 1)));
    const unused = db.unipinVault.filter((v) => v.packageId === packageId && v.status === "Unused");
    if (unused.length < needed) {
      ord.autoDeliveryStatus = "Failed";
      ord.autoDeliveryNote = `UniPin Stock Low (Need ${needed}, Available ${unused.length})`;
      syncOrderFieldsToOwner(db, ord);
      logActivity(
        db,
        "Auto-Delivery Stock Empty",
        `${ord.id} (${ord.packageLabel}) paused \u2014 ${ord.autoDeliveryNote}`,
        "warning",
        actor
      );
      saveDb(db);
      return { attempted: true, delivered: false, error: ord.autoDeliveryNote };
    }
    const claimed = unused.slice(0, needed);
    for (const item of claimed) {
      item.status = "InProgress";
      item.usedByOrderId = ord.id;
    }
    ord.autoDeliveryStatus = "InProgress";
    ord.autoDeliveryNote = `Redeeming ${needed} UniPin code(s)...`;
    syncOrderFieldsToOwner(db, ord);
    saveDb(db);
    const ctrl2 = new AbortController();
    const timer2 = setTimeout(() => ctrl2.abort(), 2e4);
    let data2 = {};
    let httpOk2 = false;
    let httpStatus2 = 0;
    try {
      const resp = await fetch(`${UCBOT_API_BASE}/topup-sync`, {
        method: "POST",
        signal: ctrl2.signal,
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: creds.apiToken
        },
        body: JSON.stringify({
          orderid: ord.id,
          playerid: cleanUid,
          code: claimed.map((c) => c.code).join(",")
        })
      });
      httpOk2 = resp.ok;
      httpStatus2 = resp.status;
      data2 = await resp.json().catch(() => ({}));
    } catch (err) {
      for (const item of claimed) {
        item.status = "Unused";
        delete item.usedByOrderId;
      }
      ord.autoDeliveryStatus = "Failed";
      ord.autoDeliveryNote = err instanceof Error ? `Network Error: ${err.message}` : "Network Error";
      syncOrderFieldsToOwner(db, ord);
      logActivity(db, "Auto-Delivery Failed", `${ord.id}: ${ord.autoDeliveryNote}`, "danger", actor);
      saveDb(db);
      return { attempted: true, delivered: false, error: ord.autoDeliveryNote };
    } finally {
      clearTimeout(timer2);
    }
    const errText = String(data2.error || data2.message || "").trim();
    const batch = Array.isArray(data2.batch) ? data2.batch : [];
    if (!httpOk2 || data2.status === "error" || errText && batch.length === 0) {
      for (const item of claimed) {
        item.status = "Unused";
        delete item.usedByOrderId;
      }
      ord.autoDeliveryStatus = "Failed";
      ord.autoDeliveryNote = errText || `UcBot HTTP ${httpStatus2}`;
      syncOrderFieldsToOwner(db, ord);
      logActivity(db, "Auto-Delivery Rejected", `${ord.id}: ${ord.autoDeliveryNote}`, "warning", actor);
      saveDb(db);
      return { attempted: true, delivered: false, error: ord.autoDeliveryNote };
    }
    let okCount = 0;
    let failDetails = [];
    if (batch.length > 0) {
      claimed.forEach((item, idx) => {
        const bItem = batch[idx];
        if (bItem && bItem.ok) {
          item.status = "Used";
          item.detail = String(bItem.detail || "Success");
          okCount += 1;
        } else {
          const det = String(bItem && bItem.detail || "Failed");
          if (/invalid player|bd region/i.test(det)) {
            item.status = "Unused";
            delete item.usedByOrderId;
          } else {
            item.status = "Failed";
            item.detail = det;
          }
          failDetails.push(det);
        }
      });
    } else if (data2.status === "success") {
      claimed.forEach((item) => {
        item.status = "Used";
        item.detail = "Success";
        okCount += 1;
      });
    }
    const nick = String(data2.username || "").trim().slice(0, 48);
    if (okCount === claimed.length && failDetails.length === 0) {
      ord.status = "Completed";
      ord.autoDeliveryStatus = "Delivered";
      if (nick) ord.deliveredNickname = nick;
      ord.autoDeliveryNote = `Auto-Delivered via UniPin${nick ? ` (${nick})` : ""}`;
      syncOrderFieldsToOwner(db, ord);
      logActivity(
        db,
        "Auto-Delivered Diamonds",
        `${ord.id} \xB7 ${ord.packageLabel} \u2192 UID ${ord.playerUid}${nick ? ` (${nick})` : ""}`,
        "success",
        actor
      );
      saveDb(db);
      await sendTelegram(
        db,
        `\u{1F680} <b>Auto-Delivered Complete!</b>
\u{1F194} Order: <code>${ord.id}</code>
\u{1F3AE} Player: <b>${nick || ord.playerUid}</b> (<code>${ord.playerUid}</code>)
\u{1F4E6} Package: ${ord.packageLabel}
\u{1F4B0} Paid: <b>\u09F3${ord.finalPrice}</b> (${ord.paymentMethod})`
      );
      await sendDiscordAlert(db, {
        title: `\u{1F680} Auto-Delivered \xB7 ${ord.id}`,
        description: `**Player:** ${nick || ord.playerUid} (\`${ord.playerUid}\`)
**Package:** ${ord.packageLabel}
**Paid:** \u09F3${ord.finalPrice} (${ord.paymentMethod})`,
        color: 1096065
      });
      return { attempted: true, delivered: true };
    }
    ord.autoDeliveryStatus = "Failed";
    ord.autoDeliveryNote = `Partial/Failed (${okCount}/${claimed.length} OK): ${failDetails.join(", ") || "Check batch"}`;
    syncOrderFieldsToOwner(db, ord);
    logActivity(db, "Auto-Delivery Partial", `${ord.id}: ${ord.autoDeliveryNote}`, "danger", actor);
    saveDb(db);
    await sendDiscordAlert(db, {
      title: `\u26A0\uFE0F Auto-Delivery Paused \xB7 ${ord.id}`,
      description: `**Package:** ${ord.packageLabel}
**UID:** \`${ord.playerUid}\`
**Note:** ${ord.autoDeliveryNote}`,
      color: 16096779
    });
    return { attempted: true, delivered: false, error: ord.autoDeliveryNote };
  }
  const shellPkg = String(rule.shellPackage || "").trim();
  if (!shellPkg || !creds.shellUsername || !creds.shellPassword || !creds.shellAutocode) {
    ord.autoDeliveryStatus = "Failed";
    ord.autoDeliveryNote = "Shell credentials or shell package code missing in Admin Panel";
    syncOrderFieldsToOwner(db, ord);
    saveDb(db);
    return { attempted: true, delivered: false, error: ord.autoDeliveryNote };
  }
  ord.autoDeliveryStatus = "InProgress";
  ord.autoDeliveryNote = `Sending ${creds.shellCode === "sgshell" ? "SG" : "MY"} Shell (${shellPkg})...`;
  syncOrderFieldsToOwner(db, ord);
  saveDb(db);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 2e4);
  let data = {};
  let httpOk = false;
  let httpStatus = 0;
  try {
    const resp = await fetch(`${UCBOT_API_BASE}/topup-sync`, {
      method: "POST",
      signal: ctrl.signal,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: creds.apiToken
      },
      body: JSON.stringify({
        orderid: ord.id,
        playerid: cleanUid,
        code: creds.shellCode,
        package: shellPkg,
        username: creds.shellUsername,
        password: creds.shellPassword,
        autocode: creds.shellAutocode
      })
    });
    httpOk = resp.ok;
    httpStatus = resp.status;
    data = await resp.json().catch(() => ({}));
  } catch (err) {
    ord.autoDeliveryStatus = "Failed";
    ord.autoDeliveryNote = err instanceof Error ? `Network Error: ${err.message}` : "Network Error";
    syncOrderFieldsToOwner(db, ord);
    logActivity(db, "Shell Auto-Delivery Failed", `${ord.id}: ${ord.autoDeliveryNote}`, "danger", actor);
    saveDb(db);
    return { attempted: true, delivered: false, error: ord.autoDeliveryNote };
  } finally {
    clearTimeout(timer);
  }
  if (httpOk && data.status === "success" && !data.error) {
    const nick = String(data.username || "").trim().slice(0, 48);
    ord.status = "Completed";
    ord.autoDeliveryStatus = "Delivered";
    if (nick) ord.deliveredNickname = nick;
    ord.autoDeliveryNote = `Auto-Delivered via ${creds.shellCode === "sgshell" ? "SG" : "MY"} Shell (${shellPkg})${nick ? ` \xB7 ${nick}` : ""}`;
    syncOrderFieldsToOwner(db, ord);
    logActivity(
      db,
      "Auto-Delivered Diamonds",
      `${ord.id} \xB7 ${ord.packageLabel} (${shellPkg}) \u2192 UID ${ord.playerUid}`,
      "success",
      actor
    );
    saveDb(db);
    await sendTelegram(
      db,
      `\u{1F680} <b>Shell Auto-Delivered Complete!</b>
\u{1F194} Order: <code>${ord.id}</code>
\u{1F3AE} Player: <b>${nick || ord.playerUid}</b> (<code>${ord.playerUid}</code>)
\u{1F4E6} Package: ${ord.packageLabel} (${shellPkg})
\u{1F4B0} Paid: <b>\u09F3${ord.finalPrice}</b> (${ord.paymentMethod})`
    );
    await sendDiscordAlert(db, {
      title: `\u{1F680} Shell Auto-Delivered \xB7 ${ord.id}`,
      description: `**Player:** ${nick || ord.playerUid} (\`${ord.playerUid}\`)
**Package:** ${ord.packageLabel} (${shellPkg})
**Paid:** \u09F3${ord.finalPrice} (${ord.paymentMethod})`,
      color: 1096065
    });
    return { attempted: true, delivered: true };
  }
  ord.autoDeliveryStatus = "Failed";
  ord.autoDeliveryNote = String(data.error || data.message || `Shell HTTP ${httpStatus}`);
  syncOrderFieldsToOwner(db, ord);
  logActivity(db, "Shell Auto-Delivery Failed", `${ord.id}: ${ord.autoDeliveryNote}`, "warning", actor);
  saveDb(db);
  await sendDiscordAlert(db, {
    title: `\u26A0\uFE0F Shell Auto-Delivery Failed \xB7 ${ord.id}`,
    description: `**Package:** ${ord.packageLabel}
**UID:** \`${ord.playerUid}\`
**Error:** ${ord.autoDeliveryNote}`,
    color: 15680580
  });
  return { attempted: true, delivered: false, error: ord.autoDeliveryNote };
}
var autoOrderQueueBusy = false;
async function processAutoOrderQueue(db, includeFailed = false) {
  if (autoOrderQueueBusy) return { checked: 0, delivered: 0, failed: 0 };
  const creds = getUcbotCredentials(db);
  if (!creds.enabled || !creds.apiToken) return { checked: 0, delivered: 0, failed: 0 };
  autoOrderQueueBusy = true;
  let checked = 0;
  let delivered = 0;
  let failed = 0;
  try {
    const candidates = db.ordersLog.filter((o) => {
      if (!o || o.status !== "Processing") return false;
      if (o.autoDeliveryStatus === "Delivered" || o.autoDeliveryStatus === "InProgress") return false;
      if (!includeFailed && o.autoDeliveryStatus === "Failed") return false;
      return Boolean(resolveOrderPackageRule(db, o));
    }).slice(0, 6);
    for (const ord of candidates) {
      checked += 1;
      if (ord.autoDeliveryStatus === "Failed") ord.autoDeliveryStatus = "Pending";
      const resAuto = await tryAutoDeliverOrder(db, ord, includeFailed ? "Admin Queue Run" : "24/7 Queue Worker");
      if (resAuto.delivered) delivered += 1;
      else if (resAuto.attempted) failed += 1;
    }
  } finally {
    autoOrderQueueBusy = false;
  }
  return { checked, delivered, failed };
}
async function ingestSmsPayment(db, parsed, actor = "Android SMS Forwarder") {
  if (!Array.isArray(db.smsPayments)) db.smsPayments = [];
  const existing = db.smsPayments.find((s) => s.trxId === parsed.trxId);
  if (existing) {
    return { duplicate: true, sms: existing, matched: null };
  }
  const smsRecord = {
    id: `SMS-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
    provider: parsed.provider,
    amountBdt: parsed.amountBdt,
    trxId: parsed.trxId,
    sender: parsed.sender,
    rawText: parsed.rawText,
    status: "Unused",
    receivedAt: `${getTodayBD()} ${formatTimeBD()}`,
    createdAtMs: Date.now()
  };
  db.smsPayments.unshift(smsRecord);
  db.smsPayments = db.smsPayments.slice(0, 200);
  const matched = tryAutoMatchSmsWithPending(db, smsRecord);
  if (!matched) {
    logActivity(
      db,
      "SMS Received",
      `${smsRecord.provider} \u09F3${smsRecord.amountBdt} \xB7 TrxID ${smsRecord.trxId} stored (waiting for user checkout)`,
      "info",
      actor
    );
  }
  saveDb(db);
  if (matched) {
    if (matched.matchedType === "order" && matched.matchedOrder) {
      const autoRes = await tryAutoDeliverOrder(db, matched.matchedOrder, "SMS + Auto-Delivery");
      if (!autoRes.delivered) {
        await sendTelegram(
          db,
          `\u{1F916} <b>Order Payment Verified via SMS!</b>
\u{1F194} Order: <code>${matched.refId}</code> \u2192 ${matched.matchedOrder.status}
\u{1F464} User: ${matched.userName}
\u{1F4E6} Package: ${matched.matchedOrder.packageLabel}
\u{1F3AF} UID: <code>${matched.matchedOrder.playerUid}</code>
\u{1F4B0} Amount: <b>\u09F3${matched.amountBdt}</b> (${smsRecord.provider})
\u{1F9FE} TrxID: <code>${smsRecord.trxId}</code>${autoRes.error && matched.matchedOrder.autoDeliveryStatus === "Failed" ? `
\u26A0\uFE0F Auto-Delivery: ${autoRes.error}` : ""}`,
          orderInlineMarkup(matched.refId)
        );
      }
    } else {
      await sendTelegram(
        db,
        `\u{1F916} <b>Auto-Approved Wallet Deposit via SMS!</b>
\u{1F194} ID: <code>${matched.refId}</code>
\u{1F464} User: ${matched.userName}
\u{1F4B0} Amount: <b>\u09F3${matched.amountBdt}</b> (${smsRecord.provider})
\u{1F9FE} TrxID: <code>${smsRecord.trxId}</code>`
      );
    }
  }
  return { duplicate: false, sms: smsRecord, matched };
}
function logActivity(db, action, detail, level = "info", actor = "Admin") {
  if (!Array.isArray(db.activityLog)) db.activityLog = [];
  db.activityLog.unshift({
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    action,
    detail,
    level,
    actor,
    createdAt: `${getTodayBD()} ${formatTimeBD()}`
  });
  db.activityLog = db.activityLog.slice(0, 120);
}
function genCode(prefix) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 4; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${out}`;
}
function genReferralCode(name) {
  const clean = name.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 4) || "CRZY";
  const digits = Math.floor(1e3 + Math.random() * 9e3);
  return `${clean}${digits}`;
}
function getOrCreateUser(db, identifierRaw, nameRaw, referredByCode) {
  const key = identifierRaw.trim().toLowerCase();
  const today = getTodayBD();
  let u = db.users[key];
  if (!u) {
    const cleanName = (nameRaw || identifierRaw.split("@")[0] || "Player").trim();
    let referrerKey = null;
    if (referredByCode && referredByCode.trim()) {
      const codeUpper = referredByCode.trim().toUpperCase();
      const foundKey = Object.keys(db.users).find(
        (k) => db.users[k].referralCode?.toUpperCase() === codeUpper
      );
      if (foundKey && foundKey !== key) {
        referrerKey = foundKey;
      }
    }
    u = {
      identifier: identifierRaw.trim(),
      name: cleanName,
      spins: 1,
      goldenSpins: 0,
      scratchers: 0,
      vipMultiplier: 1,
      totalSpinsPerformed: 0,
      walletBalanceBdt: 0,
      lifetimeSpendBdt: 0,
      lastSpinDate: null,
      lastDailyResetDate: today,
      streakCount: 0,
      streakLastDate: null,
      streakUnlockedDate: null,
      referralCode: genReferralCode(cleanName),
      referredBy: referrerKey,
      referredCount: 0,
      referralBonusEarned: 0,
      firstOrderCompleted: false,
      boxes: [],
      offers: [],
      orders: [],
      walletRequests: [],
      savedProfiles: [],
      spinHistory: [],
      stockWatchlist: [],
      createdAt: Date.now()
    };
    db.users[key] = u;
  } else {
    if (nameRaw && nameRaw.trim()) {
      u.name = nameRaw.trim();
    }
    if (u.lastDailyResetDate !== today) {
      u.spins = Math.max(1, u.spins);
      u.lastDailyResetDate = today;
    }
    if (!Array.isArray(u.savedProfiles)) u.savedProfiles = [];
    if (!Array.isArray(u.walletRequests)) u.walletRequests = [];
    if (!Array.isArray(u.spinHistory)) u.spinHistory = [];
    if (!Array.isArray(u.boxes)) u.boxes = [];
    if (!Array.isArray(u.offers)) u.offers = [];
    if (!Array.isArray(u.orders)) u.orders = [];
    if (!Array.isArray(u.stockWatchlist)) u.stockWatchlist = [];
  }
  return u;
}
function buildOffer(db, opts) {
  const r = db.config.rules;
  const isBig = opts.rewardType === "percent_discount" && opts.value >= r.bigPercentThreshold || opts.rewardType === "flat_discount" && opts.value >= r.bigFlatThreshold;
  return {
    id: `offer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    code: opts.code,
    title: opts.title,
    description: opts.description,
    rewardType: opts.rewardType,
    value: opts.value,
    wonAt: formatTimeBD(),
    source: opts.source,
    used: false,
    minOrderBdt: isBig ? r.minOrderBdt : 0,
    maxDiscountBdt: isBig && opts.rewardType !== "bonus_percent" ? r.maxDiscountBdt : 0,
    expiresAt: Date.now() + r.expiryHours * 36e5
  };
}
function buildLeaderboard(db) {
  const users = Object.values(db.users);
  const nowMs = Date.now();
  const weekCutoff = nowMs - 7 * 24 * 60 * 60 * 1e3;
  const monthCutoff = nowMs - 30 * 24 * 60 * 60 * 1e3;
  const weeklyReal = [];
  const monthlyReal = [];
  const lifetimeReal = [];
  for (const u of users) {
    const cleanName = (u.name || "").trim();
    if (!cleanName) continue;
    let weekSum = 0;
    let monthSum = 0;
    let orderSum = 0;
    for (const o of u.orders || []) {
      if (!o || o.status === "Rejected") continue;
      const price = Math.max(0, Number(o.finalPrice || 0));
      orderSum += price;
      const ordTs = Date.parse(o.createdAt || "");
      if (!Number.isNaN(ordTs)) {
        if (ordTs >= weekCutoff) weekSum += price;
        if (ordTs >= monthCutoff) monthSum += price;
      } else {
        weekSum += price;
        monthSum += price;
      }
    }
    const totalLifetime = Math.max(Number(u.lifetimeSpendBdt || 0), orderSum);
    if (totalLifetime > 0) {
      lifetimeReal.push({ name: cleanName, metricValue: totalLifetime });
    }
    if (monthSum > 0) {
      monthlyReal.push({ name: cleanName, metricValue: monthSum });
    } else if (totalLifetime > 0) {
      monthlyReal.push({ name: cleanName, metricValue: totalLifetime });
    }
    if (weekSum > 0) {
      weeklyReal.push({ name: cleanName, metricValue: weekSum });
    }
  }
  const realBuyers = users.filter((u) => (u.lifetimeSpendBdt || 0) > 0).sort((a, b) => (b.lifetimeSpendBdt || 0) - (a.lifetimeSpendBdt || 0)).slice(0, 5).map((u) => ({
    name: u.name.split(" ")[0] || u.name,
    vipRank: getVipSpendStatus(u.lifetimeSpendBdt || 0).rank,
    metricValue: u.lifetimeSpendBdt || 0
  }));
  const realReferrers = users.filter((u) => (u.referredCount || 0) > 0).sort((a, b) => (b.referredCount || 0) - (a.referredCount || 0)).slice(0, 5).map((u) => ({
    name: u.name.split(" ")[0] || u.name,
    vipRank: getVipSpendStatus(u.lifetimeSpendBdt || 0).rank,
    metricValue: u.referredCount || 0
  }));
  const fallbackBuyers = [
    { name: "Sakib", vipRank: "Gold", metricValue: 6450 },
    { name: "Nabil", vipRank: "Gold", metricValue: 3820 },
    { name: "Tanvir", vipRank: "Silver", metricValue: 1940 },
    { name: "Rafi", vipRank: "Silver", metricValue: 1250 }
  ];
  const fallbackReferrers = [
    { name: "Rafi", vipRank: "Gold", metricValue: 9 },
    { name: "Arif", vipRank: "Silver", metricValue: 6 },
    { name: "Fahim", vipRank: "Silver", metricValue: 4 },
    { name: "Siam", vipRank: "Bronze", metricValue: 3 }
  ];
  return {
    topBuyers: realBuyers.length >= 3 ? realBuyers : [...realBuyers, ...fallbackBuyers].slice(0, 5),
    topReferrers: realReferrers.length >= 3 ? realReferrers : [...realReferrers, ...fallbackReferrers].slice(0, 5),
    weeklyTop100: mergeRealUsersIntoTop100(weeklyReal, "weekly"),
    monthlyTop100: mergeRealUsersIntoTop100(monthlyReal, "monthly"),
    lifetimeTop100: mergeRealUsersIntoTop100(lifetimeReal, "lifetime")
  };
}
var SEED_PUBLIC_ORDERS = [
  { id: "ro-seed-1", customerName: "Shsbj", packageLabel: "115 Diamond", finalPrice: 79, status: "Done" },
  { id: "ro-seed-2", customerName: "asadul islam", packageLabel: "Weekly", finalPrice: 158, status: "Done" },
  { id: "ro-seed-3", customerName: "MR RADUWAN FF RX", packageLabel: "25 Diamond", finalPrice: 22, status: "Done" },
  { id: "ro-seed-4", customerName: "Sp Ff", packageLabel: "505 Diamond", finalPrice: 336, status: "Done" },
  { id: "ro-seed-5", customerName: "Md Sohel Rana", packageLabel: "50 Diamond", finalPrice: 37, status: "Done" },
  { id: "ro-seed-6", customerName: "nayeem Ahmed", packageLabel: "Level Up Package - Level 6", finalPrice: 40, status: "In Progress" },
  { id: "ro-seed-7", customerName: "Shamim Khan", packageLabel: "850 Diamond", finalPrice: 558, status: "Done" },
  { id: "ro-seed-8", customerName: "Bdudu Hdudud", packageLabel: "115 Diamond", finalPrice: 79, status: "Done" },
  { id: "ro-seed-9", customerName: "Borno Hasan", packageLabel: "Level Up Package - Level 25", finalPrice: 75, status: "In Progress" },
  { id: "ro-seed-10", customerName: "Sajjad Vai", packageLabel: "240 Diamond", finalPrice: 158, status: "Done" }
];
function buildRecentPublicOrders(db) {
  const realOrders = [];
  for (const u of Object.values(db.users)) {
    for (const o of u.orders || []) {
      if (!o || o.status === "Rejected") continue;
      realOrders.push({
        id: o.id,
        customerName: u.name || "Player",
        packageLabel: o.packageLabel,
        finalPrice: o.finalPrice,
        status: o.status === "Completed" ? "Done" : "In Progress",
        createdAt: o.createdAt
      });
    }
  }
  realOrders.sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );
  return [...realOrders, ...SEED_PUBLIC_ORDERS].slice(0, 10);
}
function evaluatePromoCode(db, codeRaw, basePrice) {
  const code = codeRaw.trim().toUpperCase();
  if (!code) return { ok: false, error: "Please enter a promo code.", discount: 0 };
  const promo = db.config.promoCodes.find((p) => p.code.toUpperCase() === code);
  if (!promo || !promo.active) {
    return { ok: false, error: "Invalid or inactive promo code.", discount: 0 };
  }
  if (promo.maxUses > 0 && (promo.usedCount || 0) >= promo.maxUses) {
    return { ok: false, error: "This promo code has reached its usage limit.", discount: 0 };
  }
  if (promo.minOrderBdt > 0 && basePrice < promo.minOrderBdt) {
    return {
      ok: false,
      error: `Minimum order of \u09F3${promo.minOrderBdt} required to use ${promo.code}.`,
      discount: 0
    };
  }
  let disc = promo.discountType === "percent" ? Math.round(basePrice * promo.value / 100) : promo.value;
  if (promo.maxDiscountBdt > 0) disc = Math.min(disc, promo.maxDiscountBdt);
  disc = Math.min(disc, Math.max(0, basePrice - 10));
  return { ok: true, discount: disc, promo };
}
function sanitizeScreenshot(raw) {
  if (!raw || typeof raw !== "string") return void 0;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("data:image/")) return void 0;
  if (trimmed.length > 6e5) return void 0;
  return trimmed;
}
function serializeUser(db, u) {
  const today = getTodayBD();
  const vipStatus = getVipSpendStatus(u.lifetimeSpendBdt || 0);
  const effectiveMultiplier = getVipRankMultiplier(vipStatus.rank);
  u.vipMultiplier = effectiveMultiplier;
  return {
    todayDate: today,
    hasSpunToday: u.lastSpinDate === today,
    user: { name: u.name, identifier: u.identifier },
    state: {
      spins: u.spins,
      goldenSpins: u.goldenSpins,
      scratchers: u.scratchers,
      vipMultiplier: effectiveMultiplier,
      totalSpinsPerformed: u.totalSpinsPerformed,
      walletBalanceBdt: u.walletBalanceBdt || 0,
      lifetimeSpendBdt: u.lifetimeSpendBdt || 0,
      boxes: u.boxes,
      offers: u.offers,
      orders: u.orders,
      walletRequests: (u.walletRequests || []).slice(0, 10),
      savedProfiles: (u.savedProfiles || []).slice(0, 15),
      spinHistory: u.spinHistory,
      lastSpinDate: u.lastSpinDate,
      lastDailyResetDate: u.lastDailyResetDate,
      stockWatchlist: u.stockWatchlist || []
    },
    vipStatus,
    streak: {
      streakCount: u.streakCount,
      streakLastDate: u.streakLastDate,
      streakUnlockedToday: u.streakUnlockedDate === today
    },
    referral: {
      referralCode: u.referralCode,
      referredCount: u.referredCount,
      referralBonusEarned: u.referralBonusEarned
    },
    recentWinners: db.recentWinners.slice(0, 12),
    recentOrders: buildRecentPublicOrders(db),
    paymentNumbers: db.config.paymentNumbers,
    support: db.config.support,
    walletCashbackPercent: db.config.walletCashbackPercent,
    flashSale: db.config.flashSale,
    catalog: db.config.catalog,
    announcement: db.config.announcement,
    banners: db.config.banners,
    siteSettings: db.config.siteSettings || DEFAULT_SITE_SETTINGS,
    leaderboard: buildLeaderboard(db),
    uddoktapayEnabled: isUddoktaReady(db),
    autoOrderBot: getPublicAutoOrderBotMeta(db)
  };
}
function escapeTelegramHtml(raw) {
  return String(raw || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function orderInlineMarkup(orderId) {
  return {
    inline_keyboard: [
      [
        { text: "\u26A1 Auto-Deliver", callback_data: `ord:deliver:${orderId}` },
        { text: "\u2705 Complete", callback_data: `ord:complete:${orderId}` },
        { text: "\u274C Reject", callback_data: `ord:reject:${orderId}` }
      ]
    ]
  };
}
function depositInlineMarkup(depositId) {
  return {
    inline_keyboard: [
      [
        { text: "\u2705 Approve", callback_data: `dep:approve:${depositId}` },
        { text: "\u274C Reject", callback_data: `dep:reject:${depositId}` }
      ]
    ]
  };
}
function getTelegramCreds(db) {
  return {
    token: (db.config.telegramBotToken || process.env.TELEGRAM_BOT_TOKEN || "").trim(),
    chatId: (db.config.telegramChatId || process.env.TELEGRAM_CHAT_ID || "").trim()
  };
}
async function sendTelegram(db, text, replyMarkup) {
  const { token, chatId } = getTelegramCreds(db);
  if (!token || !chatId) {
    return { ok: false, error: "Telegram Bot Token or Chat ID is not configured." };
  }
  try {
    const bodyPayload = {
      chat_id: chatId,
      text,
      parse_mode: "HTML"
    };
    if (replyMarkup) bodyPayload.reply_markup = replyMarkup;
    const resp = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(bodyPayload)
    });
    const data = await resp.json();
    if (!resp.ok || !data.ok) {
      return { ok: false, error: data.description || `HTTP ${resp.status}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Network error" };
  }
}
function applyOrderStatusUpdate(db, orderId, status, actor = "Admin") {
  const logOrd = db.ordersLog.find((o) => o.id === orderId);
  if (!logOrd) return { ok: false, error: "ORDER_NOT_FOUND" };
  const prevStatus = logOrd.status || "Pending";
  logOrd.status = status;
  const owner = db.users[String(logOrd.userIdentifier || "").toLowerCase()];
  if (owner) {
    const uOrd = owner.orders.find((o) => o.id === orderId);
    if (uOrd) uOrd.status = status;
  }
  logActivity(
    db,
    "Order Status Updated",
    `${orderId} (${logOrd.userName}) changed from ${prevStatus} \u2192 ${status}`,
    status === "Completed" ? "success" : status === "Rejected" ? "warning" : "info",
    actor
  );
  saveDb(db);
  return { ok: true, order: logOrd };
}
function applyDepositActionUpdate(db, depositId, action, actor = "Admin") {
  const dep = db.walletDeposits.find((d) => d.id === depositId);
  if (!dep) return { ok: false, error: "DEPOSIT_NOT_FOUND" };
  if (dep.status !== "Pending") return { ok: false, error: "ALREADY_PROCESSED", deposit: dep };
  dep.status = action;
  const owner = db.users[String(dep.userIdentifier || "").toLowerCase()];
  if (owner) {
    if (action === "Approved") {
      owner.walletBalanceBdt = (owner.walletBalanceBdt || 0) + dep.amountBdt;
    }
    const rItem = (owner.walletRequests || []).find((r) => r.id === depositId);
    if (rItem) rItem.status = action;
  }
  logActivity(
    db,
    `Wallet Deposit ${action}`,
    `${depositId} \xB7 \u09F3${dep.amountBdt} (${dep.method}, TrxID: ${dep.trxId}) for ${dep.userName}`,
    action === "Approved" ? "success" : "warning",
    actor
  );
  saveDb(db);
  return { ok: true, deposit: dep };
}
function getAdminKey() {
  return (process.env.ADMIN_PASSKEY || "crazy24admin").trim();
}
function isAdmin(req) {
  return (req.header("x-admin-key") || "").trim() === getAdminKey();
}
async function startServer() {
  const app = express();
  app.use(express.json({ limit: "15mb" }));
  app.use(express.urlencoded({ extended: true, limit: "2mb" }));
  const uploadsDir = path.resolve(process.cwd(), "public", "uploads");
  if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
  app.use("/uploads", express.static(uploadsDir, { maxAge: "7d" }));
  const db = loadDb();
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, todayDate: getTodayBD() });
  });
  app.get("/api/public/feed", (_req, res) => {
    res.json({
      recentWinners: db.recentWinners.slice(0, 12),
      recentOrders: buildRecentPublicOrders(db),
      config: {
        regularWeights: db.config.regularWeights,
        goldenWeights: db.config.goldenWeights,
        rules: db.config.rules
      },
      paymentNumbers: db.config.paymentNumbers,
      support: db.config.support,
      walletCashbackPercent: db.config.walletCashbackPercent,
      flashSale: db.config.flashSale,
      catalog: db.config.catalog,
      announcement: db.config.announcement,
      banners: db.config.banners,
      siteSettings: db.config.siteSettings || DEFAULT_SITE_SETTINGS,
      leaderboard: buildLeaderboard(db),
      uddoktapayEnabled: isUddoktaReady(db),
      autoOrderBot: getPublicAutoOrderBotMeta(db)
    });
  });
  app.post("/api/promo/validate", (req, res) => {
    const { code = "", basePrice = 0 } = req.body || {};
    const result = evaluatePromoCode(db, code, Math.max(10, Number(basePrice) || 0));
    if (!result.ok || !result.promo) {
      res.status(400).json({ ok: false, error: result.error || "INVALID_PROMO" });
      return;
    }
    res.json({
      ok: true,
      code: result.promo.code,
      discountType: result.promo.discountType,
      value: result.promo.value,
      minOrderBdt: result.promo.minOrderBdt,
      maxDiscountBdt: result.promo.maxDiscountBdt,
      discountSaved: result.discount
    });
  });
  app.post("/api/auth/session", (req, res) => {
    const { identifier, name, referredBy } = req.body || {};
    if (!identifier || !identifier.trim()) {
      res.status(400).json({ error: "IDENTIFIER_REQUIRED" });
      return;
    }
    const u = getOrCreateUser(db, identifier, name, referredBy);
    saveDb(db);
    res.json(serializeUser(db, u));
  });
  app.get("/api/user/state", (req, res) => {
    const identifier = String(req.query.identifier || "").trim();
    if (!identifier) {
      res.status(400).json({ error: "IDENTIFIER_REQUIRED" });
      return;
    }
    const u = getOrCreateUser(db, identifier);
    saveDb(db);
    res.json(serializeUser(db, u));
  });
  app.post("/api/wallet/deposit", async (req, res) => {
    const { identifier, method, amountBdt, senderNumber, trxId, screenshotUrl } = req.body || {};
    if (!identifier || !senderNumber?.trim() || !trxId?.trim()) {
      res.status(400).json({ error: "Please provide Sender Number and TrxID." });
      return;
    }
    const trxClean = normalizeTrxId(trxId);
    const dup = findDuplicateTrxId(db, trxClean);
    if (dup) {
      logActivity(
        db,
        "Duplicate TrxID Blocked",
        `Wallet deposit by ${identifier} rejected \u2014 TrxID ${trxClean} already used in ${dup.type === "order" ? "Order" : "Deposit"} ${dup.refId}`,
        "danger",
        "Security Guard"
      );
      saveDb(db);
      res.status(409).json({
        error: `Duplicate TrxID! "${trxClean}" has already been used in ${dup.type === "order" ? "Order" : "Deposit"} ${dup.refId}.`
      });
      return;
    }
    const amount = Math.max(20, Math.round(Number(amountBdt || 0)));
    const u = getOrCreateUser(db, identifier);
    const cleanProof = sanitizeScreenshot(screenshotUrl);
    if (!Array.isArray(db.smsPayments)) db.smsPayments = [];
    const matchingSms = db.smsPayments.find((s) => s.status === "Unused" && s.trxId === trxClean);
    const exactSmsMatch = Boolean(matchingSms) && Math.round(Number(matchingSms.amountBdt)) === Math.round(amount);
    const dep = {
      id: `DEP-${Math.floor(1e5 + Math.random() * 9e5)}`,
      userIdentifier: u.identifier,
      userName: u.name,
      method: method || "bKash",
      amountBdt: amount,
      senderNumber: senderNumber.trim(),
      trxId: trxClean,
      screenshotUrl: cleanProof,
      status: exactSmsMatch ? "Approved" : "Pending",
      autoMatched: exactSmsMatch ? true : void 0,
      createdAt: `${getTodayBD()} ${formatTimeBD()}`
    };
    if (exactSmsMatch && matchingSms) {
      u.walletBalanceBdt = (u.walletBalanceBdt || 0) + amount;
      matchingSms.status = "Matched";
      matchingSms.matchedRefId = dep.id;
      logActivity(
        db,
        "Auto-Approved via SMS",
        `${dep.id} \xB7 \u09F3${dep.amountBdt} (${matchingSms.provider}, TrxID: ${trxClean}) instantly matched & credited to ${u.name}`,
        "success",
        "SMS Auto-Matcher"
      );
    } else if (matchingSms && !exactSmsMatch) {
      logActivity(
        db,
        "SMS Amount Mismatch",
        `${dep.id} claimed \u09F3${amount} for TrxID ${trxClean}, but SMS recorded \u09F3${matchingSms.amountBdt}. Held as Pending.`,
        "warning",
        "Security Guard"
      );
    }
    u.walletRequests = [dep, ...u.walletRequests || []].slice(0, 15);
    db.walletDeposits.unshift(dep);
    db.walletDeposits = db.walletDeposits.slice(0, 100);
    saveDb(db);
    await sendTelegram(
      db,
      exactSmsMatch ? `\u{1F916} <b>Instant Auto-Approved Wallet Deposit!</b>
\u{1F194} ID: <code>${dep.id}</code>
\u{1F464} User: ${u.name} (${u.identifier})
\u{1F4B0} Amount: <b>\u09F3${dep.amountBdt}</b> (${dep.method})
\u{1F9FE} TrxID: <code>${dep.trxId}</code>` : `\u{1F4B3} <b>New Wallet Add-Money Request!</b>
\u{1F194} ID: <code>${dep.id}</code>
\u{1F464} User: ${u.name} (${u.identifier})
\u{1F4B0} Amount: <b>\u09F3${dep.amountBdt}</b> (${dep.method})
\u{1F4F1} Sender: <code>${dep.senderNumber}</code>
\u{1F9FE} TrxID: <code>${dep.trxId}</code>${cleanProof ? "\n\u{1F4F8} Screenshot Proof Attached" : ""}`,
      exactSmsMatch ? void 0 : depositInlineMarkup(dep.id)
    );
    res.json({ autoApproved: exactSmsMatch, deposit: dep, ...serializeUser(db, u) });
  });
  app.post("/api/watchlist/toggle", (req, res) => {
    const { identifier, packageId } = req.body || {};
    if (!identifier || !packageId) {
      res.status(400).json({ error: "INVALID_REQUEST" });
      return;
    }
    const u = getOrCreateUser(db, identifier);
    const list = new Set(u.stockWatchlist || []);
    if (list.has(packageId)) list.delete(packageId);
    else list.add(packageId);
    u.stockWatchlist = Array.from(list);
    saveDb(db);
    res.json({ stockWatchlist: u.stockWatchlist, ...serializeUser(db, u) });
  });
  app.post("/api/orders/support", async (req, res) => {
    const { identifier, orderId, message } = req.body || {};
    const cleanMsg = (message || "").trim().slice(0, 600);
    if (!identifier || !orderId || !cleanMsg) {
      res.status(400).json({ error: "Please write a message." });
      return;
    }
    const u = getOrCreateUser(db, identifier);
    const uOrd = u.orders.find((o) => o.id === orderId);
    const logOrd = db.ordersLog.find((o) => o.id === orderId);
    if (!uOrd && !logOrd) {
      res.status(404).json({ error: "Order not found." });
      return;
    }
    const msgObj = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      sender: "user",
      senderName: u.name,
      text: cleanMsg,
      createdAt: formatTimeBD()
    };
    if (uOrd) {
      uOrd.supportMessages = [...uOrd.supportMessages || [], msgObj].slice(-40);
    }
    if (logOrd && logOrd !== uOrd) {
      logOrd.supportMessages = [...logOrd.supportMessages || [], msgObj].slice(-40);
    }
    saveDb(db);
    await sendTelegram(
      db,
      `\u{1F4AC} <b>Order Support Ticket!</b>
\u{1F194} Order: <code>${orderId}</code>
\u{1F464} ${u.name} (${u.identifier})
\u2709\uFE0F "${cleanMsg}"`
    );
    res.json({ ok: true, message: msgObj, ...serializeUser(db, u) });
  });
  app.post("/api/spin", (req, res) => {
    const { identifier, isGolden } = req.body || {};
    if (!identifier) {
      res.status(401).json({ error: "SIGN_IN_REQUIRED" });
      return;
    }
    const u = getOrCreateUser(db, identifier);
    const today = getTodayBD();
    const yest = getYesterdayBD();
    if (u.lastSpinDate === today) {
      res.status(403).json({ error: "DAILY_LIMIT_REACHED", ...serializeUser(db, u) });
      return;
    }
    const useGold = Boolean(isGolden);
    if (useGold ? u.goldenSpins <= 0 : u.spins <= 0) {
      res.status(400).json({ error: "NO_SPINS_AVAILABLE" });
      return;
    }
    const wedges = useGold ? GOLDEN_WHEEL_WEDGES : REGULAR_WHEEL_WEDGES;
    const wMap = useGold ? db.config.goldenWeights : db.config.regularWeights;
    const weights = wedges.map((w) => {
      const val = Number(wMap[w.id]);
      return Number.isFinite(val) && val >= 0 ? val : w.weight;
    });
    const totalW = weights.reduce((a, c) => a + c, 0);
    let winIdx = 0;
    if (totalW > 0) {
      let r = Math.random() * totalW;
      for (let i = 0; i < weights.length; i++) {
        r -= weights[i];
        if (r <= 0) {
          winIdx = i;
          break;
        }
      }
    }
    const wedge = wedges[winIdx];
    if (useGold) u.goldenSpins = Math.max(0, u.goldenSpins - 1);
    else u.spins = Math.max(0, u.spins - 1);
    u.totalSpinsPerformed += 1;
    u.lastSpinDate = today;
    u.lastDailyResetDate = today;
    if (u.streakLastDate === yest) {
      u.streakCount = u.streakCount >= 7 ? 1 : u.streakCount + 1;
    } else if (u.streakLastDate !== today) {
      u.streakCount = 1;
    }
    u.streakLastDate = today;
    let streakUnlocked = false;
    if (u.streakCount === 7 && u.streakUnlockedDate !== today) {
      u.streakUnlockedDate = today;
      u.goldenSpins += 1;
      u.boxes.unshift({
        id: `box-streak-${Date.now()}`,
        tier: "Legendary Box",
        wonAt: formatTimeBD(),
        opened: false
      });
      streakUnlocked = true;
    }
    const source = useGold ? "Golden Spin" : "Spin Wheel";
    u.spinHistory = [
      {
        id: `h-${Date.now()}`,
        timestamp: formatTimeBD(),
        rewardTitle: wedge.title,
        rewardType: wedge.rewardType,
        source
      },
      ...u.spinHistory
    ].slice(0, 5);
    let offer = null;
    let box = null;
    let scratcherGranted = false;
    if (wedge.rewardType === "scratcher") {
      u.scratchers += wedge.value;
      scratcherGranted = true;
    } else if (wedge.rewardType === "mystery_box") {
      const tier = wedge.value >= 3 ? "Legendary Box" : wedge.value === 2 ? "Epic Box" : "Rare Box";
      box = {
        id: `box-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        tier,
        wonAt: formatTimeBD(),
        opened: false
      };
      u.boxes.unshift(box);
    } else {
      const spinVip = getVipSpendStatus(u.lifetimeSpendBdt || 0);
      const vipRankCfg = VIP_RANKS.find((r) => r.rank === spinVip.rank);
      const bonusBoost = wedge.rewardType === "bonus_percent" ? vipRankCfg?.spinBonusExtra || 0 : 0;
      const finalValue = wedge.value + bonusBoost;
      const finalTitle = bonusBoost > 0 ? `${wedge.title} (+${bonusBoost}% ${spinVip.rank} VIP)` : wedge.title;
      const finalDesc = bonusBoost > 0 ? `${wedge.description} (${spinVip.rank} x${spinVip.multiplier} VIP: +${bonusBoost}% extra bonus!)` : wedge.description;
      offer = buildOffer(db, {
        code: genCode(useGold ? "GOLD" : "SPIN"),
        title: finalTitle,
        description: finalDesc,
        rewardType: wedge.rewardType,
        value: finalValue,
        source
      });
      u.offers.unshift(offer);
    }
    db.recentWinners.unshift({
      id: `win-${Date.now()}`,
      userName: u.name.split(" ")[0] || u.name,
      rewardTitle: wedge.title,
      timeLabel: "Just now"
    });
    db.recentWinners = db.recentWinners.slice(0, 14);
    db.spinsLog.unshift({
      id: `slog-${Date.now()}`,
      userName: u.name,
      userIdentifier: u.identifier,
      rewardTitle: wedge.title,
      code: offer ? offer.code : "",
      source,
      createdAt: `${today} ${formatTimeBD()}`
    });
    db.spinsLog = db.spinsLog.slice(0, 100);
    saveDb(db);
    res.json({
      winningIndex: winIdx,
      wedge,
      offer,
      box,
      scratcherGranted,
      streakUnlocked,
      ...serializeUser(db, u)
    });
  });
  app.post("/api/scratch", (req, res) => {
    const { identifier, reward } = req.body || {};
    if (!identifier || !reward) {
      res.status(400).json({ error: "INVALID_REQUEST" });
      return;
    }
    const u = getOrCreateUser(db, identifier);
    if (u.scratchers <= 0) {
      res.status(400).json({ error: "NO_SCRATCHERS" });
      return;
    }
    u.scratchers -= 1;
    const offer = buildOffer(db, {
      code: genCode("SCRATCH"),
      title: reward.title,
      description: reward.description,
      rewardType: reward.rewardType,
      value: reward.value,
      source: "Scratch Card"
    });
    u.offers.unshift(offer);
    db.recentWinners.unshift({
      id: `win-${Date.now()}`,
      userName: u.name.split(" ")[0] || u.name,
      rewardTitle: offer.title,
      timeLabel: "Just now"
    });
    db.recentWinners = db.recentWinners.slice(0, 14);
    db.spinsLog.unshift({
      id: `slog-${Date.now()}`,
      userName: u.name,
      userIdentifier: u.identifier,
      rewardTitle: offer.title,
      code: offer.code,
      source: "Scratch Card",
      createdAt: `${getTodayBD()} ${formatTimeBD()}`
    });
    saveDb(db);
    res.json({ offer, ...serializeUser(db, u) });
  });
  app.post("/api/box/open", (req, res) => {
    const { identifier, boxId } = req.body || {};
    if (!identifier || !boxId) {
      res.status(400).json({ error: "INVALID_REQUEST" });
      return;
    }
    const u = getOrCreateUser(db, identifier);
    const box = u.boxes.find((x) => x.id === boxId && !x.opened);
    if (!box) {
      res.status(404).json({ error: "BOX_NOT_FOUND" });
      return;
    }
    const pool = box.tier === "Legendary Box" ? [
      {
        title: "75% Legendary Box Discount",
        description: "Unlocked from Legendary Mystery Box!",
        rewardType: "percent_discount",
        value: 75
      },
      {
        title: "\u09F3400 Mega Cash Voucher",
        description: "Flat \u09F3400 off any Top-Up package!",
        rewardType: "flat_discount",
        value: 400
      }
    ] : box.tier === "Epic Box" ? [
      {
        title: "45% Epic Box Discount",
        description: "Unlocked from Epic Mystery Box!",
        rewardType: "percent_discount",
        value: 45
      },
      {
        title: "\u09F3250 Epic Cash Voucher",
        description: "Flat \u09F3250 off your next Top-Up!",
        rewardType: "flat_discount",
        value: 250
      }
    ] : [
      {
        title: "25% Rare Box Discount",
        description: "Unlocked from Rare Mystery Box!",
        rewardType: "percent_discount",
        value: 25
      },
      {
        title: "+30% Bonus Top-Up",
        description: "30% extra currency unlocked from Rare Box!",
        rewardType: "bonus_percent",
        value: 30
      }
    ];
    const picked = pool[Math.floor(Math.random() * pool.length)];
    const offer = buildOffer(db, {
      code: genCode("BOX"),
      title: picked.title,
      description: picked.description,
      rewardType: picked.rewardType,
      value: picked.value,
      source: "Mystery Box"
    });
    box.opened = true;
    box.rewardTitle = offer.title;
    u.offers.unshift(offer);
    db.recentWinners.unshift({
      id: `win-${Date.now()}`,
      userName: u.name.split(" ")[0] || u.name,
      rewardTitle: offer.title,
      timeLabel: "Just now"
    });
    db.recentWinners = db.recentWinners.slice(0, 14);
    db.spinsLog.unshift({
      id: `slog-${Date.now()}`,
      userName: u.name,
      userIdentifier: u.identifier,
      rewardTitle: offer.title,
      code: offer.code,
      source: box.tier,
      createdAt: `${getTodayBD()} ${formatTimeBD()}`
    });
    saveDb(db);
    res.json({ offer, ...serializeUser(db, u) });
  });
  app.post("/api/user/profiles", (req, res) => {
    const { identifier, gameId, playerUid, nickname } = req.body || {};
    if (!identifier || !gameId || !playerUid) {
      res.status(400).json({ error: "Incomplete profile information." });
      return;
    }
    const game = db.config.catalog.games.find((g) => g.id === gameId) ?? {
      id: gameId,
      name: gameId,
      publisher: "Official",
      currencyName: "Credits",
      uidLabel: "Player UID",
      uidPlaceholder: "UID"
    };
    const chk = validatePlayerUid(game, playerUid);
    if (!chk.valid) {
      res.status(400).json({ error: chk.error });
      return;
    }
    const u = getOrCreateUser(db, identifier);
    const cleanNick = (nickname || "").trim().slice(0, 28) || "Main ID";
    const existingIdx = u.savedProfiles.findIndex(
      (p) => p.gameId === gameId && p.playerUid === chk.cleaned
    );
    const prof = {
      id: existingIdx >= 0 ? u.savedProfiles[existingIdx].id : `uid-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      gameId,
      playerUid: chk.cleaned,
      nickname: cleanNick,
      savedAt: formatTimeBD()
    };
    if (existingIdx >= 0) u.savedProfiles.splice(existingIdx, 1);
    u.savedProfiles.unshift(prof);
    u.savedProfiles = u.savedProfiles.slice(0, 15);
    saveDb(db);
    res.json({ profile: prof, ...serializeUser(db, u) });
  });
  app.post("/api/user/profiles/delete", (req, res) => {
    const { identifier, profileId } = req.body || {};
    if (!identifier || !profileId) {
      res.status(400).json({ error: "INVALID_REQUEST" });
      return;
    }
    const u = getOrCreateUser(db, identifier);
    u.savedProfiles = (u.savedProfiles || []).filter((p) => p.id !== profileId);
    saveDb(db);
    res.json(serializeUser(db, u));
  });
  app.post("/api/orders", async (req, res) => {
    const b = req.body || {};
    if (!b.identifier || !b.playerUid || !b.originalPrice) {
      res.status(400).json({ error: "INVALID_ORDER" });
      return;
    }
    const method = b.paymentMethod || "bKash";
    const isWallet = method === "Wallet Pay";
    if (!isWallet && (!b.senderNumber?.trim() || !b.trxId?.trim())) {
      res.status(400).json({ error: "Please enter Sender Number and TrxID." });
      return;
    }
    const trxClean = isWallet ? "" : normalizeTrxId(b.trxId);
    if (!isWallet && trxClean) {
      const dup = findDuplicateTrxId(db, trxClean);
      if (dup) {
        logActivity(
          db,
          "Duplicate TrxID Blocked",
          `Order checkout by ${b.identifier} blocked \u2014 TrxID ${trxClean} already used in ${dup.type === "order" ? "Order" : "Deposit"} ${dup.refId}`,
          "danger",
          "Security Guard"
        );
        saveDb(db);
        res.status(409).json({
          error: `Duplicate TrxID! "${trxClean}" has already been used in ${dup.type === "order" ? "Order" : "Deposit"} ${dup.refId}.`
        });
        return;
      }
    }
    const cat = db.config.catalog;
    const matchedPkg = b.packageId ? cat.packages.find((p) => p.id === b.packageId) : void 0;
    const matchedGame = matchedPkg ? cat.games.find((g) => g.id === matchedPkg.gameId) : cat.games.find((g) => g.name === b.gameName);
    if (matchedGame && matchedGame.active === false) {
      res.status(400).json({ error: `${matchedGame.name} is currently under maintenance.` });
      return;
    }
    if (matchedPkg && matchedPkg.inStock === false) {
      res.status(400).json({ error: `${matchedPkg.amountLabel} package is currently Out of Stock!` });
      return;
    }
    if (matchedGame) {
      const uidCheck = validatePlayerUid(matchedGame, b.playerUid);
      if (!uidCheck.valid) {
        res.status(400).json({ error: uidCheck.error });
        return;
      }
    }
    const u = getOrCreateUser(db, b.identifier);
    const basePrice = matchedPkg ? Math.max(10, Number(matchedPkg.priceBdt)) : Math.max(10, Number(b.originalPrice));
    let offerSaved = 0;
    let codeUsed = "";
    let bonusExtra = "";
    if (b.appliedOfferId) {
      const offer = u.offers.find((o) => o.id === b.appliedOfferId && !o.used);
      if (offer && (!offer.expiresAt || Date.now() < offer.expiresAt) && (!offer.minOrderBdt || basePrice >= offer.minOrderBdt)) {
        if (offer.rewardType === "percent_discount") {
          offerSaved = Math.round(basePrice * offer.value / 100);
          if ((offer.maxDiscountBdt ?? 0) > 0) {
            offerSaved = Math.min(offerSaved, offer.maxDiscountBdt);
          }
        } else if (offer.rewardType === "flat_discount") {
          offerSaved = offer.value;
          if ((offer.maxDiscountBdt ?? 0) > 0) {
            offerSaved = Math.min(offerSaved, offer.maxDiscountBdt);
          }
        } else {
          bonusExtra = ` (+${offer.value}% Spin Bonus)`;
        }
        offer.used = true;
        codeUsed = offer.code;
      }
    }
    let flashSaved = 0;
    const fsCfg = db.config.flashSale;
    if (fsCfg && fsCfg.active && fsCfg.extraPercent > 0 && (!fsCfg.endsAt || Date.now() < fsCfg.endsAt)) {
      flashSaved = Math.round(basePrice * fsCfg.extraPercent / 100);
    }
    const vipStatus = getVipSpendStatus(u.lifetimeSpendBdt || 0);
    const vipSaved = vipStatus.discountPercent > 0 ? Math.round(basePrice * vipStatus.discountPercent / 100) : 0;
    let promoSaved = 0;
    let promoCodeUsed = "";
    if (b.promoCode && b.promoCode.trim()) {
      const pEval = evaluatePromoCode(db, b.promoCode, basePrice);
      if (pEval.ok && pEval.promo) {
        promoSaved = pEval.discount;
        promoCodeUsed = pEval.promo.code;
        pEval.promo.usedCount = (pEval.promo.usedCount || 0) + 1;
      }
    }
    const totalDiscount = Math.min(
      Math.max(0, basePrice - 10),
      offerSaved + flashSaved + vipSaved + promoSaved
    );
    const finalPrice = Math.max(10, basePrice - totalDiscount);
    if (isWallet && (u.walletBalanceBdt || 0) < finalPrice) {
      res.status(400).json({
        error: `Insufficient wallet balance (Available: \u09F3${u.walletBalanceBdt || 0}, Required: \u09F3${finalPrice}).`
      });
      return;
    }
    let cashbackEarned = 0;
    if (isWallet) {
      u.walletBalanceBdt = Math.max(0, (u.walletBalanceBdt || 0) - finalPrice);
      if (db.config.walletCashbackPercent > 0) {
        cashbackEarned = Math.round(finalPrice * db.config.walletCashbackPercent / 100);
        u.walletBalanceBdt += cashbackEarned;
      }
    }
    const prevVipRank = getVipSpendStatus(u.lifetimeSpendBdt || 0).rank;
    const prevMultiplier = getVipRankMultiplier(prevVipRank);
    u.lifetimeSpendBdt = (u.lifetimeSpendBdt || 0) + finalPrice;
    const nextVip = getVipSpendStatus(u.lifetimeSpendBdt);
    const nextMultiplier = nextVip.multiplier;
    u.vipMultiplier = nextMultiplier;
    const vipUpgradedTo = nextMultiplier > prevMultiplier ? nextVip.rank : null;
    if (vipUpgradedTo) {
      u.goldenSpins += 1;
    }
    u.spins += 1;
    u.goldenSpins += 1;
    const cleanOrderProof = sanitizeScreenshot(b.screenshotUrl);
    if (!Array.isArray(db.smsPayments)) db.smsPayments = [];
    const matchingOrderSms = !isWallet && trxClean ? db.smsPayments.find((s) => s.status === "Unused" && s.trxId === trxClean) : void 0;
    const exactOrderSmsMatch = Boolean(matchingOrderSms) && Math.round(Number(matchingOrderSms.amountBdt)) === Math.round(finalPrice);
    const ord = {
      id: `ORD-${Math.floor(1e5 + Math.random() * 9e5)}`,
      packageId: matchedPkg?.id || b.packageId || void 0,
      userIdentifier: u.identifier,
      userName: u.name,
      gameName: (matchedGame?.name || b.gameName || "Game Top-Up").trim(),
      packageLabel: `${matchedPkg?.amountLabel || b.packageLabel || "Package"}${bonusExtra}`,
      playerUid: b.playerUid.trim(),
      originalPrice: basePrice,
      discountSaved: totalDiscount,
      finalPrice,
      appliedOfferCode: codeUsed || void 0,
      promoCodeUsed: promoCodeUsed || void 0,
      paymentMethod: method,
      senderNumber: isWallet ? void 0 : b.senderNumber?.trim(),
      trxId: isWallet ? void 0 : trxClean,
      screenshotUrl: cleanOrderProof,
      supportMessages: [],
      status: isWallet || exactOrderSmsMatch ? "Processing" : "Pending",
      autoMatched: exactOrderSmsMatch ? true : void 0,
      cashbackEarned: cashbackEarned > 0 ? cashbackEarned : void 0,
      createdAt: `${getTodayBD()} ${formatTimeBD()}`
    };
    if (exactOrderSmsMatch && matchingOrderSms) {
      matchingOrderSms.status = "Matched";
      matchingOrderSms.matchedRefId = ord.id;
      logActivity(
        db,
        "Order Verified via SMS",
        `${ord.id} \xB7 \u09F3${ord.finalPrice} (${matchingOrderSms.provider}, TrxID: ${trxClean}) verified automatically via SMS`,
        "success",
        "SMS Auto-Matcher"
      );
    }
    if (b.saveProfile && matchedGame) {
      const nick = (b.saveProfile.nickname || "").trim().slice(0, 28) || "Main ID";
      const profObj = {
        id: `uid-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        gameId: matchedGame.id,
        playerUid: ord.playerUid,
        nickname: nick,
        savedAt: formatTimeBD()
      };
      const existingIdx = u.savedProfiles.findIndex(
        (p) => p.gameId === profObj.gameId && p.playerUid === profObj.playerUid
      );
      if (existingIdx >= 0) u.savedProfiles.splice(existingIdx, 1);
      u.savedProfiles.unshift(profObj);
      u.savedProfiles = u.savedProfiles.slice(0, 15);
    }
    u.orders.unshift(ord);
    u.orders = u.orders.slice(0, 20);
    let refRewarded = false;
    if (!u.firstOrderCompleted) {
      u.firstOrderCompleted = true;
      if (u.referredBy && db.users[u.referredBy]) {
        const ref = db.users[u.referredBy];
        ref.scratchers += 1;
        ref.goldenSpins += 1;
        ref.referredCount += 1;
        ref.referralBonusEarned += 1;
        u.scratchers += 1;
        u.goldenSpins += 1;
        u.referralBonusEarned += 1;
        refRewarded = true;
      }
    }
    db.ordersLog.unshift(ord);
    db.ordersLog = db.ordersLog.slice(0, 100);
    saveDb(db);
    let autoDelivered = false;
    let autoErr;
    if (ord.status === "Processing") {
      const autoRes = await tryAutoDeliverOrder(db, ord, "Order Auto-Delivery");
      autoDelivered = autoRes.delivered;
      autoErr = autoRes.error;
    }
    let tgOk = true;
    if (!autoDelivered) {
      const tg = await sendTelegram(
        db,
        `\u{1F48E} <b>New Crazy_top_up (24) Order!</b>${exactOrderSmsMatch ? " \u{1F916} <b>[SMS Verified]</b>" : ""}
\u{1F194} Order: <code>${ord.id}</code> (${ord.status})
\u{1F464} User: ${u.name} (${u.identifier})
\u{1F3AE} Game: ${ord.gameName}
\u{1F4E6} Package: ${ord.packageLabel}
\u{1F3AF} UID: <code>${ord.playerUid}</code>
\u{1F4B0} Base: \u09F3${ord.originalPrice}
\u{1F4C9} Saved: -\u09F3${ord.discountSaved}
\u2705 <b>Payable: \u09F3${ord.finalPrice}</b>
\u{1F4B3} Payment: ${ord.paymentMethod}${ord.trxId ? `
\u{1F4F1} Sender: <code>${ord.senderNumber}</code> | TrxID: <code>${ord.trxId}</code>` : ""}${cleanOrderProof ? "\n\u{1F4F8} Payment Screenshot Attached" : ""}${autoErr && ord.autoDeliveryStatus === "Failed" ? `
\u26A0\uFE0F Auto-Delivery: ${autoErr}` : ""}`,
        orderInlineMarkup(ord.id)
      );
      tgOk = tg.ok;
    }
    res.json({
      order: ord,
      referralRewarded: refRewarded,
      vipUpgradedTo,
      telegramSent: tgOk,
      ...serializeUser(db, u)
    });
  });
  app.post("/api/sms-webhook", async (req, res) => {
    if (!verifySmsWebhookSecret(req, db)) {
      logActivity(
        db,
        "Unauthorized SMS Webhook",
        "Rejected /api/sms-webhook call due to missing or invalid webhook secret.",
        "warning",
        "Security Guard"
      );
      saveDb(db);
      res.status(401).json({ ok: false, error: "INVALID_WEBHOOK_SECRET" });
      return;
    }
    const parsed = parseMobileBankingSms(req.body || {});
    if (!parsed.ok) {
      res.status(400).json({ ok: false, error: parsed.error });
      return;
    }
    const result = await ingestSmsPayment(db, parsed, "Android SMS Forwarder");
    res.json({
      ok: true,
      duplicate: result.duplicate,
      matched: Boolean(result.matched),
      matchedRefId: result.matched?.refId || null,
      sms: result.sms
    });
  });
  async function verifyAndFulfillUddoktaIntent(txRef, invoiceId, actor) {
    if (!Array.isArray(db.uddoktaPayments)) db.uddoktaPayments = [];
    const intent = db.uddoktaPayments.find((p) => p.txRef === txRef);
    if (!intent) return { ok: false, error: "PAYMENT_SESSION_NOT_FOUND" };
    if (intent.status === "Completed") {
      const owner = db.users[intent.userIdentifier.toLowerCase()];
      const existingOrd = intent.kind === "order" && intent.fulfilledRefId ? owner?.orders.find((o) => o.id === intent.fulfilledRefId) || db.ordersLog.find((o) => o.id === intent.fulfilledRefId) : void 0;
      const existingDep = intent.kind === "wallet" && intent.fulfilledRefId ? db.walletDeposits.find((d) => d.id === intent.fulfilledRefId) : void 0;
      return {
        ok: true,
        alreadyCompleted: true,
        intent,
        order: existingOrd,
        deposit: existingDep
      };
    }
    if (intent.status !== "Pending") {
      return { ok: false, error: `PAYMENT_${intent.status.toUpperCase()}` };
    }
    const creds = getUddoktaCredentials(db);
    if (!creds.enabled || !creds.baseUrl || !creds.apiKey) {
      return { ok: false, error: "UDDOKTAPAY_NOT_CONFIGURED" };
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15e3);
    let verifyData = {};
    try {
      const resp = await fetch(`${creds.baseUrl}/api/verify-payment`, {
        method: "POST",
        signal: ctrl.signal,
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "RT-UDDOKTAPAY-API-KEY": creds.apiKey
        },
        body: JSON.stringify({ invoice_id: invoiceId })
      });
      verifyData = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        return {
          ok: false,
          error: String(verifyData.message || `VERIFY_HTTP_${resp.status}`)
        };
      }
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "UDDOKTAPAY_VERIFY_FAILED"
      };
    } finally {
      clearTimeout(timer);
    }
    const remoteStatus = String(verifyData.status || "").toUpperCase();
    if (remoteStatus === "PENDING") {
      return { ok: false, pending: true, error: "PAYMENT_STILL_PENDING", intent };
    }
    if (remoteStatus !== "COMPLETED") {
      intent.status = "Failed";
      saveDb(db);
      return { ok: false, error: `GATEWAY_STATUS_${remoteStatus || "ERROR"}`, intent };
    }
    const meta = verifyData.metadata && typeof verifyData.metadata === "object" ? verifyData.metadata : {};
    if (meta.tx_ref && String(meta.tx_ref) !== intent.txRef) {
      logActivity(
        db,
        "UddoktaPay Metadata Mismatch",
        `Rejected txRef ${intent.txRef} \u2014 gateway returned metadata tx_ref ${String(meta.tx_ref)}`,
        "danger",
        "Security Guard"
      );
      saveDb(db);
      return { ok: false, error: "METADATA_MISMATCH" };
    }
    const paidAmt = Math.round(Number(verifyData.amount || 0));
    if (!Number.isFinite(paidAmt) || paidAmt < Math.round(intent.amountBdt)) {
      logActivity(
        db,
        "UddoktaPay Amount Mismatch",
        `Rejected ${intent.txRef} \u2014 expected \u09F3${intent.amountBdt}, verified \u09F3${paidAmt}`,
        "danger",
        "Security Guard"
      );
      saveDb(db);
      return { ok: false, error: "AMOUNT_MISMATCH" };
    }
    const gatewayMethod = String(verifyData.payment_method || "MFS").trim().slice(0, 40);
    const senderNum = String(verifyData.sender_number || "").trim().slice(0, 40);
    const trxClean = normalizeTrxId(
      String(verifyData.transaction_id || invoiceId || intent.txRef)
    );
    if (trxClean) {
      const dup = findDuplicateTrxId(db, trxClean);
      if (dup) {
        logActivity(
          db,
          "Duplicate TrxID Blocked",
          `UddoktaPay ${intent.txRef} blocked \u2014 TrxID ${trxClean} already used in ${dup.refId}`,
          "danger",
          "Security Guard"
        );
        saveDb(db);
        return { ok: false, error: `DUPLICATE_TRXID_${dup.refId}` };
      }
    }
    intent.status = "Completed";
    intent.invoiceId = invoiceId;
    intent.paymentMethod = gatewayMethod;
    intent.senderNumber = senderNum;
    intent.transactionId = trxClean;
    intent.completedAt = `${getTodayBD()} ${formatTimeBD()}`;
    const u = getOrCreateUser(db, intent.userIdentifier, intent.userName);
    if (intent.kind === "wallet") {
      u.walletBalanceBdt = (u.walletBalanceBdt || 0) + intent.amountBdt;
      const dep = {
        id: `DEP-${Math.floor(1e5 + Math.random() * 9e5)}`,
        userIdentifier: u.identifier,
        userName: u.name,
        method: `UddoktaPay (${gatewayMethod})`,
        amountBdt: intent.amountBdt,
        senderNumber: senderNum || gatewayMethod,
        trxId: trxClean,
        status: "Approved",
        autoMatched: true,
        createdAt: `${getTodayBD()} ${formatTimeBD()}`
      };
      intent.fulfilledRefId = dep.id;
      u.walletRequests = [dep, ...u.walletRequests || []].slice(0, 15);
      db.walletDeposits.unshift(dep);
      db.walletDeposits = db.walletDeposits.slice(0, 100);
      logActivity(
        db,
        "UddoktaPay Auto-Verified",
        `Wallet ${dep.id} \xB7 \u09F3${dep.amountBdt} (${gatewayMethod}, TrxID: ${trxClean}) credited automatically to ${u.name}`,
        "success",
        actor
      );
      saveDb(db);
      await sendTelegram(
        db,
        `\u26A1 <b>UddoktaPay Instant Wallet Deposit!</b>
\u{1F194} ID: <code>${dep.id}</code>
\u{1F464} User: ${u.name} (${u.identifier})
\u{1F4B0} Amount: <b>\u09F3${dep.amountBdt}</b> (${gatewayMethod})
\u{1F4F1} Sender: <code>${dep.senderNumber}</code>
\u{1F9FE} TrxID: <code>${dep.trxId}</code>`
      );
      return { ok: true, intent, deposit: dep };
    }
    const draft = intent.orderDraft;
    if (!draft) {
      saveDb(db);
      return { ok: false, error: "ORDER_DRAFT_MISSING" };
    }
    if (draft.appliedOfferId) {
      const offer = u.offers.find((o) => o.id === draft.appliedOfferId && !o.used);
      if (offer) offer.used = true;
    }
    if (draft.promoCodeUsed) {
      const promo = db.config.promoCodes.find(
        (p) => p.code.toUpperCase() === draft.promoCodeUsed.toUpperCase()
      );
      if (promo) promo.usedCount = (promo.usedCount || 0) + 1;
    }
    const prevVipRank = getVipSpendStatus(u.lifetimeSpendBdt || 0).rank;
    const prevMultiplier = getVipRankMultiplier(prevVipRank);
    u.lifetimeSpendBdt = (u.lifetimeSpendBdt || 0) + draft.finalPrice;
    const nextVip = getVipSpendStatus(u.lifetimeSpendBdt);
    u.vipMultiplier = nextVip.multiplier;
    if (nextVip.multiplier > prevMultiplier) {
      u.goldenSpins += 1;
    }
    u.spins += 1;
    u.goldenSpins += 1;
    const ord = {
      id: `ORD-${Math.floor(1e5 + Math.random() * 9e5)}`,
      packageId: draft.packageId,
      userIdentifier: u.identifier,
      userName: u.name,
      gameName: draft.gameName,
      packageLabel: `${draft.packageLabel}${draft.bonusExtra || ""}`,
      playerUid: draft.playerUid,
      originalPrice: draft.originalPrice,
      discountSaved: draft.discountSaved,
      finalPrice: draft.finalPrice,
      appliedOfferCode: draft.appliedOfferCode,
      promoCodeUsed: draft.promoCodeUsed,
      paymentMethod: `UddoktaPay (${gatewayMethod})`,
      senderNumber: senderNum || gatewayMethod,
      trxId: trxClean,
      supportMessages: [],
      status: "Processing",
      autoMatched: true,
      createdAt: `${getTodayBD()} ${formatTimeBD()}`
    };
    intent.fulfilledRefId = ord.id;
    if (draft.saveProfile && draft.gameId) {
      const nick = (draft.saveProfile.nickname || "").trim().slice(0, 28) || "Main ID";
      const profObj = {
        id: `uid-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        gameId: draft.gameId,
        playerUid: ord.playerUid,
        nickname: nick,
        savedAt: formatTimeBD()
      };
      const existingIdx = u.savedProfiles.findIndex(
        (p) => p.gameId === profObj.gameId && p.playerUid === profObj.playerUid
      );
      if (existingIdx >= 0) u.savedProfiles.splice(existingIdx, 1);
      u.savedProfiles.unshift(profObj);
      u.savedProfiles = u.savedProfiles.slice(0, 15);
    }
    u.orders.unshift(ord);
    u.orders = u.orders.slice(0, 20);
    if (!u.firstOrderCompleted) {
      u.firstOrderCompleted = true;
      if (u.referredBy && db.users[u.referredBy]) {
        const ref = db.users[u.referredBy];
        ref.scratchers += 1;
        ref.goldenSpins += 1;
        ref.referredCount += 1;
        ref.referralBonusEarned += 1;
        u.scratchers += 1;
        u.goldenSpins += 1;
        u.referralBonusEarned += 1;
      }
    }
    db.ordersLog.unshift(ord);
    db.ordersLog = db.ordersLog.slice(0, 100);
    logActivity(
      db,
      "UddoktaPay Auto-Verified",
      `Order ${ord.id} \xB7 \u09F3${ord.finalPrice} (${gatewayMethod}, TrxID: ${trxClean}) verified automatically for ${u.name}`,
      "success",
      actor
    );
    saveDb(db);
    const autoRes = await tryAutoDeliverOrder(db, ord, "UddoktaPay + Auto-Delivery");
    if (!autoRes.delivered) {
      await sendTelegram(
        db,
        `\u26A1 <b>UddoktaPay Instant Verified Order!</b>
\u{1F194} Order: <code>${ord.id}</code> (${ord.status})
\u{1F464} User: ${u.name} (${u.identifier})
\u{1F3AE} Game: ${ord.gameName}
\u{1F4E6} Package: ${ord.packageLabel}
\u{1F3AF} UID: <code>${ord.playerUid}</code>
\u2705 <b>Paid: \u09F3${ord.finalPrice}</b> (${gatewayMethod})
\u{1F4F1} Sender: <code>${ord.senderNumber}</code> | TrxID: <code>${ord.trxId}</code>${autoRes.error && ord.autoDeliveryStatus === "Failed" ? `
\u26A0\uFE0F Auto-Delivery: ${autoRes.error}` : ""}`,
        orderInlineMarkup(ord.id)
      );
    }
    return { ok: true, intent, order: ord };
  }
  app.post("/api/uddoktapay/create-charge", async (req, res) => {
    const creds = getUddoktaCredentials(db);
    if (!creds.enabled || !creds.baseUrl || !creds.apiKey) {
      res.status(400).json({
        error: "UddoktaPay \u0997\u09C7\u099F\u0993\u09DF\u09C7 \u098F\u0996\u09A8\u0993 \u09B8\u09C7\u099F\u0986\u09AA \u0995\u09B0\u09BE \u09B9\u09DF\u09A8\u09BF\u0964 Admin Panel \u2192 UddoktaPay Auto Gateway \u09A5\u09C7\u0995\u09C7 Base URL \u0993 API Key \u09B8\u09C7\u099F \u0995\u09B0\u09C1\u09A8\u0964"
      });
      return;
    }
    const b = req.body || {};
    if (!b.identifier || !b.identifier.trim()) {
      res.status(401).json({ error: "\u0985\u09A8\u09C1\u0997\u09CD\u09B0\u09B9 \u0995\u09B0\u09C7 \u0986\u0997\u09C7 Sign In \u0995\u09B0\u09C1\u09A8\u0964" });
      return;
    }
    const kind = b.kind === "wallet" ? "wallet" : "order";
    const u = getOrCreateUser(db, b.identifier);
    const returnHash = sanitizeReturnHash(b.returnHash);
    let chargeAmount = 0;
    let orderDraft;
    if (kind === "wallet") {
      const amt = Math.round(Number(b.amountBdt || 0));
      if (!Number.isFinite(amt) || amt < 20 || amt > 1e5) {
        res.status(400).json({ error: "\u09B8\u09B0\u09CD\u09AC\u09A8\u09BF\u09AE\u09CD\u09A8 \u09F3\u09E8\u09E6 \u09A5\u09C7\u0995\u09C7 \u09B8\u09B0\u09CD\u09AC\u09CB\u099A\u09CD\u099A \u09F3\u09E7,\u09E6\u09E6,\u09E6\u09E6\u09E6 \u099F\u09BE\u0995\u09BE Add Money \u0995\u09B0\u09BE \u09AF\u09BE\u09AC\u09C7\u0964" });
        return;
      }
      chargeAmount = amt;
    } else {
      if (!b.playerUid || !b.originalPrice) {
        res.status(400).json({ error: "\u0985\u09B0\u09CD\u09A1\u09BE\u09B0\u09C7\u09B0 \u09A4\u09A5\u09CD\u09AF \u09B8\u09AE\u09CD\u09AA\u09C2\u09B0\u09CD\u09A3 \u09A8\u09DF\u0964" });
        return;
      }
      const cat = db.config.catalog;
      const matchedPkg = b.packageId ? cat.packages.find((p) => p.id === b.packageId) : void 0;
      const matchedGame = matchedPkg ? cat.games.find((g) => g.id === matchedPkg.gameId) : b.gameId ? cat.games.find((g) => g.id === b.gameId) : cat.games.find((g) => g.name === b.gameName);
      if (matchedGame && matchedGame.active === false) {
        res.status(400).json({ error: `${matchedGame.name} \u09AC\u09B0\u09CD\u09A4\u09AE\u09BE\u09A8\u09C7 \u09AE\u09C7\u0987\u09A8\u099F\u09C7\u09A8\u09CD\u09AF\u09BE\u09A8\u09CD\u09B8\u09C7 \u0986\u099B\u09C7\u0964` });
        return;
      }
      if (matchedPkg && matchedPkg.inStock === false) {
        res.status(400).json({ error: `${matchedPkg.amountLabel} \u09AA\u09CD\u09AF\u09BE\u0995\u09C7\u099C\u099F\u09BF \u09AC\u09B0\u09CD\u09A4\u09AE\u09BE\u09A8\u09C7 Out of Stock!` });
        return;
      }
      if (matchedGame) {
        const uidCheck = validatePlayerUid(matchedGame, b.playerUid);
        if (!uidCheck.valid) {
          res.status(400).json({ error: uidCheck.error });
          return;
        }
      }
      const basePrice = matchedPkg ? Math.max(10, Number(matchedPkg.priceBdt)) : Math.max(10, Number(b.originalPrice));
      let offerSaved = 0;
      let codeUsed = "";
      let appliedOfferId = "";
      let bonusExtra = "";
      if (b.appliedOfferId) {
        const offer = u.offers.find((o) => o.id === b.appliedOfferId && !o.used);
        if (offer && (!offer.expiresAt || Date.now() < offer.expiresAt) && (!offer.minOrderBdt || basePrice >= offer.minOrderBdt)) {
          if (offer.rewardType === "percent_discount") {
            offerSaved = Math.round(basePrice * offer.value / 100);
            if ((offer.maxDiscountBdt ?? 0) > 0) {
              offerSaved = Math.min(offerSaved, offer.maxDiscountBdt);
            }
          } else if (offer.rewardType === "flat_discount") {
            offerSaved = offer.value;
            if ((offer.maxDiscountBdt ?? 0) > 0) {
              offerSaved = Math.min(offerSaved, offer.maxDiscountBdt);
            }
          } else {
            bonusExtra = ` (+${offer.value}% Spin Bonus)`;
          }
          appliedOfferId = offer.id;
          codeUsed = offer.code;
        }
      }
      let flashSaved = 0;
      const fsCfg = db.config.flashSale;
      if (fsCfg && fsCfg.active && fsCfg.extraPercent > 0 && (!fsCfg.endsAt || Date.now() < fsCfg.endsAt)) {
        flashSaved = Math.round(basePrice * fsCfg.extraPercent / 100);
      }
      const vipStatus = getVipSpendStatus(u.lifetimeSpendBdt || 0);
      const vipSaved = vipStatus.discountPercent > 0 ? Math.round(basePrice * vipStatus.discountPercent / 100) : 0;
      let promoSaved = 0;
      let promoCodeUsed = "";
      if (b.promoCode && b.promoCode.trim()) {
        const pEval = evaluatePromoCode(db, b.promoCode, basePrice);
        if (pEval.ok && pEval.promo) {
          promoSaved = pEval.discount;
          promoCodeUsed = pEval.promo.code;
        }
      }
      const totalDiscount = Math.min(
        Math.max(0, basePrice - 10),
        offerSaved + flashSaved + vipSaved + promoSaved
      );
      const finalPrice = Math.max(10, basePrice - totalDiscount);
      chargeAmount = finalPrice;
      const saveProfObj = b.saveProfile === true ? { nickname: String(b.profileNickname || "Main ID") } : b.saveProfile && typeof b.saveProfile === "object" ? b.saveProfile : void 0;
      orderDraft = {
        gameId: matchedGame?.id || b.gameId,
        gameName: (matchedGame?.name || b.gameName || "Game Top-Up").trim(),
        packageId: matchedPkg?.id || b.packageId,
        packageLabel: (matchedPkg?.amountLabel || b.packageLabel || "Package").trim(),
        playerUid: b.playerUid.trim(),
        originalPrice: basePrice,
        discountSaved: totalDiscount,
        finalPrice,
        bonusExtra,
        appliedOfferId: appliedOfferId || void 0,
        appliedOfferCode: codeUsed || void 0,
        promoCodeUsed: promoCodeUsed || void 0,
        saveProfile: saveProfObj
      };
    }
    const txRef = `UDP-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
    const origin = getSafeRequestOrigin(req);
    const custEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(u.identifier) ? u.identifier : "player@crazytopup24.local";
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15e3);
    try {
      const resp = await fetch(`${creds.baseUrl}/api/checkout-v2`, {
        method: "POST",
        signal: ctrl.signal,
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "RT-UDDOKTAPAY-API-KEY": creds.apiKey
        },
        body: JSON.stringify({
          full_name: (u.name || "Player").slice(0, 60),
          email: custEmail,
          amount: String(chargeAmount),
          metadata: {
            tx_ref: txRef,
            kind,
            identifier: u.identifier
          },
          redirect_url: `${origin}/api/uddoktapay/callback/${txRef}`,
          return_type: "GET",
          cancel_url: `${origin}/api/uddoktapay/cancel/${txRef}`,
          webhook_url: `${origin}/api/uddoktapay/webhook`
        })
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.payment_url) {
        logActivity(
          db,
          "UddoktaPay Charge Failed",
          `Checkout-v2 error for ${u.identifier} (\u09F3${chargeAmount}): ${data.message || `HTTP ${resp.status}`}`,
          "warning",
          "UddoktaPay Gateway"
        );
        saveDb(db);
        res.status(502).json({
          error: data.message || "UddoktaPay \u09AA\u09C7\u09AE\u09C7\u09A8\u09CD\u099F \u09B2\u09BF\u0982\u0995 \u09A4\u09C8\u09B0\u09BF \u0995\u09B0\u09A4\u09C7 \u09AA\u09BE\u09B0\u09C7\u09A8\u09BF\u0964 Base URL \u0993 API Key \u09AF\u09BE\u099A\u09BE\u0987 \u0995\u09B0\u09C1\u09A8\u0964"
        });
        return;
      }
      if (!Array.isArray(db.uddoktaPayments)) db.uddoktaPayments = [];
      db.uddoktaPayments.unshift({
        txRef,
        kind,
        userIdentifier: u.identifier,
        userName: u.name,
        amountBdt: chargeAmount,
        status: "Pending",
        returnHash,
        createdAtMs: Date.now(),
        orderDraft
      });
      db.uddoktaPayments = db.uddoktaPayments.slice(0, 300);
      saveDb(db);
      res.json({
        ok: true,
        paymentUrl: data.payment_url,
        txRef,
        amountBdt: chargeAmount
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Network error";
      res.status(502).json({ error: `UddoktaPay \u09B8\u0982\u09AF\u09CB\u0997 \u09AC\u09CD\u09AF\u09B0\u09CD\u09A5: ${msg}` });
    } finally {
      clearTimeout(timer);
    }
  });
  app.get("/api/uddoktapay/callback/:txRef", async (req, res) => {
    const txRef = String(req.params.txRef || "").trim();
    const invoiceId = String(req.query.invoice_id || "").trim();
    const intent = (db.uddoktaPayments || []).find((p) => p.txRef === txRef);
    const safeHash = sanitizeReturnHash(intent?.returnHash);
    if (!txRef || !invoiceId || !intent) {
      res.redirect(`/?uddokta=failed${safeHash}`);
      return;
    }
    const result = await verifyAndFulfillUddoktaIntent(
      txRef,
      invoiceId,
      "UddoktaPay Redirect"
    );
    if (result.ok) {
      const refId = encodeURIComponent(result.intent?.fulfilledRefId || "");
      res.redirect(
        `/?uddokta=success&kind=${encodeURIComponent(intent.kind)}&txRef=${encodeURIComponent(
          txRef
        )}&refId=${refId}${safeHash}`
      );
      return;
    }
    if (result.pending) {
      res.redirect(`/?uddokta=pending&txRef=${encodeURIComponent(txRef)}${safeHash}`);
      return;
    }
    res.redirect(`/?uddokta=failed&txRef=${encodeURIComponent(txRef)}${safeHash}`);
  });
  app.get("/api/uddoktapay/cancel/:txRef", (req, res) => {
    const txRef = String(req.params.txRef || "").trim();
    const intent = (db.uddoktaPayments || []).find((p) => p.txRef === txRef);
    const safeHash = sanitizeReturnHash(intent?.returnHash);
    if (intent && intent.status === "Pending") {
      intent.status = "Cancelled";
      saveDb(db);
    }
    res.redirect(`/?uddokta=cancelled${safeHash}`);
  });
  app.post("/api/uddoktapay/webhook", async (req, res) => {
    const creds = getUddoktaCredentials(db);
    const hdrKey = String(req.header("rt-uddoktapay-api-key") || "").trim();
    if (!creds.apiKey || !timingSafeEqualsStr(hdrKey, creds.apiKey)) {
      logActivity(
        db,
        "Unauthorized UddoktaPay Webhook",
        "Rejected /api/uddoktapay/webhook call due to invalid RT-UDDOKTAPAY-API-KEY header.",
        "warning",
        "Security Guard"
      );
      saveDb(db);
      res.status(401).json({ ok: false, error: "INVALID_API_KEY" });
      return;
    }
    const body = req.body || {};
    const invoiceId = String(body.invoice_id || "").trim();
    const txRef = String(body.metadata?.tx_ref || "").trim();
    if (!invoiceId || !txRef) {
      res.status(400).json({ ok: false, error: "MISSING_INVOICE_OR_TX_REF" });
      return;
    }
    const result = await verifyAndFulfillUddoktaIntent(
      txRef,
      invoiceId,
      "UddoktaPay IPN Webhook"
    );
    if (!result.ok && !result.pending) {
      res.status(400).json({ ok: false, error: result.error || "VERIFY_FAILED" });
      return;
    }
    res.json({
      ok: true,
      status: result.intent?.status || "Pending",
      fulfilledRefId: result.intent?.fulfilledRefId || null
    });
  });
  app.get("/api/uddoktapay/status/:txRef", (req, res) => {
    const txRef = String(req.params.txRef || "").trim();
    const intent = (db.uddoktaPayments || []).find((p) => p.txRef === txRef);
    if (!intent) {
      res.status(404).json({ error: "NOT_FOUND" });
      return;
    }
    const owner = db.users[intent.userIdentifier.toLowerCase()];
    const order = intent.kind === "order" && intent.fulfilledRefId ? owner?.orders.find((o) => o.id === intent.fulfilledRefId) || db.ordersLog.find((o) => o.id === intent.fulfilledRefId) || null : null;
    const deposit = intent.kind === "wallet" && intent.fulfilledRefId ? db.walletDeposits.find((d) => d.id === intent.fulfilledRefId) || null : null;
    res.json({
      txRef: intent.txRef,
      kind: intent.kind,
      status: intent.status,
      amountBdt: intent.amountBdt,
      fulfilledRefId: intent.fulfilledRefId || null,
      order,
      deposit
    });
  });
  app.post("/api/admin/login", (req, res) => {
    const passkey = (req.body?.passkey || "").trim();
    if (passkey === getAdminKey()) {
      logActivity(db, "Admin Login", "Admin control panel unlocked successfully.", "success", "Admin");
      saveDb(db);
      res.json({ ok: true });
      return;
    }
    logActivity(db, "Failed Admin Login", "Invalid passkey attempt on admin panel.", "warning", "Security Guard");
    saveDb(db);
    res.status(401).json({ error: "INVALID_PASSKEY" });
  });
  app.get("/api/admin/dashboard", (req, res) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: "UNAUTHORIZED" });
      return;
    }
    const usersList = Object.values(db.users).map((u) => ({
      name: u.name,
      identifier: u.identifier,
      totalSpinsPerformed: u.totalSpinsPerformed,
      walletBalanceBdt: u.walletBalanceBdt || 0,
      lifetimeSpendBdt: u.lifetimeSpendBdt || 0,
      vipRank: getVipSpendStatus(u.lifetimeSpendBdt || 0).rank,
      lastSpinDate: u.lastSpinDate,
      streakCount: u.streakCount,
      referralCode: u.referralCode,
      referredCount: u.referredCount,
      offersCount: u.offers.length,
      usedOffersCount: u.offers.filter((o) => o.used).length,
      ordersCount: u.orders.length
    }));
    const udpCreds = getUddoktaCredentials(db);
    const { telegramWebhookSecret: _tgSec, ucbot: _rawUcbot, ...safeCfg } = db.config;
    res.json({
      config: {
        ...safeCfg,
        smsWebhookSecret: getSmsWebhookSecret(db),
        smsSecretFromEnv: Boolean((process.env.SMS_WEBHOOK_SECRET || "").trim().length >= 8),
        telegramWebhookConfigured: Boolean(_tgSec),
        uddoktapay: {
          enabled: udpCreds.enabled,
          baseUrl: udpCreds.baseUrl,
          hasApiKey: Boolean(udpCreds.apiKey),
          envManaged: udpCreds.envManaged
        },
        ucbot: sanitizeUcbotForAdmin(db)
      },
      unipinVault: sanitizeVaultForAdmin(db),
      regularWedges: REGULAR_WHEEL_WEDGES.map((w) => ({
        id: w.id,
        title: w.title,
        line1: w.line1,
        weight: db.config.regularWeights[w.id] ?? w.weight
      })),
      goldenWedges: GOLDEN_WHEEL_WEDGES.map((w) => ({
        id: w.id,
        title: w.title,
        line1: w.line1,
        weight: db.config.goldenWeights[w.id] ?? w.weight
      })),
      stats: {
        totalUsers: usersList.length,
        totalSpins: db.spinsLog.length,
        totalOrders: db.ordersLog.length,
        totalDiscountGiven: db.ordersLog.reduce((a, o) => a + (o.discountSaved || 0), 0),
        pendingDeposits: db.walletDeposits.filter((d) => d.status === "Pending").length,
        blockedDuplicates: (db.activityLog || []).filter((a) => a.action === "Duplicate TrxID Blocked").length,
        smsReceivedCount: (db.smsPayments || []).length,
        smsMatchedCount: (db.smsPayments || []).filter((s) => s.status === "Matched").length,
        uddoktapayCompletedCount: (db.uddoktaPayments || []).filter((p) => p.status === "Completed").length,
        ucbotAutoDeliveredCount: db.ordersLog.filter((o) => o.autoDeliveryStatus === "Delivered").length
      },
      users: usersList,
      spinsLog: db.spinsLog.slice(0, 40),
      ordersLog: db.ordersLog.slice(0, 50),
      walletDeposits: db.walletDeposits.slice(0, 50),
      smsPayments: (db.smsPayments || []).slice(0, 60),
      activityLog: (db.activityLog || []).slice(0, 60)
    });
  });
  app.post("/api/admin/config", (req, res) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: "UNAUTHORIZED" });
      return;
    }
    const b = req.body || {};
    if (b.regularWeights) db.config.regularWeights = { ...db.config.regularWeights, ...b.regularWeights };
    if (b.goldenWeights) db.config.goldenWeights = { ...db.config.goldenWeights, ...b.goldenWeights };
    if (b.rules) db.config.rules = { ...db.config.rules, ...b.rules };
    if (b.paymentNumbers) db.config.paymentNumbers = { ...db.config.paymentNumbers, ...b.paymentNumbers };
    if (b.support) db.config.support = { ...db.config.support, ...b.support };
    if (typeof b.walletCashbackPercent === "number") {
      db.config.walletCashbackPercent = Math.max(0, Math.min(25, b.walletCashbackPercent));
    }
    if (b.flashSale) db.config.flashSale = { ...db.config.flashSale, ...b.flashSale };
    if (Array.isArray(b.promoCodes)) db.config.promoCodes = b.promoCodes;
    if (b.announcement && typeof b.announcement.text === "string") {
      db.config.announcement = {
        active: Boolean(b.announcement.active),
        tagLabel: String(b.announcement.tagLabel || "NOTICE").trim().slice(0, 18) || "NOTICE",
        text: String(b.announcement.text || "").trim().slice(0, 260)
      };
    }
    if (Array.isArray(b.banners)) {
      db.config.banners = b.banners.filter((bn) => bn && typeof bn.title === "string" && bn.title.trim()).slice(0, 10).map((bn, idx) => ({
        id: String(bn.id || `bn-${Date.now()}-${idx}`),
        badge: String(bn.badge || "OFFER").trim().slice(0, 24),
        title: String(bn.title || "").trim().slice(0, 90),
        subtitle: String(bn.subtitle || "").trim().slice(0, 160),
        ctaLabel: String(bn.ctaLabel || "View").trim().slice(0, 28),
        actionType: bn.actionType === "wallet" || bn.actionType === "game" || bn.actionType === "promo" ? bn.actionType : "spin",
        actionTarget: bn.actionTarget ? String(bn.actionTarget).trim().slice(0, 40) : void 0,
        accent: bn.accent === "blue" || bn.accent === "emerald" || bn.accent === "rose" ? bn.accent : "gold",
        active: bn.active !== false
      }));
    }
    if (b.catalog && Array.isArray(b.catalog.games) && Array.isArray(b.catalog.packages)) {
      db.config.catalog = {
        games: b.catalog.games.map((g) => ({
          ...g,
          id: String(g.id || "").trim() || `game-${Date.now()}`,
          name: String(g.name || "Game").trim(),
          publisher: String(g.publisher || "Official").trim(),
          currencyName: String(g.currencyName || "Credits").trim(),
          uidLabel: String(g.uidLabel || "Player UID").trim(),
          uidPlaceholder: String(g.uidPlaceholder || "Enter UID").trim(),
          active: g.active !== false
        })),
        packages: b.catalog.packages.map((pk) => ({
          ...pk,
          id: String(pk.id || "").trim() || `pkg-${Date.now()}`,
          gameId: String(pk.gameId || ""),
          amountLabel: String(pk.amountLabel || "Package").trim(),
          bonusLabel: pk.bonusLabel ? String(pk.bonusLabel).trim() : "",
          priceBdt: Math.max(10, Math.round(Number(pk.priceBdt) || 100)),
          popular: Boolean(pk.popular),
          inStock: pk.inStock !== false
        }))
      };
    }
    if (b.siteSettings && typeof b.siteSettings === "object") {
      const s = b.siteSettings;
      const cur = db.config.siteSettings || DEFAULT_SITE_SETTINGS;
      const cleanStr = (v, max, fb) => typeof v === "string" ? v.trim().slice(0, max) : fb;
      const validFontStyles = /* @__PURE__ */ new Set(["default", "esports", "royal", "bangla", "neon"]);
      const validSvgStyles = /* @__PURE__ */ new Set(["none", "gold_svg", "neon_svg", "fire_svg"]);
      const cleanHex = (v, fb) => typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v.trim()) ? v.trim().toLowerCase() : fb;
      db.config.siteSettings = {
        siteName: cleanStr(s.siteName, 80, cur.siteName) || DEFAULT_SITE_SETTINGS.siteName,
        logoUrl: typeof s.logoUrl === "string" && s.logoUrl.trim() ? s.logoUrl.trim().slice(0, 15e5) : cur.logoUrl,
        themeColor: cleanHex(s.themeColor, cur.themeColor || "#d97706"),
        themeAccent: cleanHex(s.themeAccent, cur.themeAccent || "#f59e0b"),
        fontStyle: typeof s.fontStyle === "string" && validFontStyles.has(s.fontStyle) ? s.fontStyle : cur.fontStyle || "default",
        svgTitleStyle: typeof s.svgTitleStyle === "string" && validSvgStyles.has(s.svgTitleStyle) ? s.svgTitleStyle : cur.svgTitleStyle || "none",
        heroBanners: Array.isArray(s.heroBanners) ? s.heroBanners.filter((hb) => hb && typeof hb.imageUrl === "string" && hb.imageUrl.trim()).slice(0, 12).map((hb, idx) => ({
          id: String(hb.id || `hb-${Date.now()}-${idx}`),
          imageUrl: String(hb.imageUrl).trim().slice(0, 25e5),
          linkUrl: typeof hb.linkUrl === "string" ? hb.linkUrl.trim().slice(0, 500) : "",
          alt: typeof hb.alt === "string" ? hb.alt.trim().slice(0, 80) : `Banner ${idx + 1}`,
          active: hb.active !== false
        })) : cur.heroBanners,
        popupActive: typeof s.popupActive === "boolean" ? s.popupActive : cur.popupActive,
        popupImageUrl: typeof s.popupImageUrl === "string" && s.popupImageUrl.trim() ? s.popupImageUrl.trim().slice(0, 2e6) : cur.popupImageUrl,
        popupText: typeof s.popupText === "string" ? s.popupText.slice(0, 1e3) : cur.popupText,
        telegramChannel: cleanStr(s.telegramChannel, 300, cur.telegramChannel),
        telegramGroup: cleanStr(s.telegramGroup, 300, cur.telegramGroup),
        youtubeChannel: cleanStr(s.youtubeChannel, 300, cur.youtubeChannel),
        helplineTitle: cleanStr(s.helplineTitle, 80, cur.helplineTitle) || DEFAULT_SITE_SETTINGS.helplineTitle,
        helplineHours: cleanStr(s.helplineHours, 80, cur.helplineHours) || DEFAULT_SITE_SETTINGS.helplineHours,
        appDownloadMode: s.appDownloadMode === "play_store" || s.appDownloadMode === "direct_apk" ? s.appDownloadMode : "auto",
        appDownloadUrl: cleanStr(s.appDownloadUrl, 500, cur.appDownloadUrl),
        appStoreLabel: cleanStr(s.appStoreLabel, 40, cur.appStoreLabel) || "Google Play",
        footerNoticeTitle: cleanStr(s.footerNoticeTitle, 40, cur.footerNoticeTitle) || "\u09A8\u09CB\u099F\u09BF\u09B6:",
        footerNoticeText: cleanStr(s.footerNoticeText, 400, cur.footerNoticeText),
        footerAlertTitle: cleanStr(s.footerAlertTitle, 40, cur.footerAlertTitle) || "\u09AC\u09BF\u09B6\u09C7\u09B7 \u09B8\u09A4\u09B0\u09CD\u0995\u09A4\u09BE:",
        footerAlertText: cleanStr(s.footerAlertText, 400, cur.footerAlertText),
        productCards: Array.isArray(s.productCards) ? s.productCards.filter((pc) => pc && typeof pc.id === "string").slice(0, 20).map((pc) => ({
          id: String(pc.id).trim().slice(0, 50),
          title: String(pc.title || "").trim().slice(0, 60),
          imageUrl: String(pc.imageUrl || "").trim().slice(0, 15e5)
        })) : cur.productCards
      };
      if (db.config.siteSettings.telegramChannel) {
        db.config.support.telegram = db.config.siteSettings.telegramChannel;
      }
    }
    if (typeof b.telegramBotToken === "string") db.config.telegramBotToken = b.telegramBotToken.trim();
    if (typeof b.telegramChatId === "string") db.config.telegramChatId = b.telegramChatId.trim();
    if (typeof b.smsWebhookSecret === "string" && b.smsWebhookSecret.trim().length >= 8) {
      db.config.smsWebhookSecret = b.smsWebhookSecret.trim().slice(0, 128);
    }
    if (b.uddoktapay && typeof b.uddoktapay === "object") {
      const curUdp = db.config.uddoktapay || {
        enabled: false,
        explicitlyDisabled: false,
        baseUrl: "",
        apiKey: ""
      };
      const nextEnabled = typeof b.uddoktapay.enabled === "boolean" ? b.uddoktapay.enabled : curUdp.enabled;
      const incomingBase = typeof b.uddoktapay.baseUrl === "string" ? b.uddoktapay.baseUrl.trim() : curUdp.baseUrl;
      const validatedBase = incomingBase ? validateUddoktaBaseUrl(incomingBase) : "";
      if (incomingBase && !validatedBase) {
        res.status(400).json({
          error: "Invalid UddoktaPay Base URL. Must be a public https:// URL (e.g. https://sandbox.uddoktapay.com)."
        });
        return;
      }
      const nextKey = typeof b.uddoktapay.apiKey === "string" && b.uddoktapay.apiKey.trim().length >= 8 ? b.uddoktapay.apiKey.trim().slice(0, 256) : curUdp.apiKey;
      db.config.uddoktapay = {
        enabled: nextEnabled,
        explicitlyDisabled: !nextEnabled,
        baseUrl: validatedBase,
        apiKey: nextKey
      };
    }
    if (b.ucbot && typeof b.ucbot === "object") {
      const curUc = db.config.ucbot || {
        enabled: false,
        explicitlyDisabled: false,
        apiToken: "",
        shellCode: "shell",
        shellUsername: "",
        shellPassword: "",
        shellAutocode: "",
        packageRules: {}
      };
      const ucIn = b.ucbot;
      const nextEnabled = typeof ucIn.enabled === "boolean" ? ucIn.enabled : curUc.enabled;
      const nextToken = typeof ucIn.apiToken === "string" && ucIn.apiToken.trim().length >= 8 ? ucIn.apiToken.trim().slice(0, 128) : curUc.apiToken;
      const nextShellPass = typeof ucIn.shellPassword === "string" && ucIn.shellPassword.length >= 1 ? ucIn.shellPassword.slice(0, 200) : curUc.shellPassword;
      const nextShellAuto = typeof ucIn.shellAutocode === "string" && ucIn.shellAutocode.trim().length >= 4 ? ucIn.shellAutocode.trim().slice(0, 128) : curUc.shellAutocode;
      const cleanRules = {};
      if (ucIn.packageRules && typeof ucIn.packageRules === "object") {
        for (const [k, rawR] of Object.entries(ucIn.packageRules)) {
          if (!rawR || typeof rawR !== "object") continue;
          const mode = rawR.mode === "unipin" || rawR.mode === "shell" ? rawR.mode : "manual";
          if (mode === "manual") continue;
          cleanRules[String(k).slice(0, 60)] = {
            mode,
            unipinCount: mode === "unipin" ? Math.max(1, Math.min(5, Math.round(Number(rawR.unipinCount) || 1))) : void 0,
            shellPackage: mode === "shell" ? String(rawR.shellPackage || "LITE").trim().slice(0, 40) : void 0
          };
        }
      }
      const nextDiscordRaw = typeof ucIn.discordWebhookUrl === "string" ? ucIn.discordWebhookUrl.trim() : void 0;
      let nextDiscord = curUc.discordWebhookUrl || "";
      if (nextDiscordRaw !== void 0) {
        if (nextDiscordRaw === "") {
          nextDiscord = "";
        } else {
          const validDiscord = validateDiscordWebhookUrl(nextDiscordRaw);
          if (!validDiscord) {
            res.status(400).json({
              error: "Invalid Discord Webhook URL. Must be https://discord.com/api/webhooks/..."
            });
            return;
          }
          nextDiscord = validDiscord;
        }
      }
      db.config.ucbot = {
        enabled: nextEnabled,
        explicitlyDisabled: !nextEnabled,
        apiToken: nextToken,
        shellCode: ucIn.shellCode === "sgshell" ? "sgshell" : "shell",
        shellUsername: typeof ucIn.shellUsername === "string" ? ucIn.shellUsername.trim().slice(0, 80) : curUc.shellUsername,
        shellPassword: nextShellPass,
        shellAutocode: nextShellAuto,
        discordWebhookUrl: nextDiscord,
        packageRules: ucIn.packageRules && typeof ucIn.packageRules === "object" ? cleanRules : curUc.packageRules
      };
    }
    logActivity(
      db,
      "Settings Saved",
      "Updated store configuration, payment gateway, auto-delivery, branding, banners, or weights.",
      "info",
      "Admin"
    );
    saveDb(db);
    const savedUdp = getUddoktaCredentials(db);
    const { telegramWebhookSecret: _savedTgSec, ucbot: _savedUcRaw, ...safeSavedCfg } = db.config;
    res.json({
      ok: true,
      config: {
        ...safeSavedCfg,
        smsWebhookSecret: getSmsWebhookSecret(db),
        telegramWebhookConfigured: Boolean(_savedTgSec),
        uddoktapay: {
          enabled: savedUdp.enabled,
          baseUrl: savedUdp.baseUrl,
          hasApiKey: Boolean(savedUdp.apiKey),
          envManaged: savedUdp.envManaged
        },
        ucbot: sanitizeUcbotForAdmin(db)
      },
      unipinVault: sanitizeVaultForAdmin(db)
    });
  });
  app.post("/api/admin/uddoktapay/test", async (req, res) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: "UNAUTHORIZED" });
      return;
    }
    const creds = getUddoktaCredentials(db);
    if (!creds.baseUrl || !creds.apiKey) {
      res.status(400).json({
        ok: false,
        error: "Please enter & save a valid HTTPS Base URL and API Key first."
      });
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12e3);
    try {
      const resp = await fetch(`${creds.baseUrl}/api/verify-payment`, {
        method: "POST",
        signal: ctrl.signal,
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "RT-UDDOKTAPAY-API-KEY": creds.apiKey
        },
        body: JSON.stringify({ invoice_id: "CONNECTION_PROBE_TEST" })
      });
      const body = await resp.json().catch(() => ({}));
      const msg = String(body.message || "");
      if (resp.status === 401 || resp.status === 403 || /unauthorized|invalid api key/i.test(msg)) {
        res.status(400).json({
          ok: false,
          error: "API Key rejected by UddoktaPay (Unauthorized). Check your RT-UDDOKTAPAY-API-KEY."
        });
        return;
      }
      res.json({
        ok: true,
        message: `Connected to ${creds.baseUrl} cleanly (${msg || `HTTP ${resp.status}`}).`
      });
    } catch (err) {
      res.status(502).json({
        ok: false,
        error: err instanceof Error ? err.message : "Failed to connect to UddoktaPay server"
      });
    } finally {
      clearTimeout(timer);
    }
  });
  app.post("/api/admin/sms/test", async (req, res) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: "UNAUTHORIZED" });
      return;
    }
    const parsed = parseMobileBankingSms(req.body || {});
    if (!parsed.ok) {
      res.status(400).json({ ok: false, error: parsed.error });
      return;
    }
    const result = await ingestSmsPayment(db, parsed, "Admin SMS Test");
    res.json({
      ok: true,
      duplicate: result.duplicate,
      matched: Boolean(result.matched),
      matchedRefId: result.matched?.refId || null,
      sms: result.sms
    });
  });
  app.post("/api/admin/orders/status", async (req, res) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: "UNAUTHORIZED" });
      return;
    }
    const { orderId, status } = req.body || {};
    const allowed = ["Pending", "Processing", "Completed", "Rejected"];
    if (!orderId || !status || !allowed.includes(status)) {
      res.status(400).json({ error: "INVALID_STATUS" });
      return;
    }
    const result = applyOrderStatusUpdate(db, orderId, status, "Admin");
    if (!result.ok || !result.order) {
      res.status(404).json({ error: result.error });
      return;
    }
    if (status === "Processing") {
      await tryAutoDeliverOrder(db, result.order, "Admin Processing Auto-Deliver");
    }
    res.json({ ok: true, order: result.order });
  });
  app.post("/api/admin/ucbot/run-queue", async (req, res) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: "UNAUTHORIZED" });
      return;
    }
    const summary = await processAutoOrderQueue(db, true);
    res.json({ ok: true, ...summary });
  });
  app.post("/api/admin/discord/test", async (req, res) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: "UNAUTHORIZED" });
      return;
    }
    const result = await sendDiscordAlert(db, {
      title: "\u{1F916} FF Auto Order Bot Connected!",
      description: "Discord Auto Order & Stock alerts are working cleanly for your storefront.",
      color: 1357990
    });
    if (!result.ok) {
      res.status(400).json(result);
      return;
    }
    res.json({ ok: true });
  });
  app.post("/api/admin/orders/auto-deliver", async (req, res) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: "UNAUTHORIZED" });
      return;
    }
    const { orderId } = req.body || {};
    const logOrd = db.ordersLog.find((o) => o.id === orderId);
    if (!logOrd) {
      res.status(404).json({ error: "ORDER_NOT_FOUND" });
      return;
    }
    if (logOrd.status === "Rejected" || logOrd.status === "Completed") {
      res.status(400).json({ error: `Order is already ${logOrd.status}` });
      return;
    }
    if (logOrd.autoDeliveryStatus === "Failed") {
      logOrd.autoDeliveryStatus = "Pending";
    }
    const resAuto = await tryAutoDeliverOrder(db, logOrd, "Admin Retry");
    if (!resAuto.attempted) {
      res.status(400).json({ ok: false, error: resAuto.error || "Auto-delivery rule or token not configured." });
      return;
    }
    res.json({ ok: resAuto.delivered, order: logOrd, error: resAuto.error });
  });
  app.post("/api/admin/ucbot/status", async (req, res) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: "UNAUTHORIZED" });
      return;
    }
    const creds = getUcbotCredentials(db);
    if (!creds.apiToken) {
      res.status(400).json({ ok: false, error: "Please paste & save your UcBot UUID API Token first." });
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12e3);
    try {
      const resp = await fetch(
        `${UCBOT_API_BASE}/status/${encodeURIComponent(creds.apiToken)}`,
        {
          signal: ctrl.signal,
          headers: { Accept: "application/json" }
        }
      );
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || data.status !== "success" || !data.data) {
        res.status(400).json({
          ok: false,
          error: data.error || data.message || `UcBot returned HTTP ${resp.status}`
        });
        return;
      }
      res.json({ ok: true, statusData: data.data });
    } catch (err) {
      res.status(502).json({
        ok: false,
        error: err instanceof Error ? err.message : "Failed to reach ffapi.ucbot.net"
      });
    } finally {
      clearTimeout(timer);
    }
  });
  app.post("/api/admin/ucbot/vault/add", (req, res) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: "UNAUTHORIZED" });
      return;
    }
    const { packageId, codesText } = req.body || {};
    const cleanPkgId = String(packageId || "").trim();
    if (!cleanPkgId) {
      res.status(400).json({ error: "Please select a package." });
      return;
    }
    const lines = String(codesText || "").split(/[\r\n,]+/).map((s) => s.trim()).filter((s) => s.length >= 8 && s.length <= 80);
    if (lines.length === 0) {
      res.status(400).json({ error: "Paste at least 1 valid UniPin code (BDMB-... / UPBD-...)." });
      return;
    }
    if (!Array.isArray(db.unipinVault)) db.unipinVault = [];
    const existingSet = new Set(db.unipinVault.map((v) => v.code));
    let added = 0;
    let skipped = 0;
    for (const c of lines) {
      if (existingSet.has(c)) {
        skipped += 1;
        continue;
      }
      existingSet.add(c);
      db.unipinVault.unshift({
        id: `UP-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`,
        packageId: cleanPkgId,
        code: c,
        status: "Unused",
        addedAt: `${getTodayBD()} ${formatTimeBD()}`
      });
      added += 1;
    }
    db.unipinVault = db.unipinVault.slice(0, 800);
    logActivity(
      db,
      "UniPin Stock Added",
      `Added ${added} UniPin code(s) for package ${cleanPkgId}${skipped ? ` (${skipped} duplicates skipped)` : ""}`,
      "info",
      "Admin"
    );
    saveDb(db);
    res.json({ ok: true, added, skipped, unipinVault: sanitizeVaultForAdmin(db) });
  });
  app.post("/api/admin/ucbot/vault/delete", (req, res) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: "UNAUTHORIZED" });
      return;
    }
    const { id } = req.body || {};
    if (!Array.isArray(db.unipinVault)) db.unipinVault = [];
    const idx = db.unipinVault.findIndex((v) => v.id === id);
    if (idx < 0) {
      res.status(404).json({ error: "CODE_NOT_FOUND" });
      return;
    }
    if (db.unipinVault[idx].status === "InProgress") {
      res.status(400).json({ error: "Code is currently in progress." });
      return;
    }
    db.unipinVault.splice(idx, 1);
    saveDb(db);
    res.json({ ok: true, unipinVault: sanitizeVaultForAdmin(db) });
  });
  app.post("/api/admin/wallet/action", (req, res) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: "UNAUTHORIZED" });
      return;
    }
    const { depositId, action } = req.body || {};
    if (!depositId || action !== "Approved" && action !== "Rejected") {
      res.status(400).json({ error: "INVALID_ACTION" });
      return;
    }
    const result = applyDepositActionUpdate(db, depositId, action, "Admin");
    if (!result.ok) {
      res.status(result.error === "DEPOSIT_NOT_FOUND" ? 404 : 400).json({ error: result.error });
      return;
    }
    res.json({ ok: true, deposit: result.deposit });
  });
  app.post("/api/admin/orders/reply", (req, res) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: "UNAUTHORIZED" });
      return;
    }
    const { orderId, message } = req.body || {};
    const cleanMsg = (message || "").trim().slice(0, 600);
    if (!orderId || !cleanMsg) {
      res.status(400).json({ error: "Please write a message." });
      return;
    }
    const logOrd = db.ordersLog.find((o) => o.id === orderId);
    if (!logOrd) {
      res.status(404).json({ error: "ORDER_NOT_FOUND" });
      return;
    }
    const replyMsg = {
      id: `adm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      sender: "admin",
      senderName: "Admin Support",
      text: cleanMsg,
      createdAt: formatTimeBD()
    };
    logOrd.supportMessages = [...logOrd.supportMessages || [], replyMsg].slice(-40);
    const owner = db.users[logOrd.userIdentifier.toLowerCase()];
    if (owner) {
      const uOrd = owner.orders.find((o) => o.id === orderId);
      if (uOrd && uOrd !== logOrd) {
        uOrd.supportMessages = [...uOrd.supportMessages || [], replyMsg].slice(-40);
      }
    }
    logActivity(
      db,
      "Support Reply Sent",
      `Replied to ${orderId}: "${cleanMsg.slice(0, 60)}${cleanMsg.length > 60 ? "..." : ""}"`,
      "info",
      "Admin"
    );
    saveDb(db);
    res.json({ ok: true, order: logOrd });
  });
  app.post("/api/admin/telegram/test", async (req, res) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: "UNAUTHORIZED" });
      return;
    }
    const result = await sendTelegram(
      db,
      "\u2705 <b>Crazy_top_up (24) Test Alert</b>\nTelegram Order &amp; Wallet Notification is working properly!"
    );
    logActivity(
      db,
      "Telegram Test Alert",
      result.ok ? "Test notification sent to Telegram." : `Telegram error: ${result.error}`,
      result.ok ? "success" : "danger",
      "Admin"
    );
    saveDb(db);
    if (!result.ok) {
      res.status(400).json(result);
      return;
    }
    res.json({ ok: true });
  });
  app.post("/api/admin/telegram/register-webhook", async (req, res) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: "UNAUTHORIZED" });
      return;
    }
    const { token, chatId } = getTelegramCreds(db);
    if (!token || !chatId) {
      res.status(400).json({ ok: false, error: "Please save Telegram Bot Token & Chat ID first." });
      return;
    }
    if (!db.config.telegramWebhookSecret || db.config.telegramWebhookSecret.length < 16) {
      db.config.telegramWebhookSecret = crypto.randomBytes(16).toString("hex");
      saveDb(db);
    }
    const origin = getSafeRequestOrigin(req);
    const webhookUrl = `${origin}/api/telegram/webhook`;
    if (!webhookUrl.startsWith("https://")) {
      res.status(400).json({
        ok: false,
        error: `Telegram requires an HTTPS public URL for 1-Tap buttons (current origin: ${origin}). Deploy to HTTPS / set APP_URL first.`
      });
      return;
    }
    try {
      const resp = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: webhookUrl,
          secret_token: db.config.telegramWebhookSecret,
          allowed_updates: ["callback_query", "message"]
        })
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.ok) {
        res.status(400).json({ ok: false, error: data.description || `HTTP ${resp.status}` });
        return;
      }
      logActivity(db, "Telegram Bot Webhook Enabled", `Registered Telegram bot commands & 1-Tap buttons on ${webhookUrl}`, "success", "Admin");
      saveDb(db);
      res.json({ ok: true, webhookUrl });
    } catch (err) {
      res.status(502).json({ ok: false, error: err instanceof Error ? err.message : "Telegram setWebhook failed" });
    }
  });
  app.post("/api/telegram/webhook", async (req, res) => {
    const expectedSec = (db.config.telegramWebhookSecret || "").trim();
    const hdrSec = String(req.header("x-telegram-bot-api-secret-token") || "").trim();
    if (!expectedSec || !timingSafeEqualsStr(hdrSec, expectedSec)) {
      res.status(401).json({ ok: false });
      return;
    }
    const { token, chatId } = getTelegramCreds(db);
    const body = req.body || {};
    const replyToTgChat = async (targetChatId, htmlText) => {
      if (!token || !targetChatId) return;
      await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: targetChatId,
          text: htmlText,
          parse_mode: "HTML"
        })
      }).catch(() => {
      });
    };
    const msg = body.message;
    if (msg && msg.text && msg.chat?.id != null) {
      const msgChatId = String(msg.chat.id);
      const rawText = String(msg.text || "").trim();
      const [cmdRaw, ...args] = rawText.split(/\s+/);
      const cmd = (cmdRaw || "").split("@")[0].toLowerCase();
      const origin = getSafeRequestOrigin(req);
      const isAdminChat = Boolean(chatId && msgChatId === chatId);
      if (cmd === "/start" || cmd === "/help") {
        const siteTitle = escapeTelegramHtml(db.config.siteSettings?.siteName || "Crazy_Top_Up (24)");
        const autoMeta = getPublicAutoOrderBotMeta(db);
        await replyToTgChat(
          msgChatId,
          `\u{1F916} <b>${siteTitle} \u2014 FF Auto Order Bot</b>
Status: ${autoMeta.enabled ? "\u{1F7E2} 24/7 Auto Delivery Active" : "\u{1F7E1} Manual + Admin Queue"}

\u{1F4CC} <b>Available Commands:</b>
\u2022 <code>/packages</code> \u2014 View live FF packages & prices
\u2022 <code>/check 123456789</code> \u2014 Verify FF Player Name by UID
\u2022 <code>/status ORD-123456</code> \u2014 Track live order delivery
` + (isAdminChat ? `\u2022 <code>/queue</code> \u2014 Run & inspect Admin Auto-Order Queue
\u2022 <code>/credits</code> \u2014 Check UcBot API credits
` : "") + `
\u{1F310} Instant Web Checkout: ${escapeTelegramHtml(origin)}`
        );
      } else if (cmd === "/packages") {
        const autoMeta = getPublicAutoOrderBotMeta(db);
        const ffPkgs = (db.config.catalog?.packages || []).filter((p) => p && (p.gameId.includes("ff") || p.gameId.includes("free") || p.gameId.includes("uid"))).slice(0, 15);
        const list = (ffPkgs.length > 0 ? ffPkgs : (db.config.catalog?.packages || []).slice(0, 12)).map((p) => {
          const isAuto = autoMeta.autoPackageIds.includes(p.id);
          return `\u2022 <b>${escapeTelegramHtml(p.amountLabel)}</b> \u2014 \u09F3${p.priceBdt}${isAuto ? " \u26A1Auto" : ""}`;
        }).join("\n");
        await replyToTgChat(
          msgChatId,
          `\u{1F48E} <b>Live Top-Up Packages</b>

${list || "No packages found."}

\u{1F449} Order anytime: ${escapeTelegramHtml(origin)}`
        );
      } else if (cmd === "/check") {
        const uid = String(args[0] || "").trim();
        if (!/^\d{5,15}$/.test(uid)) {
          await replyToTgChat(msgChatId, "\u274C Usage: <code>/check 5162333961</code> (5\u201315 digit FF UID)");
        } else {
          try {
            const pResp = await fetch(`https://auraffxserverinfocheckerapi.onrender.com/api/player?uid=${encodeURIComponent(uid)}`);
            const pData = await pResp.json().catch(() => ({}));
            const nick = pData.nickname || pData.name;
            if (pResp.ok && nick) {
              await replyToTgChat(
                msgChatId,
                `\u{1F3AE} <b>FF Player Found!</b>
\u{1F464} Nickname: <b>${escapeTelegramHtml(nick)}</b>
\u{1F194} UID: <code>${uid}</code>${pData.region ? `
\u{1F30D} Region: ${escapeTelegramHtml(String(pData.region))}` : ""}${pData.level ? ` \xB7 Lv.${Number(pData.level)}` : ""}`
              );
            } else {
              await replyToTgChat(msgChatId, `\u26A0\uFE0F Player not found for UID <code>${uid}</code>.`);
            }
          } catch {
            await replyToTgChat(msgChatId, "\u26A0\uFE0F Player lookup service busy. Please try again.");
          }
        }
      } else if (cmd === "/status") {
        const oid = String(args[0] || "").trim().toUpperCase();
        const found = oid ? db.ordersLog.find((o) => o.id.toUpperCase() === oid) : void 0;
        if (!found) {
          await replyToTgChat(msgChatId, "\u274C Order not found. Usage: <code>/status ORD-123456</code>");
        } else {
          const maskedUid = found.playerUid.length > 4 ? `${found.playerUid.slice(0, 3)}***${found.playerUid.slice(-2)}` : found.playerUid;
          await replyToTgChat(
            msgChatId,
            `\u{1F4E6} <b>Order Live Status</b>
\u{1F194} ID: <code>${escapeTelegramHtml(found.id)}</code>
\u{1F3AE} Package: ${escapeTelegramHtml(found.packageLabel)}
\u{1F3AF} UID: <code>${escapeTelegramHtml(maskedUid)}</code>
\u{1F4CA} Status: <b>${escapeTelegramHtml(found.status || "Pending")}</b>${found.autoDeliveryStatus ? `
\u{1F916} Bot Engine: <b>${escapeTelegramHtml(found.autoDeliveryStatus)}</b>` : ""}${found.deliveredNickname ? `
\u2728 Player: <b>${escapeTelegramHtml(found.deliveredNickname)}</b>` : ""}`
          );
        }
      } else if (cmd === "/queue" && isAdminChat) {
        const resQ = await processAutoOrderQueue(db, true);
        await replyToTgChat(
          msgChatId,
          `\u2699\uFE0F <b>Auto Order Queue Processed</b>
\u2022 Checked: <b>${resQ.checked}</b>
\u2022 Delivered: <b>${resQ.delivered}</b>
\u2022 Failed/Paused: <b>${resQ.failed}</b>`
        );
      } else if (cmd === "/credits" && isAdminChat) {
        const creds = getUcbotCredentials(db);
        if (!creds.apiToken) {
          await replyToTgChat(msgChatId, "\u26A0\uFE0F UcBot API Token is not configured in Admin Panel.");
        } else {
          try {
            const cResp = await fetch(`${UCBOT_API_BASE}/status/${encodeURIComponent(creds.apiToken)}`, { headers: { Accept: "application/json" } });
            const cData = await cResp.json().catch(() => ({}));
            if (cResp.ok && cData.status === "success" && cData.data) {
              const cr = cData.data.credits || {};
              await replyToTgChat(
                msgChatId,
                `\u26A1 <b>UcBot API Status</b>
\u{1F464} Account: <b>${escapeTelegramHtml(cData.data.name || "Active")}</b>
\u{1F4B3} Credits Left: <b>${cr.limit_left ?? "?"} / ${cr.max_limit ?? "?"}</b>`
              );
            } else {
              await replyToTgChat(msgChatId, "\u26A0\uFE0F Could not fetch UcBot credits.");
            }
          } catch {
            await replyToTgChat(msgChatId, "\u26A0\uFE0F Network error reaching ffapi.ucbot.net.");
          }
        }
      }
      res.json({ ok: true });
      return;
    }
    const cb = body.callback_query;
    if (!cb || !cb.id || !cb.data) {
      res.json({ ok: true });
      return;
    }
    const incomingChatId = String(cb.message?.chat?.id ?? "");
    if (!chatId || incomingChatId !== chatId) {
      res.json({ ok: true });
      return;
    }
    const parts = String(cb.data).split(":");
    const actor = cb.from?.username ? `@${cb.from.username}` : cb.from?.first_name || "Telegram Admin";
    let toastText = "Action noted";
    if (parts[0] === "ord" && parts[2]) {
      if (parts[1] === "deliver") {
        const logOrd = db.ordersLog.find((o) => o.id === parts[2]);
        if (!logOrd) {
          toastText = "Order not found";
        } else {
          if (logOrd.autoDeliveryStatus === "Failed") logOrd.autoDeliveryStatus = "Pending";
          const autoR = await tryAutoDeliverOrder(db, logOrd, `Telegram Bot (${actor})`);
          toastText = autoR.delivered ? `Delivered ${parts[2]}!` : `Bot: ${autoR.error || "Not configured"}`;
        }
      } else {
        const nextStatus = parts[1] === "complete" ? "Completed" : parts[1] === "reject" ? "Rejected" : null;
        if (nextStatus) {
          const r = applyOrderStatusUpdate(db, parts[2], nextStatus, `Telegram (${actor})`);
          toastText = r.ok ? `Order ${parts[2]} \u2192 ${nextStatus}` : `Order error: ${r.error}`;
        }
      }
    } else if (parts[0] === "dep" && parts[2]) {
      const nextAction = parts[1] === "approve" ? "Approved" : parts[1] === "reject" ? "Rejected" : null;
      if (nextAction) {
        const r = applyDepositActionUpdate(db, parts[2], nextAction, `Telegram (${actor})`);
        toastText = r.ok ? `Deposit ${parts[2]} \u2192 ${nextAction}` : `Deposit: ${r.error}`;
      }
    }
    if (token) {
      await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ callback_query_id: cb.id, text: toastText })
      }).catch(() => {
      });
      if (cb.message?.message_id) {
        await fetch(`https://api.telegram.org/bot${token}/editMessageReplyMarkup`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: incomingChatId,
            message_id: cb.message.message_id,
            reply_markup: { inline_keyboard: [] }
          })
        }).catch(() => {
        });
      }
    }
    res.json({ ok: true });
  });
  app.get("/api/ff-player", async (req, res) => {
    const uid = String(req.query.uid || "").trim();
    if (!/^\d{5,15}$/.test(uid)) {
      res.status(400).json({ error: "Invalid UID" });
      return;
    }
    const targetUrl = "https://auraffxserverinfocheckerapi.onrender.com/api/player?uid=" + encodeURIComponent(uid);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2e4);
    try {
      const upstream = await fetch(targetUrl, {
        signal: controller.signal,
        headers: {
          Accept: "application/json",
          "User-Agent": "CrazyTopUp24/1.0"
        }
      });
      const text = await upstream.text();
      let parsed = null;
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = null;
      }
      if (!upstream.ok) {
        res.status(upstream.status).json(parsed && typeof parsed === "object" ? parsed : { error: "Upstream error" });
        return;
      }
      if (!parsed || typeof parsed !== "object") {
        res.status(502).json({ error: "Invalid upstream JSON" });
        return;
      }
      res.setHeader("Cache-Control", "no-store");
      res.json(parsed);
    } catch (err) {
      const aborted = err instanceof Error && err.name === "AbortError";
      res.status(aborted ? 504 : 502).json({
        error: aborted ? "Player API timeout" : "Failed to fetch player info"
      });
    } finally {
      clearTimeout(timer);
    }
  });
  const serveUpdatedZip = (_req, res) => {
    const candidates = [
      path.resolve(process.cwd(), "public", "crazy-topup-spin.zip"),
      path.resolve(process.cwd(), "dist", "crazy-topup-spin.zip")
    ];
    const zipPath = candidates.find((p) => fs.existsSync(p));
    if (!zipPath) {
      res.status(404).json({ error: "Zip bundle not found" });
      return;
    }
    res.setHeader("Cache-Control", "no-store");
    res.download(zipPath, "crazy-topup-spin.zip");
  };
  app.get("/crazy-topup-spin.zip", serveUpdatedZip);
  app.get("/api/download-zip", serveUpdatedZip);
  app.post("/api/admin/github-push", async (req, res) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const body = req.body || {};
    const token = String(body.token || process.env.GITHUB_TOKEN || "").trim();
    if (!token) {
      res.status(400).json({ error: "GitHub Personal Access Token \u09A6\u09BF\u09A8\u0964" });
      return;
    }
    let rawRepo = String(body.repo || "").trim();
    rawRepo = rawRepo.replace(/^https?:\/\/(www\.)?github\.com\//i, "").replace(/\.git$/i, "").replace(/^\/+|\/+$/g, "");
    const parts = rawRepo.split("/").filter(Boolean);
    if (parts.length < 2) {
      res.status(400).json({ error: "\u09B8\u09A0\u09BF\u0995 GitHub Repo \u09A6\u09BF\u09A8 (\u09AF\u09C7\u09AE\u09A8: username/repo)" });
      return;
    }
    const owner = parts[0];
    const repoName = parts[1];
    if (!/^[A-Za-z0-9_.-]+$/.test(owner) || !/^[A-Za-z0-9_.-]+$/.test(repoName) || owner === "." || owner === ".." || repoName === "." || repoName === "..") {
      res.status(400).json({ error: "Invalid GitHub owner or repository name." });
      return;
    }
    const branch = String(body.branch || "main").trim() || "main";
    if (!/^[A-Za-z0-9._/-]+$/.test(branch) || branch.includes("..") || branch.startsWith("/") || branch.endsWith("/")) {
      res.status(400).json({ error: "Invalid branch name." });
      return;
    }
    const commitMessage = String(body.commitMessage || "").trim().slice(0, 180) || "Deploy Crazy_top_up (24) project with full folder structure";
    const baseApi = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}`;
    const ghHeaders = {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "CrazyTopUp24-AdminDeployer",
      "Content-Type": "application/json"
    };
    const ghCall = async (subPath, method, payload) => {
      const resp = await fetch(`${baseApi}${subPath}`, {
        method,
        headers: ghHeaders,
        body: payload !== void 0 ? JSON.stringify(payload) : void 0
      });
      const data = await resp.json().catch(() => ({}));
      return { ok: resp.ok, status: resp.status, data };
    };
    try {
      const repoInfo = await ghCall("", "GET");
      if (!repoInfo.ok) {
        const msg = repoInfo.status === 401 ? "GitHub Token \u09AD\u09C1\u09B2 \u09AC\u09BE \u09AE\u09C7\u09DF\u09BE\u09A6 \u09B6\u09C7\u09B7 \u09B9\u09DF\u09C7\u099B\u09C7\u0964" : repoInfo.status === 404 ? `Repository (${owner}/${repoName}) \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF \u09AC\u09BE \u099F\u09CB\u0995\u09C7\u09A8\u09C7 \u0985\u09CD\u09AF\u09BE\u0995\u09CD\u09B8\u09C7\u09B8 \u09A8\u09C7\u0987\u0964` : String(repoInfo.data?.message || `GitHub error (${repoInfo.status})`);
        res.status(repoInfo.status >= 400 && repoInfo.status < 500 ? repoInfo.status : 502).json({ error: msg });
        return;
      }
      const defaultBranch = String(repoInfo.data?.default_branch || "main");
      const encodedBranch = branch.split("/").map(encodeURIComponent).join("/");
      let parentSha = null;
      let branchExists = false;
      const refCheck = await ghCall(`/git/ref/heads/${encodedBranch}`, "GET");
      if (refCheck.ok && refCheck.data?.object?.sha) {
        parentSha = refCheck.data.object.sha;
        branchExists = true;
      } else {
        if (branch !== defaultBranch) {
          const encDef = defaultBranch.split("/").map(encodeURIComponent).join("/");
          const defRef = await ghCall(`/git/ref/heads/${encDef}`, "GET");
          if (defRef.ok && defRef.data?.object?.sha) {
            parentSha = defRef.data.object.sha;
          }
        }
        if (!parentSha) {
          const initRes = await ghCall("/contents/README.md", "PUT", {
            message: "Initialize repository",
            content: Buffer.from(`# ${repoName}
`).toString("base64"),
            branch
          });
          if (!initRes.ok) {
            const initMsg = String(
              initRes.data?.message || "Failed to initialize empty repository."
            );
            res.status(400).json({ error: `GitHub repo init failed: ${initMsg}` });
            return;
          }
          const initCommitSha = initRes.data?.commit?.sha || null;
          parentSha = initCommitSha;
          branchExists = true;
        }
      }
      const rootDir = process.cwd();
      const excludeDirs = /* @__PURE__ */ new Set(["node_modules", "dist", "dev-dist", ".git", ".aistudio"]);
      const excludeFiles = /* @__PURE__ */ new Set([
        ".env",
        ".env.local",
        "crazy-topup-spin.zip",
        "crazy-topup-spin.zip.tmp"
      ]);
      const collectedFiles = [];
      const walkProject = (dir) => {
        const entries = fs.readdirSync(dir, { withFileTypes: true });
        for (const entry of entries) {
          const full = path.join(dir, entry.name);
          const rel = path.relative(rootDir, full).replace(/\\/g, "/");
          if (entry.isDirectory()) {
            if (excludeDirs.has(entry.name)) continue;
            if (rel === "data" || rel === "public/assets/aistudio") continue;
            walkProject(full);
          } else if (entry.isFile()) {
            if (excludeFiles.has(entry.name) || entry.name.startsWith(".env.") && entry.name !== ".env.example" || entry.name.endsWith(".log")) {
              continue;
            }
            collectedFiles.push({ relPath: rel, absPath: full });
          }
        }
      };
      walkProject(rootDir);
      if (collectedFiles.length === 0) {
        res.status(500).json({ error: "No project files found to push." });
        return;
      }
      const treeEntries = [];
      const hasServerJs = collectedFiles.some((f) => f.relPath === "server.js");
      if (!hasServerJs) {
        const shimRes = await ghCall("/git/blobs", "POST", {
          content: Buffer.from("import './server.ts';\n", "utf8").toString("base64"),
          encoding: "base64"
        });
        if (shimRes.ok && shimRes.data?.sha) {
          treeEntries.push({
            path: "server.js",
            mode: "100644",
            type: "blob",
            sha: shimRes.data.sha
          });
        }
      }
      const batchSize = 6;
      for (let i = 0; i < collectedFiles.length; i += batchSize) {
        const batch = collectedFiles.slice(i, i + batchSize);
        const batchResults = await Promise.all(
          batch.map(async (f) => {
            const buf = fs.readFileSync(f.absPath);
            const blobRes = await ghCall("/git/blobs", "POST", {
              content: buf.toString("base64"),
              encoding: "base64"
            });
            if (!blobRes.ok || !blobRes.data?.sha) {
              throw new Error(
                String(blobRes.data?.message || `Blob upload failed for ${f.relPath}`)
              );
            }
            return {
              path: f.relPath,
              mode: "100644",
              type: "blob",
              sha: blobRes.data.sha
            };
          })
        );
        treeEntries.push(...batchResults);
      }
      const treeRes = await ghCall("/git/trees", "POST", { tree: treeEntries });
      if (!treeRes.ok || !treeRes.data?.sha) {
        res.status(502).json({
          error: String(treeRes.data?.message || "Failed to create Git tree")
        });
        return;
      }
      const commitRes = await ghCall("/git/commits", "POST", {
        message: commitMessage,
        tree: treeRes.data.sha,
        parents: parentSha ? [parentSha] : []
      });
      if (!commitRes.ok || !commitRes.data?.sha) {
        res.status(502).json({
          error: String(commitRes.data?.message || "Failed to create Git commit")
        });
        return;
      }
      const commitSha = commitRes.data.sha;
      const refUpdate = branchExists ? await ghCall(`/git/refs/heads/${encodedBranch}`, "PATCH", { sha: commitSha, force: true }) : await ghCall("/git/refs", "POST", { ref: `refs/heads/${branch}`, sha: commitSha });
      if (!refUpdate.ok) {
        res.status(502).json({
          error: String(refUpdate.data?.message || "Failed to update branch ref")
        });
        return;
      }
      res.json({
        ok: true,
        repo: `${owner}/${repoName}`,
        branch,
        filesCount: treeEntries.length,
        commitSha,
        repoUrl: `https://github.com/${owner}/${repoName}/tree/${encodeURIComponent(branch)}`
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : "GitHub push failed"
      });
    }
  });
  const hasValidImageMagic = (buf) => {
    if (buf.length < 12) return false;
    const isPng = buf[0] === 137 && buf[1] === 80 && buf[2] === 78 && buf[3] === 71;
    const isJpg = buf[0] === 255 && buf[1] === 216 && buf[2] === 255;
    const isWebp = buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP";
    return isPng || isJpg || isWebp;
  };
  app.post("/api/admin/upload-image", (req, res) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const { dataUrl, filename } = req.body || {};
    const raw = String(dataUrl || "").trim();
    const match = raw.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=\s]+)$/i);
    if (!match) {
      res.status(400).json({ error: "Invalid image format. Allowed: PNG, JPG, WEBP." });
      return;
    }
    const extRaw = match[1].toLowerCase();
    const ext = extRaw === "jpeg" ? "jpg" : extRaw;
    const base64Clean = match[2].replace(/\s+/g, "");
    const buf = Buffer.from(base64Clean, "base64");
    if (buf.length < 32 || buf.length > 4 * 1024 * 1024 || !hasValidImageMagic(buf)) {
      res.status(400).json({ error: "Valid PNG/JPG/WEBP image under 4 MB required." });
      return;
    }
    const rawStem = String(filename || "upload").replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 36) || "img";
    const outName = `${rawStem}-${Date.now().toString(36)}.${ext}`;
    const targetPath = path.resolve(uploadsDir, outName);
    if (!targetPath.startsWith(uploadsDir + path.sep)) {
      res.status(400).json({ error: "Invalid filename" });
      return;
    }
    fs.writeFileSync(targetPath, buf);
    const publicUrl = `/uploads/${outName}`;
    logActivity(db, "Image Uploaded", `Saved ${publicUrl} (${Math.round(buf.length / 1024)} KB)`, "info", "Admin");
    saveDb(db);
    res.json({ ok: true, url: publicUrl, sizeKb: Math.round(buf.length / 1024) });
  });
  app.post("/api/admin/github-pull-images", async (req, res) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const body = req.body || {};
    let rawRepo = String(body.repo || "").trim();
    rawRepo = rawRepo.replace(/^https?:\/\/(www\.)?github\.com\//i, "").replace(/\.git$/i, "").replace(/^\/+|\/+$/g, "");
    const parts = rawRepo.split("/").filter(Boolean);
    if (parts.length < 2) {
      res.status(400).json({ error: "\u09B8\u09A0\u09BF\u0995 GitHub Repo \u09A6\u09BF\u09A8 (\u09AF\u09C7\u09AE\u09A8: username/repo)" });
      return;
    }
    const owner = parts[0];
    const repoName = parts[1];
    if (!/^[A-Za-z0-9_.-]+$/.test(owner) || !/^[A-Za-z0-9_.-]+$/.test(repoName) || owner === "." || owner === ".." || repoName === "." || repoName === "..") {
      res.status(400).json({ error: "Invalid GitHub owner or repository name." });
      return;
    }
    const branch = String(body.branch || "main").trim() || "main";
    if (!/^[A-Za-z0-9._/-]+$/.test(branch) || branch.includes("..")) {
      res.status(400).json({ error: "Invalid branch name." });
      return;
    }
    const token = String(body.token || process.env.GITHUB_TOKEN || "").trim();
    const ghHeaders = {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "CrazyTopUp24-AdminImporter"
    };
    if (token) ghHeaders.Authorization = `Bearer ${token}`;
    const encodedBranch = branch.split("/").map(encodeURIComponent).join("/");
    const baseApi = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}`;
    try {
      const treeResp = await fetch(`${baseApi}/git/trees/${encodedBranch}?recursive=1`, {
        headers: ghHeaders
      });
      const treeJson = await treeResp.json().catch(() => ({}));
      if (!treeResp.ok || !Array.isArray(treeJson.tree)) {
        res.status(treeResp.status >= 400 && treeResp.status < 500 ? treeResp.status : 502).json({
          error: treeJson.message || `GitHub repo tree loaded failed (HTTP ${treeResp.status}).`
        });
        return;
      }
      const imageItems = treeJson.tree.filter((it) => {
        if (it.type !== "blob" || !it.path || !it.sha) return false;
        if (it.size && it.size > 4.5 * 1024 * 1024) return false;
        if (it.path.startsWith("src/assets/") || it.path.includes("pwa-") || it.path.includes("apple-touch-icon")) return false;
        return /\.(jpg|jpeg|png|webp)$/i.test(it.path);
      }).slice(0, 25);
      if (imageItems.length === 0) {
        res.status(404).json({ error: "\u098F\u0987 GitHub \u09B0\u09BF\u09AA\u09CB\u09A4\u09C7 \u0995\u09CB\u09A8\u09CB \u0995\u09BE\u09B8\u09CD\u099F\u09AE \u09AC\u09CD\u09AF\u09BE\u09A8\u09BE\u09B0 \u09AC\u09BE \u0995\u09BE\u09B0\u09CD\u09A1\u09C7\u09B0 \u099B\u09AC\u09BF \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
        return;
      }
      const importedMap = {};
      for (const item of imageItems) {
        const bName = path.basename(item.path);
        const safeOut = bName.toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
        if (!safeOut || safeOut.startsWith(".")) continue;
        const target = path.resolve(uploadsDir, safeOut);
        if (!target.startsWith(uploadsDir + path.sep)) continue;
        const blobResp = await fetch(`${baseApi}/git/blobs/${encodeURIComponent(item.sha)}`, {
          headers: ghHeaders
        });
        const blobData = await blobResp.json().catch(() => ({}));
        if (blobResp.ok && blobData.encoding === "base64" && blobData.content) {
          const buf = Buffer.from(blobData.content.replace(/\s+/g, ""), "base64");
          if (!hasValidImageMagic(buf)) continue;
          fs.writeFileSync(target, buf);
          importedMap[bName.toLowerCase()] = `/uploads/${safeOut}`;
        }
      }
      const ss = db.config.siteSettings || { ...DEFAULT_SITE_SETTINGS };
      const matchImported = (curUrl) => {
        const key = path.basename(String(curUrl || "").trim()).toLowerCase();
        return key && importedMap[key] ? importedMap[key] : void 0;
      };
      if (importedMap["main logo.jpg"] || importedMap["main-logo.jpg"] || matchImported(ss.logoUrl)) {
        ss.logoUrl = matchImported(ss.logoUrl) || importedMap["main logo.jpg"] || importedMap["main-logo.jpg"] || ss.logoUrl;
      }
      if (importedMap["notification.jpg"] || matchImported(ss.popupImageUrl)) {
        ss.popupImageUrl = matchImported(ss.popupImageUrl) || importedMap["notification.jpg"] || ss.popupImageUrl;
      }
      if (Array.isArray(ss.heroBanners)) {
        ss.heroBanners = ss.heroBanners.map((hb) => ({
          ...hb,
          imageUrl: matchImported(hb.imageUrl) || hb.imageUrl
        }));
      }
      if (Array.isArray(ss.productCards)) {
        ss.productCards = ss.productCards.map((pc) => ({
          ...pc,
          imageUrl: matchImported(pc.imageUrl) || pc.imageUrl
        }));
      }
      db.config.siteSettings = ss;
      const importedCount = Object.keys(importedMap).length;
      logActivity(
        db,
        "GitHub Images Imported",
        `Imported ${importedCount} image(s) from ${owner}/${repoName}`,
        "success",
        "Admin"
      );
      saveDb(db);
      res.json({
        ok: true,
        importedCount,
        files: Object.values(importedMap)
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : "GitHub image import failed"
      });
    }
  });
  app.get("/.well-known/assetlinks.json", (_req, res) => {
    const rawJson = String(process.env.TWA_ASSETLINKS_JSON || "").trim();
    if (rawJson) {
      try {
        const parsed = JSON.parse(rawJson);
        res.setHeader("Cache-Control", "no-cache");
        res.json(parsed);
        return;
      } catch {
      }
    }
    const pkg = String(process.env.ANDROID_PACKAGE_NAME || "com.crazytopup24.app").trim();
    const fps = String(process.env.ANDROID_SHA256 || "").split(",").map((s) => s.trim()).filter(Boolean);
    res.setHeader("Cache-Control", "no-cache");
    if (fps.length === 0) {
      res.json([]);
      return;
    }
    res.json([
      {
        relation: ["delegate_permission/common.handle_all_urls"],
        target: {
          namespace: "android_app",
          package_name: pkg,
          sha256_cert_fingerprints: fps
        }
      }
    ]);
  });
  const distDir = path.resolve(process.cwd(), "dist");
  const distIndex = path.join(distDir, "index.html");
  const shouldUseVite = process.env.NODE_ENV !== "production" || !fs.existsSync(distIndex);
  if (shouldUseVite) {
    if (process.env.NODE_ENV === "production" && !fs.existsSync(distIndex)) {
      console.warn("dist/index.html not found in production; falling back to Vite SSR/middleware.");
    }
    const hmrDisabled = process.env.DISABLE_HMR === "true" || process.env.NODE_ENV === "production";
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : void 0,
        ws: hmrDisabled ? false : void 0,
        watch: hmrDisabled ? null : void 0
      },
      appType: "spa"
    });
    if (hmrDisabled) {
      app.use((req, res, next) => {
        if (req.url && req.url.split("?")[0] === "/@vite/client") {
          const origEnd = res.end.bind(res);
          const chunks = [];
          const origWrite = res.write.bind(res);
          res.write = ((chunk, ...args) => {
            if (chunk != null) {
              chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
            }
            return true;
          });
          res.end = ((chunk, ...args) => {
            if (chunk != null && typeof chunk !== "function") {
              chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
            }
            let code = Buffer.concat(chunks).toString("utf8");
            code = code.replace(
              "transport.connect(createHMRHandler(handleMessage));",
              "/* HMR transport disabled via DISABLE_HMR */"
            );
            code = code.replace(
              'else throw new SendBeforeConnectError("send was called before connect");',
              "else return;"
            );
            code = code.replace(
              'else throw new SendBeforeConnectError("invoke was called before connect");',
              "else return;"
            );
            res.removeHeader("Content-Length");
            res.write = origWrite;
            const cb = typeof chunk === "function" ? chunk : typeof args[0] === "function" ? args[0] : typeof args[1] === "function" ? args[1] : void 0;
            return cb ? origEnd(code, cb) : origEnd(code);
          });
        }
        next();
      });
    }
    app.use(vite.middlewares);
  } else {
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith("index.html") || filePath.endsWith("sw.js")) {
            res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
          }
        }
      })
    );
    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api/")) return next();
      res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      res.sendFile(distIndex);
    });
  }
  const PORT = Number(process.env.PORT || 3e3);
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Crazy_top_up (24) running on http://0.0.0.0:${PORT}`);
  });
  setInterval(() => {
    void processAutoOrderQueue(db, false).catch(() => {
    });
  }, 25e3);
}
startServer().catch((err) => {
  console.error("Server boot error:", err);
  process.exit(1);
});
