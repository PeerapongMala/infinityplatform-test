<script setup lang="ts">
const { t } = useI18n()

interface ChallengeApi {
  challenge_id: string
  challenge_name: string
  display_name: string
  description: string
  period_type: string
  target_value: number
  current_value: number
  percent_complete: number
  enrollment_status: string
  reward_type: string
  reward_value: number
  claim_deadline: string | null
}

const { accessToken } = useAuth()
const challenges = ref<ChallengeApi[]>([])
const claimingId = ref<string | null>(null)

onMounted(async () => {
  if (!accessToken.value) return

  try {
    const res = await $fetch<{ success: boolean; data: ChallengeApi[] }>('/api/challenge/my-challenges', {
      headers: { Authorization: `Bearer ${accessToken.value}` },
    })
    if (res.success) {
      challenges.value = res.data
    }
  }
  catch {
    // Challenge API unavailable
  }
})

function formatCountdown(deadline: string | null): string {
  if (!deadline) return ''
  const diff = new Date(deadline).getTime() - Date.now()
  if (diff <= 0) return t('dashboard.expired')
  const hours = Math.floor(diff / (1000 * 60 * 60))
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
  return `${hours}Hrs ${mins}mins`
}

function formatProgress(c: ChallengeApi): string {
  const prefix = c.reward_type === 'points' ? '' : '$'
  return `${prefix}${c.current_value}/${prefix}${c.target_value}`
}

async function claimReward(challengeId: string) {
  if (!accessToken.value || claimingId.value) return
  claimingId.value = challengeId

  try {
    await $fetch('/api/challenge/claim', {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken.value}` },
      body: { challenge_id: challengeId },
    })
    // Update local state — mark as claimed
    const idx = challenges.value.findIndex(c => c.challenge_id === challengeId)
    if (idx !== -1) {
      challenges.value[idx]!.enrollment_status = 'claimed'
    }
  }
  catch {
    // Claim failed
  }
  finally {
    claimingId.value = null
  }
}
</script>

<template>
  <div>
    <!-- Separator -->
    <div class="border-t border-[rgba(163,229,217,0.1)] pt-6">
      <h2 class="mb-4 text-base font-semibold text-white">{{ t('dashboard.activeChallenge') }}</h2>
    </div>

    <!-- Empty State -->
    <div v-if="challenges.length === 0" class="py-8 text-center text-sm text-[#9fa6b4]">
      {{ t('dashboard.noActiveChallenges') }}
    </div>

    <!-- Challenge Cards -->
    <div v-else class="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      <div
        v-for="challenge in challenges"
        :key="challenge.challenge_id"
        class="flex h-[300px] flex-col justify-between rounded-2xl border border-cnx-card-border bg-gradient-to-t from-[#092a30] to-[#242424] p-4"
      >
        <!-- Top Section -->
        <div class="flex flex-col items-center gap-2">
          <span class="text-[10px] font-medium uppercase text-white">{{ challenge.period_type }} CHALLENGE</span>
          <h3 class="text-center text-base font-semibold text-cnx-primary-light">
            {{ challenge.display_name }}
          </h3>
          <p
            v-if="challenge.description"
            class="line-clamp-3 text-center text-xs leading-4 text-cnx-gray"
          >
            {{ challenge.description }}
          </p>
        </div>

        <!-- Bottom Section -->
        <div class="flex flex-col items-center gap-3">
          <!-- Progress Text -->
          <span class="text-center text-xs text-white">{{ formatProgress(challenge) }}</span>

          <!-- Progress Bar -->
          <div class="h-3 w-full overflow-hidden rounded-full bg-[rgba(255,255,255,0.05)]">
            <div
              class="h-full rounded-full bg-gradient-to-r from-[#3b8d87] to-[#5bbfb6] transition-all duration-500"
              :style="{ width: `${Math.min(challenge.percent_complete, 100)}%` }"
            />
          </div>

          <!-- Reward Text -->
          <span class="text-center text-sm font-medium italic tracking-wider text-[#e0c15d]">
            Reward: {{ challenge.reward_value }} {{ challenge.reward_type }}
          </span>

          <!-- Action Button -->
          <button
            v-if="challenge.enrollment_status === 'completed'"
            type="button"
            :disabled="claimingId === challenge.challenge_id"
            class="w-full cursor-pointer rounded-xl bg-gradient-to-r from-[#3b8d87] to-[#5bbfb6] px-4 py-1.5 text-center text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            @click="claimReward(challenge.challenge_id)"
          >
            <span>{{ claimingId === challenge.challenge_id ? t('dashboard.claiming') : t('dashboard.claimReward') }}</span>
            <span v-if="challenge.claim_deadline" class="ml-1 text-xs font-normal opacity-80">
              {{ formatCountdown(challenge.claim_deadline) }}
            </span>
          </button>
          <div
            v-else-if="challenge.enrollment_status === 'claimed'"
            class="w-full rounded-xl bg-[rgba(0,71,80,0.5)] px-4 py-3 text-center text-sm font-semibold text-cnx-primary-light"
          >
            {{ t('dashboard.claimed') }}
          </div>
          <div
            v-else
            class="w-full rounded-xl bg-[rgba(0,71,80,0.5)] px-4 py-3 text-center text-sm font-semibold text-white"
          >
            {{ t('dashboard.inProgress') }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
