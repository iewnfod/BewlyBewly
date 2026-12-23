import { computed, ref } from 'vue'
import { storage } from 'webextension-polyfill'

import type { BubbleSitesStorage } from '~/logic'
import { bubbleSites } from '~/logic'
import type { TribeeDynAllResult } from '~/models/bubble/bubble'
import api from '~/utils/api'
import { getBubbleIdFromUrl, resolveJoinedBubbles } from '~/utils/bubble'

const STORAGE_KEY = 'bubbleSites'

// Shared by every caller, so that only one request is in flight at a time
const isLoading = ref(false)

/**
 * The state of the bubbles (小站) the current user has joined
 */
export function useBubbleSites() {
  const sites = computed(() => bubbleSites.value.sites)
  // The API only works with the id of a joined bubble, see `refresh`
  const hasSeed = computed(() => pickSeedId() !== null)

  return { sites, isLoading, hasSeed, refresh }
}

/**
 * Make the list available on every other page once a bubble page has been visited.
 * The bubble API needs the id of a joined bubble to start with, and a bubble page is the
 * only place to get one, so the list is fetched when no such id is cached yet. With a
 * cached id there is nothing to do, as opening the popup refreshes the list.
 */
export async function preloadBubbles() {
  if (!getBubbleIdFromUrl())
    return

  await loadLatest()
  if (bubbleSites.value.seedId || bubbleSites.value.sites[0]?.id)
    return

  await refresh()
}

/**
 * Fetch the joined bubbles again and cache them. Nothing is requested when
 * there is no joined bubble id to start with.
 */
async function refresh() {
  await loadLatest()
  const seedId = pickSeedId()
  if (!seedId || isLoading.value)
    return

  isLoading.value = true
  try {
    const res: TribeeDynAllResult = await api.bubble.getBubbleDynAll({ tribee_id: seedId })
    bubbleSites.value.sites = resolveJoinedBubbles(bubbleSites.value.sites, res, seedId)
    // Keep a joined bubble as the seed, so that the list can be refreshed on any page later
    if (res.data?.base_info?.is_joined)
      bubbleSites.value.seedId = seedId
    else if (bubbleSites.value.seedId === seedId)
      bubbleSites.value.seedId = bubbleSites.value.sites[0]?.id ?? null
  }
  catch (error) {
    console.error(error)
  }
  finally {
    isLoading.value = false
  }
}

// The cache is only read when the page loads, and other pages do not notify this one
// about their changes, so read it again before every request
async function loadLatest() {
  try {
    const raw = (await storage.local.get(STORAGE_KEY))[STORAGE_KEY]
    if (typeof raw !== 'string')
      return

    const latest = JSON.parse(raw) as Partial<BubbleSitesStorage> | null
    if (!latest || typeof latest !== 'object')
      return

    const next: BubbleSitesStorage = {
      sites: Array.isArray(latest.sites) ? latest.sites : [],
      seedId: latest.seedId ?? null,
    }
    if (JSON.stringify(next) !== JSON.stringify(bubbleSites.value))
      bubbleSites.value = next
  }
  catch (error) {
    console.error(error)
  }
}

// The bubble of the current page comes first, as the user may have just joined or left it
function pickSeedId(): string | null {
  return getBubbleIdFromUrl() || bubbleSites.value.seedId || bubbleSites.value.sites[0]?.id || null
}
