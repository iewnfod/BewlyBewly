import type { BubbleSite, TribeeDynAllResult, TribeeInfo } from '~/models/bubble/bubble'

// The navigation_type of the "我的小站" entry, which carries every bubble the user has joined
const MY_BUBBLES_NAV_TYPE = 1

/**
 * Get the bubble (小站) id in the url of a bubble home or profile page
 * e.g. https://www.bilibili.com/bubble/home/{id}
 * @param url the url to check
 * @returns the bubble id, or null when the url has no bubble id
 */
export function getBubbleIdFromUrl(url: string = location.href): string | null {
  const match = url.match(/https?:\/\/(?:www\.)?bilibili\.com\/(?:bubble|tribee)\/(?:home|profile)\/(\d+)/)
  return match ? match[1] : null
}

/**
 * Get the url of the home page of a bubble (小站)
 * @param id the bubble id
 * @returns the url of the bubble home page
 */
export function getBubbleHomeUrl(id: string): string {
  return `https://www.bilibili.com/bubble/home/${id}`
}

/**
 * Resolve the bubbles (小站) the current user has joined from the response of
 * /x/tribee/v1/dyn/all
 * @param cached the cached bubble list
 * @param res the response of the bubble home page info
 * @param requestedId the bubble id used in the request
 * @returns the bubble list to cache
 */
export function resolveJoinedBubbles(cached: BubbleSite[], res: TribeeDynAllResult | undefined, requestedId: string): BubbleSite[] {
  if (!res || res.code !== 0 || !res.data)
    return cached

  const { base_info, navigation } = res.data
  const isJoined = base_info?.is_joined === true
  const list = navigation?.nav_entries
    ?.find(entry => entry.navigation_type === MY_BUBBLES_NAV_TYPE)
    ?.joined_other_tribee?.tribee_list
  const requested = toBubbleSite(base_info?.tribee_info, requestedId)

  let result: BubbleSite[]
  if (Array.isArray(list)) {
    // The list contains every bubble the user has joined, including the requested one
    result = uniqueBubbles(list.map(info => toBubbleSite(info)))
    if (isJoined && !result.some(site => site.id === requestedId))
      result.unshift(requested)
  }
  else if (isJoined) {
    // Without the entry, only the state of the requested bubble is known
    const index = cached.findIndex(site => site.id === requestedId)
    result = index === -1 ? [requested, ...cached] : cached.map(site => (site.id === requestedId ? requested : site))
  }
  else {
    result = cached
  }

  return isJoined ? result : result.filter(site => site.id !== requestedId)
}

function toBubbleSite(info: TribeeInfo | undefined, fallbackId = ''): BubbleSite {
  return {
    id: info?.id ?? fallbackId,
    title: info?.title ?? '',
    sub_title: info?.sub_title ?? '',
    face_url: info?.face_url ?? '',
  }
}

function uniqueBubbles(sites: BubbleSite[]): BubbleSite[] {
  const ids = new Set<string>()
  return sites.filter((site) => {
    if (ids.has(site.id))
      return false
    ids.add(site.id)
    return true
  })
}
