"use client"

import { useTranslations } from "next-intl"

export function normalizeStatusKey(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, "_")
}

export function useStatusLabel() {
  const t = useTranslations("common.status")
  return (status: string) => {
    const key = normalizeStatusKey(status)
    return t.has(key) ? t(key) : status
  }
}

export function useEventTypeLabel() {
  const t = useTranslations("common.eventType")
  return (type: string) => (t.has(type) ? t(type) : type)
}

export function useTxTypeLabel() {
  const t = useTranslations("common.txType")
  return (type: string) => (t.has(type) ? t(type) : type)
}

export function useVendorCategoryLabel() {
  const t = useTranslations("common.vendorCategory")
  return (category: string) => (t.has(category) ? t(category) : category)
}

export function usePoTypeLabel() {
  const t = useTranslations("common.poType")
  return (type: string) => (t.has(type) ? t(type) : type)
}

export function useConditionLabel() {
  const t = useTranslations("common.condition")
  return (condition: string) => (t.has(condition) ? t(condition) : condition)
}

export function useJournalSourceLabel() {
  const t = useTranslations("common.journalSource")
  return (source: string) => (t.has(source) ? t(source) : source)
}

export function useAssetClassLabel() {
  const t = useTranslations("common.assetClass")
  return (value: string) => (t.has(value) ? t(value) : value)
}

export function useAssetTrackingLabel() {
  const t = useTranslations("common.assetTracking")
  return (value: string) => (t.has(value) ? t(value) : value)
}

export function useUserRoleLabel() {
  const t = useTranslations("common.userRole")
  return (role: string) => (t.has(role) ? t(role) : role)
}

export function useCostGroupLabel() {
  const t = useTranslations("common.costGroup")
  return (group: string) => (t.has(group) ? t(group) : group)
}

export function useLocationTypeLabel() {
  const t = useTranslations("common.locationType")
  return (type: string) => (t.has(type) ? t(type) : type)
}

export function useLedgerAccountTypeLabel() {
  const t = useTranslations("common.ledgerAccountType")
  return (type: string) => (t.has(type) ? t(type) : type)
}

export function useNormalBalanceLabel() {
  const t = useTranslations("common.normalBalance")
  return (balance: string) => (t.has(balance) ? t(balance) : balance)
}
