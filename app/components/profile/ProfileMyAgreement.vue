<script setup lang="ts">
import type { CompanyDocumentDefinition } from '~/types/api/company-document'
import { API_BASE } from '~/constants/api'

// Import all agreement images
import imgTermsConditions from '~/assets/images/agreements/terms-and-conditions.png'
import imgPrivacyPolicy from '~/assets/images/agreements/privacy-policy.png'
import imgLegalCopyright from '~/assets/images/agreements/legal-copyright-policy.png'
import imgStackUp from '~/assets/images/agreements/stack-up-2025.png'
import imgConflictOfInterest from '~/assets/images/agreements/conflict-of-interest-policy.png'
import imgOtherLegal from '~/assets/images/agreements/other-connext-legal-documents.png'
import imgMarginBonus from '~/assets/images/agreements/margin-bonus-terms.png'
import imgOwnInitiatives from '~/assets/images/agreements/company-documents-own-initiatives.png'
import imgAntiMoney from '~/assets/images/agreements/anti-money-laundering.png'
import imgWithdrawalDeposit from '~/assets/images/agreements/withdrawal-deposit-policy.png'
import imgAffiliateTerms from '~/assets/images/agreements/terms-conditions-affiliate.png'

const { authFetch } = useAuthFetch()

const documents = ref<CompanyDocumentDefinition[]>([])
const loading = ref(true)

// Map document name keywords to imported images
// Order matters: more specific keywords first
const imageMap: [string, string][] = [
  ['terms & conditions for affiliate', imgAffiliateTerms],
  ['affiliate', imgAffiliateTerms],
  ['terms of service', imgTermsConditions],
  ['terms & conditions', imgTermsConditions],
  ['terms and conditions', imgTermsConditions],
  ['privacy policy', imgPrivacyPolicy],
  ['privacy', imgPrivacyPolicy],
  ['legal & copyright', imgLegalCopyright],
  ['copyright notice', imgLegalCopyright],
  ['legal notice', imgLegalCopyright],
  ['copyright', imgLegalCopyright],
  ['stack up', imgStackUp],
  ['client agreement', imgTermsConditions],
  ['agreement', imgTermsConditions],
  ['anti-money laundering', imgAntiMoney],
  ['aml', imgAntiMoney],
  ['kyc', imgAntiMoney],
  ['ctf', imgAntiMoney],
  ['withdrawal & deposit', imgWithdrawalDeposit],
  ['withdrawal', imgWithdrawalDeposit],
  ['deposit', imgWithdrawalDeposit],
  ['conflict of interest', imgConflictOfInterest],
  ['conflict', imgConflictOfInterest],
  ['other connext', imgOtherLegal],
  ['legal document', imgOtherLegal],
  ['margin bonus', imgMarginBonus],
  ['bonus', imgMarginBonus],
  ['own initiatives', imgOwnInitiatives],
  ['initiatives', imgOwnInitiatives],
]

function getImage(name: string | null): string | null {
  if (!name) return null
  const lower = name.toLowerCase()
  for (const [key, img] of imageMap) {
    if (lower.includes(key)) return img || null
  }
  return null
}

async function fetchDocuments() {
  loading.value = true
  try {
    const [forAccept, accepted] = await Promise.all([
      authFetch<CompanyDocumentDefinition[]>(`${API_BASE}/company-documents/for-accept`).catch(() => [] as CompanyDocumentDefinition[]),
      authFetch<CompanyDocumentDefinition[]>(`${API_BASE}/company-documents/accepted`).catch(() => [] as CompanyDocumentDefinition[]),
    ])

    // Merge both lists, deduplicate by id
    const map = new Map<number, CompanyDocumentDefinition>()
    for (const doc of [...accepted, ...forAccept]) {
      if (doc.id != null) map.set(doc.id, doc)
    }
    documents.value = Array.from(map.values())
  } catch {
    documents.value = []
  } finally {
    loading.value = false
  }
}

function viewDocument(doc: CompanyDocumentDefinition) {
  if (doc.path) {
    window.open(doc.path, '_blank')
  }
}

onMounted(() => {
  fetchDocuments()
})
</script>

<template>
  <div>
    <h2 class="text-xl font-bold text-white tracking-wide mb-6">MY AGREEMENT</h2>

    <!-- Loading -->
    <div v-if="loading" class="flex items-center justify-center py-12">
      <div class="text-cnx-gray-light">Loading...</div>
    </div>

    <!-- Empty state -->
    <div v-else-if="documents.length === 0" class="flex items-center justify-center py-12">
      <div class="text-cnx-gray-light">No documents available</div>
    </div>

    <!-- Document Grid -->
    <div v-else class="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      <button
        v-for="doc in documents"
        :key="doc.id!"
        class="group relative overflow-hidden rounded-xl border border-white/10 aspect-square transition-all hover:border-cnx-teal/30 hover:shadow-lg hover:shadow-cnx-teal/5 cursor-pointer"
        @click="viewDocument(doc)"
      >
        <!-- Background image -->
        <img
          v-if="getImage(doc.name)"
          :src="getImage(doc.name)!"
          :alt="doc.name ?? ''"
          class="absolute inset-0 w-full h-full object-cover"
        >
        <!-- Fallback: gradient bg with document name + View -->
        <div
          v-else
          class="absolute inset-0 bg-gradient-to-b from-[#0d2a2e] to-[#071a1e] flex flex-col items-center justify-center gap-3 p-4"
        >
          <span class="text-sm font-medium text-white text-center leading-tight">
            {{ doc.name }}
          </span>
          <span class="text-xs font-semibold text-cnx-teal underline">
            View
          </span>
        </div>

      </button>
    </div>
  </div>
</template>
