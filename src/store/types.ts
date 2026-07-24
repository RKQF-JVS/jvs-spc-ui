export interface LoginDomain {
  bgImg: string
  bgImgMobile: string
  defaultLocale: string
  defaultLogin: string
  domain: string
  icon: string
  kkfileUrl: string
  loginUrl: string
  logo: string
  multiTenantMode: boolean
  protocol: string
  systemName: string
  userInfoUrl: string
  version: string
}

export interface SystemInfo {
  systemName: string
  logo: string
  icon: string
}

export interface UserInfoState {
  userInfo: object
  tenantInfo: object
  access_token: string
  login_domain: LoginDomain
  system_info: SystemInfo
  refresh_token: string
  tenantId: string
  jti: string
  expires_in: string
  roles: Array<object>
  permissions: Array<string>
  switchTenant: boolean
  sessionV3: string
}
