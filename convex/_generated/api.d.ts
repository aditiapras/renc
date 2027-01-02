/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as accountingPeriods from "../accountingPeriods.js";
import type * as assetUsages from "../assetUsages.js";
import type * as assets from "../assets.js";
import type * as bankStatementLines from "../bankStatementLines.js";
import type * as cashAccounts from "../cashAccounts.js";
import type * as cashTransactions from "../cashTransactions.js";
import type * as costCategories from "../costCategories.js";
import type * as customerDeposits from "../customerDeposits.js";
import type * as customerInvoices from "../customerInvoices.js";
import type * as customers from "../customers.js";
import type * as depreciation from "../depreciation.js";
import type * as derive from "../derive.js";
import type * as dividends from "../dividends.js";
import type * as eventActions from "../eventActions.js";
import type * as events from "../events.js";
import type * as financeOps from "../financeOps.js";
import type * as itemCategories from "../itemCategories.js";
import type * as journalEntries from "../journalEntries.js";
import type * as ledgerAccounts from "../ledgerAccounts.js";
import type * as lib_coa from "../lib/coa.js";
import type * as lib_common from "../lib/common.js";
import type * as lib_costing from "../lib/costing.js";
import type * as lib_derive from "../lib/derive.js";
import type * as lib_deriveSync from "../lib/deriveSync.js";
import type * as lib_dividend from "../lib/dividend.js";
import type * as lib_eventCosting from "../lib/eventCosting.js";
import type * as lib_finance from "../lib/finance.js";
import type * as lib_recovery from "../lib/recovery.js";
import type * as locations from "../locations.js";
import type * as maintenanceJobs from "../maintenanceJobs.js";
import type * as purchaseOrders from "../purchaseOrders.js";
import type * as receipts from "../receipts.js";
import type * as recoveryTargets from "../recoveryTargets.js";
import type * as rentalOrders from "../rentalOrders.js";
import type * as settings from "../settings.js";
import type * as units from "../units.js";
import type * as vendorBills from "../vendorBills.js";
import type * as vendorDeposits from "../vendorDeposits.js";
import type * as vendors from "../vendors.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  accountingPeriods: typeof accountingPeriods;
  assetUsages: typeof assetUsages;
  assets: typeof assets;
  bankStatementLines: typeof bankStatementLines;
  cashAccounts: typeof cashAccounts;
  cashTransactions: typeof cashTransactions;
  costCategories: typeof costCategories;
  customerDeposits: typeof customerDeposits;
  customerInvoices: typeof customerInvoices;
  customers: typeof customers;
  depreciation: typeof depreciation;
  derive: typeof derive;
  dividends: typeof dividends;
  eventActions: typeof eventActions;
  events: typeof events;
  financeOps: typeof financeOps;
  itemCategories: typeof itemCategories;
  journalEntries: typeof journalEntries;
  ledgerAccounts: typeof ledgerAccounts;
  "lib/coa": typeof lib_coa;
  "lib/common": typeof lib_common;
  "lib/costing": typeof lib_costing;
  "lib/derive": typeof lib_derive;
  "lib/deriveSync": typeof lib_deriveSync;
  "lib/dividend": typeof lib_dividend;
  "lib/eventCosting": typeof lib_eventCosting;
  "lib/finance": typeof lib_finance;
  "lib/recovery": typeof lib_recovery;
  locations: typeof locations;
  maintenanceJobs: typeof maintenanceJobs;
  purchaseOrders: typeof purchaseOrders;
  receipts: typeof receipts;
  recoveryTargets: typeof recoveryTargets;
  rentalOrders: typeof rentalOrders;
  settings: typeof settings;
  units: typeof units;
  vendorBills: typeof vendorBills;
  vendorDeposits: typeof vendorDeposits;
  vendors: typeof vendors;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
