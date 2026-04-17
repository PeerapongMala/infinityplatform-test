<script setup lang="ts">
import connextSymbol from '~/assets/images/connext-symbol.png'

const { t } = useI18n()

const handleClick = () => {
  navigateTo('/promotion')
}
</script>

<template>
  <div
    class="relative flex flex-col gap-6 overflow-hidden rounded-2xl border border-cnx-card-border bg-gradient-to-l from-white to-[#1b5a5c] p-4"
  >
    <!-- Text content -->
    <div class="relative z-10 flex flex-col">
      <h3 class="text-2xl font-semibold leading-7 text-cnx-primary-light">
        {{ t('dashboard.redeem') }}
      </h3>
      <p class="text-sm font-semibold leading-4 text-white">
        {{ t('dashboard.connextStackUp') }}
      </p>
    </div>

    <!-- Connext symbol image (right side, vertically centered) -->
    <div class="pointer-events-none absolute -translate-y-1/2 right-[-1px] top-1/2 h-[80px] w-[160px] md:h-[109px] md:w-[221px]">
      <img
        :src="connextSymbol"
        alt=""
        class="absolute left-0 top-[-100%] h-[300%] w-[148%] max-w-none"
      />
    </div>

    <!-- Click Here link -->
    <button
      class="relative z-10 self-start text-xs font-semibold text-cnx-primary-light underline cursor-pointer transition-opacity duration-200 hover:opacity-80"
      @click="handleClick"
    >
      {{ t('dashboard.clickHere') }}
    </button>
  </div>
</template>
