export interface AccountSettings {
  email: string
  notifyMessages: boolean
  notifyUpdates: boolean
  notifyNews: boolean
}

export interface AccountSettingsResponse {
  settings: AccountSettings
}
