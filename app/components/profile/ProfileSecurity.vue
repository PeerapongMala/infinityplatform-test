<script setup lang="ts">
interface SecurityOption {
  id: string
  label: string
  enabled: boolean
}

interface Props {
  options?: SecurityOption[]
}

const props = withDefaults(defineProps<Props>(), {
  options: () => [
    { id: 'smsNotifications', label: 'SMS Notifications', enabled: true },
    { id: 'twoFactorAuth', label: 'Two-Factor Authentication', enabled: false },
  ],
})

const emit = defineEmits<{
  (e: 'toggle', id: string, value: boolean): void
}>()

const router = useRouter()

const toggleOption = (option: SecurityOption) => {
  if (option.id === 'twoFactorAuth') {
    router.push('/profile/two-factor-authentication')
    return
  }
  emit('toggle', option.id, !option.enabled)
}
</script>

<template>
  <div>
    <!-- Header -->
    <div class="flex items-center gap-2 mb-4">
      <h3 class="text-lg font-medium text-cnx-white tracking-wide">
        SECURITY
      </h3>
      <div class="w-1 h-4 bg-cnx-primary-light rounded-full" />
    </div>

    <!-- Content -->
    <div>
      <div class="flex flex-col gap-6">
        <div
          v-for="option in options"
          :key="option.id"
          class="flex items-center justify-between"
        >
          <span class="text-base text-cnx-white font-medium">
            {{ option.label }}
          </span>

          <!-- Toggle Switch -->
          <button
            :class="[
              'relative w-12 h-6 rounded-full transition-colors duration-200',
              option.enabled
                ? 'bg-cnx-teal'
                : 'bg-cnx-gray'
            ]"
            @click="toggleOption(option)"
          >
            <div
              :class="[
                'absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all duration-200',
                option.enabled
                  ? 'left-6'
                  : 'left-0.5'
              ]"
            />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
