<script setup lang="ts">
import { ChevronRight } from 'lucide-vue-next'

interface BreadcrumbItem {
  label: string
  to?: string
}

interface Tab {
  id: string
  label: string
}

interface Props {
  title: string
  subtitle?: string
  breadcrumbs?: BreadcrumbItem[]
  tabs?: Tab[]
}

const props = withDefaults(defineProps<Props>(), {})

const activeTab = defineModel<string>('activeTab')

if (props.tabs && props.tabs.length > 0 && !activeTab.value) {
  activeTab.value = props.tabs[0]?.id
}
</script>

<template>
  <div>
    <!-- Breadcrumbs + Title + Subtitle -->
    <div class="flex flex-col gap-3 p-6">
      <!-- Breadcrumbs -->
      <nav v-if="breadcrumbs?.length" class="flex items-center gap-0.5">
        <template v-for="(crumb, index) in breadcrumbs" :key="index">
          <NuxtLink
            v-if="crumb.to && index < breadcrumbs.length - 1"
            :to="crumb.to"
            class="text-xs font-normal leading-4 text-[#707A8F] transition-colors hover:text-white/70"
          >
            {{ crumb.label }}
          </NuxtLink>
          <span
            v-else
            class="text-xs leading-4"
            :class="
              index === breadcrumbs.length - 1
                ? 'font-semibold text-[#606E80]'
                : 'font-normal text-[#707A8F]'
            "
          >
            {{ crumb.label }}
          </span>
          <ChevronRight
            v-if="index < breadcrumbs.length - 1"
            class="size-4 shrink-0 text-[#707A8F]"
            :stroke-width="1.5"
          />
        </template>
      </nav>

      <!-- Title + Subtitle -->
      <div class="flex flex-col gap-2">
        <h1 class="text-[28px] font-semibold leading-[34px] uppercase text-white">
          {{ title }}
        </h1>
        <p
          v-if="subtitle"
          class="text-sm font-normal leading-[18px] text-[#BDC2CB]"
        >
          {{ subtitle }}
        </p>
      </div>
    </div>

    <!-- Tabs Row -->
    <div v-if="tabs?.length" class="flex flex-wrap items-end justify-between gap-4 px-6 md:flex-nowrap md:gap-0">
      <!-- Tab buttons -->
      <div class="flex items-start gap-4">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          class="flex flex-col items-start gap-3"
          @click="activeTab = tab.id"
        >
          <span
            class="px-2 text-sm font-semibold uppercase leading-4"
            :class="
              activeTab === tab.id ? 'text-[#A3E5D9]' : 'text-[#F1F2F4]'
            "
          >
            {{ tab.label }}
          </span>
          <div
            class="h-1 w-full rounded-t-lg"
            :class="
              activeTab === tab.id ? 'bg-[#A3E5D9]' : 'bg-[#F1F2F4] opacity-0'
            "
          />
        </button>
      </div>

      <!-- Action slot (e.g. "Create Live Account" button) -->
      <slot name="tab-action" />
    </div>
  </div>
</template>
