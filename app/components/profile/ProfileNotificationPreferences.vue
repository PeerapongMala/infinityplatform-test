<script setup lang="ts">
import { Check } from 'lucide-vue-next'

const { t } = useI18n()

interface NotificationItem {
  id: string
  label: string
  enabled: boolean
}

interface Props {
  items: NotificationItem[]
}

const props = defineProps<Props>()
const emit = defineEmits<{ toggle: [items: NotificationItem[]] }>()

const localItems = ref(props.items.map(item => ({ ...item })))

watch(() => props.items, (newItems) => {
  localItems.value = newItems.map(item => ({ ...item }))
}, { deep: true, immediate: true })
</script>

<template>
  <div class="flex flex-col gap-4">
    <h3 class="text-base font-semibold text-white">{{ t('profile.notificationPreferences.heading') }}</h3>

    <div class="flex flex-col">
      <div
        v-for="(item, index) in localItems"
        :key="item.id"
        class="flex items-center justify-between py-3"
        :class="index < localItems.length - 1 ? 'border-b border-white/5' : ''"
      >
        <span class="text-sm text-white">{{ item.label }}</span>

        <!-- Read-only: show check status from API, not clickable -->
        <div
          class="flex size-6 shrink-0 items-center justify-center rounded-full"
          :class="item.enabled
            ? 'bg-cnx-teal'
            : 'border border-white/30 bg-transparent'"
        >
          <Check v-if="item.enabled" class="size-3.5 text-white" :stroke-width="3" />
        </div>
      </div>
    </div>
  </div>
</template>
