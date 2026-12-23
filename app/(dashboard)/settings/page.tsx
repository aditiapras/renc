import { Download } from "lucide-react"

import {
  SettingsAccountsSection,
  SettingsAuditSection,
  SettingsGeneralSection,
  SettingsMasterSection,
  SettingsUsersSection,
} from "@/components/settings/settings-sections"
import { PageActionButton } from "@/components/common/page-action"
import {
  AccountFormDialog,
  BusinessSettingsSheet,
  MasterDataSheet,
  UserFormDialog,
} from "@/components/forms/forms"
import { TabbedPage } from "@/components/common/tabbed-page"

export default function Page() {
  return (
    <TabbedPage
      title="Pengaturan"
      description="Profil bisnis, kebijakan aktif, pengguna & peran, rekening & bagan akun, master data, dan jejak audit."
      defaultTab="general"
      tabs={[
        {
          value: "general",
          label: "Umum & Kebijakan",
          content: <SettingsGeneralSection />,
          action: <BusinessSettingsSheet />,
        },
        {
          value: "users",
          label: "Pengguna & Peran",
          content: <SettingsUsersSection />,
          action: <UserFormDialog />,
        },
        {
          value: "accounts",
          label: "Rekening & Akun",
          content: <SettingsAccountsSection />,
          action: <AccountFormDialog />,
        },
        {
          value: "master",
          label: "Master Data",
          content: <SettingsMasterSection />,
          action: <MasterDataSheet />,
        },
        {
          value: "audit",
          label: "Jejak Audit",
          content: <SettingsAuditSection />,
          action: (
            <PageActionButton icon={Download}>
              Ekspor Jejak Audit
            </PageActionButton>
          ),
        },
      ]}
    />
  )
}
