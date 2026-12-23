/** A bubble (小站) listed in the top bar bubble popup */
export interface BubbleSite {
  id: string
  title: string
  sub_title?: string
  face_url?: string
}

// The shape of a bubble in API responses, whose fields may be missing
export interface TribeeInfo {
  id?: string
  title?: string
  sub_title?: string
  face_url?: string
  jump_uri?: string
  bg_color?: { light?: string, dark?: string }
  summary?: string
}

export interface TribeeNavEntry {
  navigation_type?: number
  basic_info?: { title?: string, jump_uri?: string }
  // Only present on the entry whose navigation_type is 1 ("我的小站")
  joined_other_tribee?: { tribee_list?: TribeeInfo[] | null } | null
}

export interface TribeeBaseInfo {
  // Whether the current user has joined the requested bubble
  is_joined?: boolean
  tribee_info?: TribeeInfo
}

export interface TribeeDynAllData {
  base_info?: TribeeBaseInfo
  // null when the user is not logged in or has not joined any bubble
  navigation?: { nav_entries?: TribeeNavEntry[] | null } | null
}

export interface TribeeDynAllResult {
  code: number
  message: string
  ttl: number
  data?: TribeeDynAllData
}
