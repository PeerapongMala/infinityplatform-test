<script setup lang="ts">
interface Challenge {
  type: string
  title: string
  description: string
  progressText: string
  progressPercent: number
  reward: string
  status: 'complete' | 'in-progress'
  countdown?: string
}

const challenges: Challenge[] = [
  {
    type: 'DAILY CHALLENGE',
    title: 'Profit Milestone $500',
    description: '',
    progressText: '$500/$500',
    progressPercent: 100,
    reward: 'Reward: 1 point',
    status: 'complete',
    countdown: '23Hrs 32mins',
  },
  {
    type: 'DAILY CHALLENGE',
    title: 'Profit Milestone $500',
    description: '',
    progressText: '$500/$500',
    progressPercent: 100,
    reward: 'Reward: 1 point',
    status: 'complete',
    countdown: '23Hrs 32mins',
  },
  {
    type: 'DAILY CHALLENGE',
    title: 'Profit Milestone $500',
    description: 'Open Position at least 2 Lots per day for 5 consecutive days. (Monday to Friday)',
    progressText: 'Day 1/5 completed',
    progressPercent: 20,
    reward: 'Reward: 5 point',
    status: 'in-progress',
  },
  {
    type: 'DAILY CHALLENGE',
    title: 'Profit Milestone $500',
    description: 'Open Position at least 2 Lots per day for 5 consecutive days. (Monday to Friday)',
    progressText: 'Day 1/5 completed',
    progressPercent: 20,
    reward: 'Reward: 5 point',
    status: 'in-progress',
  },
]
</script>

<template>
  <div>
    <!-- Separator -->
    <div class="border-t border-[rgba(163,229,217,0.1)] pt-6">
      <h2 class="mb-4 text-base font-semibold text-white">ACTIVE CHALLENGE</h2>
    </div>

    <!-- Challenge Cards -->
    <div class="flex gap-6 overflow-x-auto snap-x snap-mandatory pb-2 scrollbar-hide">
      <div
        v-for="(challenge, index) in challenges"
        :key="index"
        class="flex h-[300px] min-w-[240px] flex-1 flex-col justify-between rounded-2xl border border-[#002f35] bg-gradient-to-t from-[#092a30] to-[#242424] p-4 snap-start"
      >
        <!-- Top Section -->
        <div class="flex flex-col items-center gap-2">
          <span class="text-[10px] font-medium text-white">{{ challenge.type }}</span>
          <h3 class="text-center text-base font-semibold text-cnx-primary-light">
            {{ challenge.title }}
          </h3>
          <p
            v-if="challenge.description"
            class="text-center text-xs leading-4 text-cnx-gray"
          >
            {{ challenge.description }}
          </p>
        </div>

        <!-- Bottom Section -->
        <div class="flex flex-col items-center gap-3">
          <!-- Progress Text -->
          <span class="text-center text-xs text-white">{{ challenge.progressText }}</span>

          <!-- Progress Bar -->
          <div class="h-3 w-full overflow-hidden rounded-full bg-[rgba(255,255,255,0.05)]">
            <div
              class="h-full rounded-full bg-gradient-to-r from-[#3b8d87] to-[#5bbfb6] transition-all duration-500"
              :style="{ width: `${challenge.progressPercent}%` }"
            />
          </div>

          <!-- Reward Text -->
          <span class="text-center text-sm font-medium italic tracking-wider text-[#e0c15d]">
            {{ challenge.reward }}
          </span>

          <!-- Action Button -->
          <button
            v-if="challenge.status === 'complete'"
            type="button"
            class="w-full cursor-pointer rounded-xl bg-gradient-to-r from-[#3b8d87] to-[#5bbfb6] px-4 py-1.5 text-center text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            <span>Claim Reward</span>
            <span v-if="challenge.countdown" class="ml-1 text-xs font-normal opacity-80">
              {{ challenge.countdown }}
            </span>
          </button>
          <div
            v-else
            class="w-full rounded-xl bg-[rgba(0,71,80,0.5)] px-4 py-3 text-center text-sm font-semibold text-white"
          >
            In progress
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
