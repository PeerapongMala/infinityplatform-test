<script setup lang="ts">
import { Pencil } from 'lucide-vue-next'

const { allLanguages, fetchLanguages } = useLanguages()
fetchLanguages()

interface PersonalDetails {
  firstName: string
  lastName: string
  clientId: string
  dateOfBirth: string
  password: string
  email: string
  mobileNumber: string
  language: string
  country: string
}

interface Props {
  details?: PersonalDetails
  emailChangePending?: boolean
  mobileChangePending?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  details: () => ({
    firstName: '',
    lastName: '',
    clientId: '',
    dateOfBirth: '',
    password: '*************',
    email: '',
    mobileNumber: '',
    language: '',
    country: '',
  }),
  emailChangePending: false,
  mobileChangePending: false,
})

const emit = defineEmits<{
  (e: 'change-password'): void
  (e: 'change-email'): void
  (e: 'change-phone'): void
  (e: 'change-language'): void
}>()

type ChangeEvent = 'change-password' | 'change-email' | 'change-phone' | 'change-language'

interface Field {
  label: string
  value: string
  changeEvent?: ChangeEvent
}

interface Group {
  fields: Field[]
  dividerAfter?: boolean
}

const languageLabel = computed(() => {
  const lang = allLanguages.value.find(l => l.code === props.details.language?.toLowerCase())
  return lang?.name || props.details.language || ''
})

const groups = computed<Group[]>(() => [
  {
    fields: [
      { label: 'First Name', value: props.details.firstName },
      { label: 'Last Name', value: props.details.lastName },
      { label: 'Client ID', value: props.details.clientId },
      { label: 'Date of Birth', value: props.details.dateOfBirth },
    ],
    dividerAfter: true,
  },
  {
    fields: [
      { label: 'Password', value: props.details.password, changeEvent: 'change-password' },
      { label: 'Email Address', value: props.details.email, changeEvent: 'change-email' },
      { label: 'Mobile Number', value: props.details.mobileNumber, changeEvent: 'change-phone' },
    ],
    dividerAfter: true,
  },
  {
    fields: [
      { label: 'Communication Language', value: languageLabel.value, changeEvent: 'change-language' },
      { label: 'Country of Residence', value: props.details.country },
    ],
    dividerAfter: true,
  },
])
</script>

<template>
  <div class="flex flex-col gap-4">
    <!-- Title -->
    <h3 class="text-base font-semibold text-white">Personal Details</h3>

    <!-- Field Groups -->
    <template v-for="(group, gi) in groups" :key="gi">
      <!-- Fields -->
      <div class="flex flex-col">
        <div
          v-for="(field, fi) in group.fields"
          :key="fi"
          class="flex items-center justify-between py-2.5"
        >
          <div class="flex w-full items-center gap-4">
            <span class="w-28 md:w-48 shrink-0 text-xs md:text-sm text-cnx-gray-light">{{ field.label }}</span>
            <span class="flex-1 text-xs md:text-sm font-medium text-white truncate">{{ field.value || '—' }}</span>
          </div>

          <!-- Email Address: show badge when pending, otherwise Change button -->
          <template v-if="field.changeEvent === 'change-email'">
            <span v-if="emailChangePending" class="ml-4 shrink-0 rounded-full bg-[#2196F3] px-3 py-0.5 text-xs font-medium text-white">
              Pending
            </span>
            <button
              v-else
              class="ml-4 shrink-0 flex items-center gap-1 text-xs font-medium text-cnx-teal hover:text-cnx-primary-light transition-colors"
              @click="emit(field.changeEvent!)"
            >
              <Pencil class="w-3 h-3" />
              <span class="hidden md:inline">Change</span>
            </button>
          </template>

          <!-- Mobile Number: show badge when pending, otherwise Change button -->
          <template v-else-if="field.changeEvent === 'change-phone'">
            <span v-if="mobileChangePending" class="ml-4 shrink-0 rounded-full bg-[#2196F3] px-3 py-0.5 text-xs font-medium text-white">
              Pending
            </span>
            <button
              v-else
              class="ml-4 shrink-0 flex items-center gap-1 text-xs font-medium text-cnx-teal hover:text-cnx-primary-light transition-colors"
              @click="emit(field.changeEvent!)"
            >
              <Pencil class="w-3 h-3" />
              <span class="hidden md:inline">Change</span>
            </button>
          </template>

          <!-- Other fields: always show Change button -->
          <button
            v-else-if="field.changeEvent"
            class="ml-4 shrink-0 flex items-center gap-1 text-xs font-medium text-cnx-teal hover:text-cnx-primary-light transition-colors"
            @click="emit(field.changeEvent!)"
          >
            <Pencil class="w-3 h-3" />
            <span class="hidden md:inline">Change</span>
          </button>
        </div>
      </div>

      <!-- Divider after group -->
      <hr v-if="group.dividerAfter" class="border-white/10" />
    </template>
  </div>
</template>
