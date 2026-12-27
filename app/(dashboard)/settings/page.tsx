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

export default function Page() {
  return (
    <TabbedPage
      title="Settings"
      description="Business profile, active policies, users and roles, accounts and chart of accounts, master data, and audit trail."
      defaultTab="general"
      tabs={[
        {
          value: "general",
          label: "General & Policies",
          content: <SettingsGeneralSection />,
          action: (
            <div className="flex items-center gap-2">
              <ResetDataButton />
              <BusinessSettingsSheet
                trigger={
                  <SectionAction icon={Save}>Save Policies</SectionAction>
                }
              />
            </div>
          ),
        },
        {
          value: "users",
          label: "Users & Roles",
          content: <SettingsUsersSection />,
          action: (
            <UserFormDialog
              trigger={
                <SectionAction icon={UserPlus}>
                  Add User
                </SectionAction>
              }
            />
          ),
        },
        {
          value: "accounts",
          label: "Accounts & Ledger",
          content: <SettingsAccountsSection />,
          action: (
            <AccountFormDialog
              trigger={<SectionAction icon={Plus}>Add Account</SectionAction>}
            />
          ),
        },
        {
          value: "master",
          label: "Master Data",
          content: <SettingsMasterSection />,
          action: (
            <MasterDataSheet
              trigger={
                <SectionAction icon={Plus}>
                  Add Master Data
                </SectionAction>
              }
            />
          ),
        },
        {
          value: "audit",
          label: "Audit Trail",
          content: <SettingsAuditSection />,
          action: (
            <SectionAction icon={Download}>
              Export Audit Trail
            </SectionAction>
          ),
        },
      ]}
    />
  )
}
