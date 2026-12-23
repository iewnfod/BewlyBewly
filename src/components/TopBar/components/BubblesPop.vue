<script setup lang="ts">
import Empty from '~/components/Empty.vue'
import Loading from '~/components/Loading.vue'
import { useBubbleSites } from '~/composables/useBubbleSites'
import { getBubbleHomeUrl } from '~/utils/bubble'
import { removeHttpFromUrl } from '~/utils/main'

const { sites, isLoading, hasSeed, refresh } = useBubbleSites()

// Bubbles whose avatar failed to load, their first character is shown instead
const failedAvatars = reactive(new Set<string>())

onMounted(() => {
  // The cached list shows up at once, then it is replaced by the latest result
  refresh()
})
</script>

<template>
  <div
    style="backdrop-filter: var(--bew-filter-glass-1);"
    max-h="[min(400px,calc(100vh-100px))]" important-overflow-y-auto
    w="260px"
    bg="$bew-elevated"
    p="4"
    rounded="$bew-radius"
    shadow="[var(--bew-shadow-edge-glow-1),var(--bew-shadow-3)]"
    border="1 $bew-border-color"
  >
    <!-- loading -->
    <Loading v-if="isLoading && sites.length === 0" />

    <!-- empty -->
    <Empty
      v-else-if="sites.length === 0"
      p="t-6 b-2"
    >
      <span text="$bew-text-3 center">
        {{ $t(hasSeed ? 'topbar.bubbles_pop.empty' : 'topbar.bubbles_pop.empty_no_seed') }}
      </span>
    </Empty>

    <!-- bubbles -->
    <template v-else>
      <ALink
        v-for="site in sites"
        :key="site.id"
        :href="getBubbleHomeUrl(site.id)"
        type="topBar"
        flex="~ items-center gap-3"
        m="b-1 last:b-0" p="2"
        rounded="$bew-radius"
        bg="hover:$bew-fill-2"
        duration-300
      >
        <img
          v-if="site.face_url && !failedAvatars.has(site.id)"
          :src="removeHttpFromUrl(site.face_url)"
          :alt="site.title"
          w="36px" h="36px" flex-shrink-0
          rounded="1/2" bg="$bew-fill-2" object-cover
          @error="failedAvatars.add(site.id)"
        >
        <div
          v-else
          w="36px" h="36px" flex-shrink-0
          rounded="1/2" bg="$bew-fill-2" text="$bew-text-2"
          grid="~ place-items-center"
        >
          {{ site.title.charAt(0) }}
        </div>

        <div overflow-hidden>
          <div truncate>
            {{ site.title }}
          </div>
          <div v-if="site.sub_title" truncate text="$bew-text-2 sm">
            {{ site.sub_title }}
          </div>
        </div>
      </ALink>
    </template>
  </div>
</template>
