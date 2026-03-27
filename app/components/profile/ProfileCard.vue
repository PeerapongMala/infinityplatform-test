<script setup lang="ts">
import iconCheckCircle from '~/assets/images/icon-check-circle.svg'
import iconHourglass from '~/assets/images/icon-hourglass.svg'

interface ProfileStatus {
  label: string
  value: string
  approved: boolean
}

interface Props {
  firstName?: string
  lastName?: string
  clientId?: string
  avatarUrl?: string
  statuses?: ProfileStatus[]
}

const props = withDefaults(defineProps<Props>(), {
  firstName: '',
  lastName: '',
  clientId: '',
  avatarUrl: '',
  statuses: () => [],
})

const fullName = computed(() => `${props.firstName} ${props.lastName}`)
</script>

<template>
  <div
    class="w-full rounded-2xl border border-white/10 px-4 py-3 md:px-6 md:py-4 bg-transparent"
  >
    <div class="flex items-center gap-3 md:gap-5">
      <!-- Avatar -->
      <div class="shrink-0">
        <div
          class="size-14 md:size-20 rounded-full bg-cnx-primary-dark/80 overflow-hidden flex items-center justify-center"
        >
          <img
            v-if="avatarUrl"
            :src="avatarUrl"
            :alt="fullName"
            class="w-full h-full object-cover"
          />
          <img
            v-else
            src="~/assets/images/default-avatar.png"
            alt="Default Avatar"
            class="w-9 h-11 md:w-12 md:h-14 object-contain opacity-80"
          />
        </div>
      </div>

      <!-- Info -->
      <div class="flex flex-col gap-1">
        <!-- Client ID -->
        <p class="text-xs text-cnx-gray-light">
          Client ID : <span class="text-cnx-teal font-medium">{{ clientId }}</span>
        </p>

        <!-- Name -->
        <h1 class="text-base md:text-xl font-semibold text-white leading-tight">
          {{ fullName }}
        </h1>

        <!-- Status row -->
        <div class="flex flex-wrap items-center gap-x-3 gap-y-1 mt-0.5">
          <template v-for="(status, index) in statuses" :key="index">
            <span v-if="index > 0" class="text-white/20 text-xs select-none">|</span>

            <span class="flex items-center gap-1 text-xs text-cnx-gray-light">
              {{ status.label }} :
              <span class="font-medium text-white/80">{{ status.value }}</span>
              <img
                :src="status.approved ? iconCheckCircle : iconHourglass"
                class="size-3.5"
                alt=""
              />
            </span>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>
