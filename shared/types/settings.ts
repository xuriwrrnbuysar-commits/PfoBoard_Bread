export interface PayoutAccount {
  bankName: string
  accountNumber: string
  accountName: string
  updatedAt: string
}

export interface AccountSettings {
  email: string
  notifyMessages: boolean
  notifyUpdates: boolean
  notifyNews: boolean
}

export interface AccountSettingsResponse {
  settings: AccountSettings
  payoutAccount: PayoutAccount | null
}

export const THAI_BANK_SUGGESTIONS = [
  'ธนาคารกสิกรไทย',
  'ธนาคารไทยพาณิชย์',
  'ธนาคารกรุงเทพ',
  'ธนาคารกรุงไทย',
  'ธนาคารกรุงศรีอยุธยา',
  'ธนาคารทหารไทยธนชาต',
  'ธนาคารออมสิน',
  'ธนาคารเพื่อการเกษตรและสหกรณ์การเกษตร',
  'ธนาคารอาคารสงเคราะห์',
] as const
