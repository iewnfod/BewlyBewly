import type { APIMAP } from '../../utils'
import { AHS } from '../../utils'

const API_BUBBLE = {
  // Undocumented API. It returns the home page info of a bubble (小站).
  // In data.navigation.nav_entries, the entry whose navigation_type is 1 ("我的小站") carries every
  // bubble the current user has joined, so any joined bubble id works as tribee_id.
  getBubbleDynAll: {
    url: 'https://api.bilibili.com/x/tribee/v1/dyn/all',
    _fetch: {
      method: 'get',
    },
    params: {
      tribee_id: '',
      page_size: 1,
      page_num: 1,
    },
    afterHandle: AHS.J_D,
  },
} satisfies APIMAP

export default API_BUBBLE
