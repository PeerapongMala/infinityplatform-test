<script setup lang="ts">
import { ChevronDown, ChevronRight, Plus, X, RotateCw, CircleCheck } from 'lucide-vue-next'

definePageMeta({ layout: 'default', middleware: 'auth' })

const { t } = useI18n()
const router = useRouter()
const { authFetch } = useAuthFetch()

// ============================================
// Types
// ============================================

interface DocConfig {
  id?: number | null
  title?: string | null
  category?: string | null
  type?: string | null
  description?: string | null
  requiredForVerification?: boolean
  canResubmit?: boolean
  config?: string[] | null
}

interface UploadFile {
  id: string
  file: File
  name: string
  size: string
  status: 'uploaded' | 'uploading' | 'failed'
}

// ============================================
// State
// ============================================

const selectedConfig = ref<DocConfig | null>(null)
const showTypeDropdown = ref(false)
const showSuccess = ref(false)
const submitting = ref(false)
const docConfigs = ref<DocConfig[]>([])
const configsLoading = ref(false)
const configsError = ref('')

const files = ref<UploadFile[]>([])
const dragOver = ref(false)
const fileListRef = ref<HTMLElement | null>(null)

// ============================================
// Fetch document configs from API
// ============================================

async function fetchDocConfigs() {
  configsLoading.value = true
  try {
    const data = await authFetch<DocConfig[]>('/client-api/documents/configs')
    docConfigs.value = data || []
  }
  catch {
    docConfigs.value = []
    configsError.value = t('common.errorLoadFailed')
  }
  finally {
    configsLoading.value = false
  }
}

onMounted(() => {
  fetchDocConfigs()
})

// ============================================
// Actions
// ============================================

function selectType(config: DocConfig) {
  selectedConfig.value = config
  showTypeDropdown.value = false
}

function handleDrop(e: DragEvent) {
  dragOver.value = false
  const droppedFiles = e.dataTransfer?.files
  if (droppedFiles) addFiles(droppedFiles)
}

function handleFileInput(e: Event) {
  const input = e.target as HTMLInputElement
  if (input.files) addFiles(input.files)
  input.value = ''
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
      // Remove data URL prefix (e.g., "data:image/jpeg;base64,")
      const base64 = result.split(',')[1] || result
      resolve(base64)
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

function addFiles(fileList: FileList) {
  for (const file of Array.from(fileList)) {
    const id = Math.random().toString(36).slice(2)
    const size = file.size < 1024 * 1024
      ? `${(file.size / 1024).toFixed(0)} KB`
      : `${(file.size / (1024 * 1024)).toFixed(1)} MB`
    files.value.push({ id, file, name: file.name, size, status: 'uploading' })
    uploadSingleFile(id)
  }
  nextTick(() => {
    fileListRef.value?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  })
}

async function uploadSingleFile(id: string) {
  const f = files.value.find(f => f.id === id)
  if (!f) return
  f.status = 'uploading'
  try {
    const base64 = await fileToBase64(f.file)

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 30000)
    try {
      await authFetch('/client-api/documents/upload', {
        method: 'POST',
        body: {
          data: [
            { key: 'file', value: base64 },
            { key: 'fileName', value: f.file.name },
          ],
          configId: selectedConfig.value?.id ?? null,
        },
        signal: controller.signal,
      })
      f.status = 'uploaded'
    }
    finally {
      clearTimeout(timeout)
    }
  }
  catch {
    f.status = 'failed'
  }
}

function removeFile(id: string) {
  files.value = files.value.filter(f => f.id !== id)
}

async function handleSubmit() {
  if (!selectedConfig.value || files.value.length === 0) return

  // Re-upload any failed files first
  const failedFiles = files.value.filter(f => f.status === 'failed')
  if (failedFiles.length > 0) {
    submitting.value = true
    await Promise.all(failedFiles.map(f => uploadSingleFile(f.id)))
    submitting.value = false
  }

  // Check if all files are uploaded successfully
  const allUploaded = files.value.every(f => f.status === 'uploaded')
  const anyUploading = files.value.some(f => f.status === 'uploading')

  if (anyUploading) return // still uploading, wait
  if (!allUploaded) return // some failed, user needs to retry or remove

  showSuccess.value = true
}

function handleSuccessClose() {
  showSuccess.value = false
  router.push('/profile/documents')
}
</script>

<template>
  <div class="flex-1 min-h-[calc(100vh-64px)] bg-gradient-to-b from-cnx-page-bg-start to-cnx-page-bg-end pb-6">
    <!-- Page Header -->
    <div class="px-4 md:px-6 pt-4 pb-2">
      <!-- Mobile: back button + title -->
      <div class="flex md:hidden items-center gap-2 mb-1">
        <button class="text-white" @click="router.push('/profile/documents')">
          <ChevronRight class="size-5 rotate-180" />
        </button>
        <h1 class="text-lg font-semibold text-white">{{ t('documents.uploadNewDocument').toUpperCase() }}</h1>
      </div>
      <!-- Desktop: breadcrumb + title -->
      <div class="mb-2 hidden md:flex items-center gap-0.5 text-xs">
        <NuxtLink to="/" class="text-[#707A8F] hover:text-white/70 transition-colors">{{ t('common.home') }}</NuxtLink>
        <ChevronRight class="size-4 text-[#707A8F]" />
        <span class="text-[#707A8F]">{{ t('common.profile') }}</span>
        <ChevronRight class="size-4 text-[#707A8F]" />
        <NuxtLink to="/profile/documents" class="text-[#707A8F] hover:text-white/70 transition-colors">{{ t('documents.breadcrumb') }}</NuxtLink>
        <ChevronRight class="size-4 text-[#707A8F]" />
        <span class="font-medium text-white">{{ t('documents.uploadNewDocument') }}</span>
      </div>
      <h1 class="hidden md:block text-[28px] font-semibold leading-[34px] text-white">{{ t('documents.uploadNewDocument').toUpperCase() }}</h1>
    </div>

    <!-- Form Card -->
    <div class="flex justify-center px-4 md:px-6 pt-4">
      <div class="w-full md:w-[764px] rounded-[24px] border border-cnx-card-border bg-[rgba(0,71,80,0.2)] p-4 md:p-6">
        <!-- Upload Type Dropdown -->
        <div class="mb-5">
          <label class="mb-1 block text-sm font-normal text-white">{{ t('documents.iWantToUpload') }}</label>
          <div class="relative">
            <button
              class="flex h-10 w-full items-center justify-between rounded-[12px] border bg-cnx-input-bg px-4 text-left text-sm transition-all"
              :class="showTypeDropdown || selectedConfig ? 'border-[#A3E5D9]' : 'border-cnx-card-border'"
              @click="showTypeDropdown = !showTypeDropdown"
            >
              <span :class="selectedConfig ? 'text-white' : 'text-white/50'">
                {{ selectedConfig?.title || (configsLoading ? t('documents.loading') : t('documents.selectUploadType')) }}
              </span>
              <ChevronDown class="size-4 text-white/50 transition-transform" :class="{ 'rotate-180': showTypeDropdown }" />
            </button>
            <Transition
              enter-active-class="transition-all duration-200 ease-out"
              leave-active-class="transition-all duration-150 ease-in"
              enter-from-class="opacity-0 -translate-y-1" enter-to-class="opacity-100 translate-y-0"
              leave-from-class="opacity-100 translate-y-0" leave-to-class="opacity-0 -translate-y-1"
            >
              <div v-if="showTypeDropdown" class="absolute z-20 mt-1 w-full rounded-[12px] border border-cnx-card-border bg-cnx-input-bg py-1 shadow-xl">
                <button
                  v-for="config in docConfigs" :key="config.id!"
                  class="flex w-full px-4 py-3 text-left text-sm transition-colors hover:bg-white/5"
                  :class="selectedConfig?.id === config.id ? 'text-cnx-primary-light' : 'text-white'"
                  @click="selectType(config)"
                >
                  {{ config.title }}
                </button>
                <p v-if="configsError" class="px-4 py-3 text-sm text-cnx-error">{{ configsError }}</p>
                <p v-else-if="docConfigs.length === 0 && !configsLoading" class="px-4 py-3 text-sm text-white/40">{{ t('documents.noDocumentTypes') }}</p>
              </div>
            </Transition>
          </div>
        </div>

        <!-- File Upload Area -->
        <div class="mb-5">
          <label class="mb-1 block text-sm font-normal text-white">{{ t('documents.fileUpload') }}</label>
          <div
            class="flex flex-col items-center justify-center rounded-[12px] border border-dashed border-cnx-card-border bg-cnx-input-bg px-4 py-8 transition-colors"
            :class="{ 'border-[#A3E5D9] bg-cnx-input-bg/80': dragOver }"
            @dragover.prevent="dragOver = true"
            @dragleave="dragOver = false"
            @drop.prevent="handleDrop"
          >
            <p class="mb-3 text-sm text-white/40">{{ t('documents.dragDropFile') }}</p>
            <label class="flex h-9 cursor-pointer items-center gap-2 rounded-[12px] border border-[#A3E5D9] px-4 text-sm font-semibold text-white transition-all hover:bg-white/5">
              <Plus class="size-4" />
              {{ t('documents.uploadFile') }}
              <input type="file" class="hidden" multiple @change="handleFileInput" />
            </label>
          </div>
        </div>

        <!-- Uploaded Files -->
        <div v-if="files.length > 0" ref="fileListRef" class="mb-5 flex flex-col gap-2">
          <div
            v-for="f in files"
            :key="f.id"
            class="flex items-center gap-3 rounded-[16px] border border-cnx-card-border bg-cnx-input-bg p-4"
          >
            <!-- File icon -->
            <div class="flex size-9 shrink-0 items-center justify-center rounded-md bg-[#1a2a30]">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" class="text-[#998442]">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" fill="currentColor" opacity="0.2" stroke="currentColor" stroke-width="1.5" />
                <path d="M14 2v6h6" stroke="currentColor" stroke-width="1.5" />
                <text x="6" y="18" font-size="6" font-weight="bold" fill="currentColor">PDF</text>
              </svg>
            </div>
            <!-- File info -->
            <div class="flex flex-1 flex-col min-w-0">
              <p class="text-xs font-medium text-white truncate">{{ f.name }}</p>
              <div class="flex items-center gap-1">
                <!-- Uploaded: teal text + dot + file size -->
                <template v-if="f.status === 'uploaded'">
                  <span class="text-[10px] font-medium text-[#35BEAD]">{{ t('documents.uploaded') }}</span>
                  <span class="text-[10px] text-[#35BEAD]">•</span>
                  <span class="text-[10px] text-[#F1F2F4]">{{ f.size }}</span>
                </template>
                <!-- Uploading: gray muted text -->
                <template v-else-if="f.status === 'uploading'">
                  <span class="text-[10px] font-medium text-[rgba(199,199,199,0.5)]">{{ t('documents.uploading') }}</span>
                </template>
                <!-- Failed: red text -->
                <template v-else>
                  <span class="text-[10px] font-medium text-[#FF4E45]">{{ t('documents.failed') }}</span>
                </template>
              </div>
            </div>
            <!-- Action button -->
            <button
              v-if="f.status === 'uploaded'"
              class="shrink-0 text-white/40 hover:text-white transition-colors"
              @click="removeFile(f.id)"
            >
              <X class="size-5" />
            </button>
            <button
              v-else-if="f.status === 'failed'"
              class="shrink-0 text-white/40 hover:text-white transition-colors"
              @click="uploadSingleFile(f.id)"
            >
              <RotateCw class="size-5" />
            </button>
          </div>
        </div>

        <!-- Buttons -->
        <div class="flex flex-col-reverse md:flex-row md:justify-between gap-3 border-t border-cnx-card-border pt-4">
          <button
            class="inline-flex h-10 w-full md:w-[210px] items-center justify-center rounded-[12px] border border-[#A3E5D9] text-sm font-semibold text-white transition-all hover:bg-white/5"
            @click="router.push('/profile/documents')"
          >
            {{ t('common.back') }}
          </button>
          <button
            class="relative flex h-10 w-full md:w-[210px] items-center justify-center overflow-hidden rounded-[12px] text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-40 disabled:pointer-events-none"
            :disabled="!selectedConfig || files.length === 0 || submitting || files.some(f => f.status === 'uploading')"
            @click="handleSubmit"
          >
            <img src="~/assets/images/btn-primary-bg.png" alt="" class="pointer-events-none absolute inset-0 h-full w-full rounded-[12px] object-cover" />
            <span class="relative">{{ submitting ? '...' : t('common.submit') }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Success Modal -->
    <Teleport to="body">
      <Transition
        enter-active-class="transition-all duration-300 ease-out"
        leave-active-class="transition-all duration-200 ease-in"
        enter-from-class="opacity-0" enter-to-class="opacity-100"
        leave-from-class="opacity-100" leave-to-class="opacity-0"
      >
        <div v-if="showSuccess" class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" @click.self="handleSuccessClose">
          <div class="mx-4 w-full max-w-[480px] rounded-[24px] border border-cnx-card-border bg-[#0D2C32] px-6 pt-6 pb-6 text-center">
            <div class="mx-auto mb-4 flex size-14 items-center justify-center">
              <CircleCheck class="size-10 text-[#A3E5D9]" :stroke-width="1.5" />
            </div>
            <h3 class="mb-2 text-lg font-semibold text-white">{{ t('documents.successDocTitle') }}</h3>
            <p class="text-sm text-white/60">{{ t('documents.successDocMessage') }}</p>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>
