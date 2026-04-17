<script setup lang="ts">
definePageMeta({ layout: 'default', middleware: 'auth' })
</script>

<template>
  <div class="min-h-[calc(100vh-64px)] bg-gradient-to-b from-cnx-dark to-[#242424] p-3 sm:p-4 md:p-6 space-y-4 md:space-y-6">
    <!-- Profile Header -->
    <DashboardProfileHeader />

    <!-- Main Content: Left column + Right sidebar -->
    <div class="flex flex-col lg:flex-row gap-4">
      <!-- Left Column -->
      <div class="flex-1 space-y-4 min-w-0">
        <DashboardStatsGrid />
        <DashboardTradingChart />
        <DashboardPeriodsAndTrades />
      </div>
      <!-- Right Sidebar -->
      <div class="w-full space-y-4 flex-shrink-0 lg:w-[250px] xl:w-[375px]">
        <DashboardBestPosition />
        <DashboardTopPositions />
        <DashboardMarketMovers />
        <DashboardRedeemBanner />
      </div>
    </div>

    <!-- Bottom Analytics -->
    <DashboardAnalyticsRow />

    <!-- Active Challenges -->
    <DashboardActiveChallenges />
  </div>
</template>
