import { getTranslations } from "next-intl/server"
import { Download, Plus, Save, UserPlus } from "lucide-react"

import {
  SettingsAccountsSection,
  SettingsAuditSection,
  SettingsGeneralSection,
  SettingsMasterSection,
  SettingsUsersSection,
} from "@/components/settings/settings-sections"
import { SectionAction } from "@/components/common/section-header"
import {
  AccountFormDialog,
  BusinessSettingsSheet,
  MasterDataSheet,
  UserFormDialog,
} from "@/components/forms/forms"
import { TabbedPage } from "@/components/common/tabbed-page"
import { ResetDataButton } from "@/components/settings/reset-data-button"
import { AuditTrailExportButton } from "@/components/settings/audit-export-button"
import {
  DividendPolicySheet,
  SettingsDividendSection,
} from "@/components/settings/dividend-policy-section"

export default async function Page() {
  const t = await getTranslations("settings.page")
  return (
    <TabbedPage
      title={t("title")}
      description={t("description")}
      defaultTab="general"
      tabs={[
        {
          value: "general",
          label: t("tabs.general"),
          content: <SettingsGeneralSection />,
          action: (
            <div className="flex items-center gap-2">
              <ResetDataButton />
              <BusinessSettingsSheet
                trigger={
                  <SectionAction icon={Save}>{t("actions.savePolicies")}</SectionAction>
                }
              />
            </div>
          ),
        },
        {
          value: "users",
          label: t("tabs.users"),
          content: <SettingsUsersSection />,
          action: (
            <UserFormDialog
              trigger={
                <SectionAction icon={UserPlus}>
                  {t("actions.addUser")}
                </SectionAction>
              }
            />
          ),
        },
        {
          value: "accounts",
          label: t("tabs.accounts"),
          content: <SettingsAccountsSection />,
          action: (
            <AccountFormDialog
              trigger={<SectionAction icon={Plus}>{t("actions.addAccount")}</SectionAction>}
            />
          ),
        },
        {
          value: "master",
          label: t("tabs.master"),
          content: <SettingsMasterSection />,
          action: (
            <MasterDataSheet
              trigger={
                <SectionAction icon={Plus}>
                  {t("actions.addMaster")}
                </SectionAction>
              }
            />
          ),
        },
        {
          value: "audit",
          label: t("tabs.audit"),
          content: <SettingsAuditSection />,
          action: <AuditTrailExportButton />,
        },
        {
          value: "dividends",
          label: t("tabs.dividends"),
          content: <SettingsDividendSection />,
          action: (
            <DividendPolicySheet
              trigger={
                <SectionAction icon={Save}>{t("actions.setDividendPolicy")}</SectionAction>
              }
            />
          ),
        },
      ]}
    />
  )
}
