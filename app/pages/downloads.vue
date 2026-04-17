<script setup lang="ts">
import { PageHeader } from "~/components/ui/page-header";

definePageMeta({ middleware: "auth" });

const { t } = useI18n();
</script>

<template>
  <div class="min-h-[calc(100vh-64px)] bg-gradient-to-b from-cnx-page-bg-start to-cnx-page-bg-end">
    <PageHeader
      :title="t('downloads.title')"
      :breadcrumbs="[
        { label: t('common.home'), to: '/' },
        { label: t('downloads.title') },
      ]"
    />

    <div class="flex flex-col gap-6 px-3 pb-10 pt-4 sm:px-6 sm:pt-6">
      <div class="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
        <!-- MetaTrader5 Card -->
        <div class="rounded-[24px] border border-cnx-card-border bg-[rgba(0,71,80,0.2)] p-4 sm:p-6 flex flex-col overflow-hidden min-w-0">
          <!-- Header -->
          <div class="flex items-center gap-4">
            <img src="~/assets/images/iconmt5.png" alt="MetaTrader5" class="h-[60px] w-[60px] rounded-xl" />
            <h3 class="text-base sm:text-lg font-semibold text-white">{{ t('downloads.metatrader5') }}</h3>
          </div>

          <!-- Divider -->
          <div class="my-4 sm:my-5 h-px bg-white/10" />

          <!-- Mobile App Row -->
          <div class="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
            <p class="text-xs sm:text-sm font-medium text-white sm:text-[#9CA3AF] sm:w-[100px] sm:shrink-0">{{ t('downloads.mobileApp') }}</p>
            <div class="flex gap-2 sm:gap-4">
              <!-- App Store -->
              <a
                href="https://apps.apple.com/app/metatrader-5/id413251709"
                target="_blank"
                rel="noopener noreferrer"
                class="flex h-10 min-w-0 items-center gap-2 rounded-[8px] bg-black px-3 sm:px-4 transition-all hover:brightness-125"
              >
                <svg class="shrink-0" width="20" height="24" viewBox="0 0 20 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M14.677 12.557c-.022-2.37 1.938-3.516 2.026-3.572-1.105-1.616-2.824-1.837-3.43-1.858-1.454-.148-2.847.857-3.585.857-.738 0-1.872-.836-3.078-.814-1.58.023-3.034.924-3.845 2.34-1.641 2.847-.419 7.07 1.178 9.381.784 1.13 1.718 2.396 2.94 2.35 1.183-.047 1.627-.762 3.054-.762 1.427 0 1.827.762 3.078.738 1.272-.023 2.074-1.152 2.849-2.289.9-1.31 1.27-2.58 1.292-2.647-.028-.013-2.474-.95-2.479-3.724zM12.33 5.48c.65-.787 1.087-1.878.968-2.969-.937.038-2.069.624-2.74 1.41-.602.695-1.128 1.808-.986 2.875 1.044.08 2.109-.53 2.758-1.316z" fill="white"/>
                </svg>
                <div class="min-w-0 text-left">
                  <div class="text-[10px] leading-tight text-white/70 truncate">{{ t('downloads.downloadOnThe') }}</div>
                  <div class="text-sm font-semibold leading-tight text-white truncate">{{ t('downloads.appStore') }}</div>
                </div>
              </a>

              <!-- Google Play -->
              <a
                href="https://play.google.com/store/apps/details?id=net.metaquotes.metatrader5"
                target="_blank"
                rel="noopener noreferrer"
                class="flex h-10 min-w-0 items-center gap-2 rounded-[8px] bg-black px-3 sm:px-4 transition-all hover:brightness-125"
              >
                <svg class="shrink-0" width="20" height="22" viewBox="0 0 20 22" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M2.114 1.107C1.775 1.466 1.578 2.02 1.578 2.74v14.52c0 .72.197 1.274.546 1.633l.086.082 8.134-8.133v-.192L2.2 1.025l-.086.082z" fill="url(#gp1)"/>
                  <path d="M13.06 13.555l-2.716-2.716v-.192l2.717-2.717.061.035 3.218 1.829c.919.522.919 1.376 0 1.899l-3.218 1.827-.062.035z" fill="url(#gp2)"/>
                  <path d="M13.122 13.52L10.344 10.74 2.114 18.97c.302.32.802.36 1.365.04l9.643-5.49" fill="url(#gp3)"/>
                  <path d="M13.122 6.48L3.479.989C2.916.67 2.416.71 2.114 1.03l8.23 8.23 2.778-2.779z" fill="url(#gp4)"/>
                  <defs>
                    <linearGradient id="gp1" x1="10.107" y1="2.156" x2="-1.974" y2="10" gradientUnits="userSpaceOnUse">
                      <stop stop-color="#00A0FF"/><stop offset="1" stop-color="#00A0FF" stop-opacity="0"/>
                    </linearGradient>
                    <linearGradient id="gp2" x1="17.254" y1="10" x2="1.273" y2="10" gradientUnits="userSpaceOnUse">
                      <stop stop-color="#FFD000"/><stop offset="1" stop-color="#FF9B00"/>
                    </linearGradient>
                    <linearGradient id="gp3" x1="11.872" y1="11.964" x2="-3.553" y2="24.406" gradientUnits="userSpaceOnUse">
                      <stop stop-color="#FF3A44"/><stop offset="1" stop-color="#C31162"/>
                    </linearGradient>
                    <linearGradient id="gp4" x1="-0.282" y1="-2.189" x2="6.95" y2="4.53" gradientUnits="userSpaceOnUse">
                      <stop stop-color="#32A071"/><stop offset="1" stop-color="#2DA771" stop-opacity="0"/>
                    </linearGradient>
                  </defs>
                </svg>
                <div class="min-w-0 text-left">
                  <div class="text-[10px] leading-tight text-white/70 truncate">{{ t('downloads.getItOn') }}</div>
                  <div class="text-sm font-semibold leading-tight text-white truncate">{{ t('downloads.googlePlay') }}</div>
                </div>
              </a>
            </div>
          </div>

          <!-- Computer Row -->
          <div class="mt-4 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
            <p class="text-xs sm:text-sm font-medium text-white sm:text-[#9CA3AF] sm:w-[100px] sm:shrink-0">{{ t('downloads.computer') }}</p>
            <div class="flex gap-2 sm:gap-3">
              <!-- MacOS -->
              <a
                href="https://download.mql5.com/cdn/web/metaquotes.software.corp/mt5/MetaTrader5.dmg"
                target="_blank"
                rel="noopener noreferrer"
                class="flex h-10 flex-1 sm:flex-none sm:w-[135px] items-center justify-center gap-2 rounded-[6px] sm:rounded-[8px] border border-[#A3E5D9] bg-transparent text-sm font-semibold text-white sm:text-[#A3E5D9] transition-all hover:bg-[#A3E5D9]/10"
              >
                <svg class="shrink-0" width="18" height="20" viewBox="0 0 20 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M14.677 12.557c-.022-2.37 1.938-3.516 2.026-3.572-1.105-1.616-2.824-1.837-3.43-1.858-1.454-.148-2.847.857-3.585.857-.738 0-1.872-.836-3.078-.814-1.58.023-3.034.924-3.845 2.34-1.641 2.847-.419 7.07 1.178 9.381.784 1.13 1.718 2.396 2.94 2.35 1.183-.047 1.627-.762 3.054-.762 1.427 0 1.827.762 3.078.738 1.272-.023 2.074-1.152 2.849-2.289.9-1.31 1.27-2.58 1.292-2.647-.028-.013-2.474-.95-2.479-3.724zM12.33 5.48c.65-.787 1.087-1.878.968-2.969-.937.038-2.069.624-2.74 1.41-.602.695-1.128 1.808-.986 2.875 1.044.08 2.109-.53 2.758-1.316z" fill="#A3E5D9"/>
                </svg>
                {{ t('downloads.macos') }}
              </a>

              <!-- Windows -->
              <a
                href="https://download.mql5.com/cdn/web/metaquotes.software.corp/mt5/mt5setup.exe"
                target="_blank"
                rel="noopener noreferrer"
                class="flex h-10 flex-1 sm:flex-none sm:w-[135px] items-center justify-center gap-2 rounded-[6px] sm:rounded-[8px] border border-[#A3E5D9] bg-transparent text-sm font-semibold text-white sm:text-[#A3E5D9] transition-all hover:bg-[#A3E5D9]/10"
              >
                <svg class="shrink-0" width="18" height="18" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M2 3.615L8.923 2.68v6.73H2V3.615zM9.692 2.57L18 1.333V9.41H9.692V2.57zM2 10.59h6.923v6.73L2 16.385V10.59zM9.692 10.59H18v8.077L9.692 17.43V10.59z" fill="#A3E5D9"/>
                </svg>
                {{ t('downloads.windows') }}
              </a>
            </div>
          </div>
        </div>

        <!-- ConnextFX Trade Card -->
        <div class="rounded-[24px] border border-cnx-card-border bg-[rgba(0,71,80,0.2)] p-4 sm:p-6 flex flex-col overflow-hidden min-w-0">
          <!-- Header -->
          <div class="flex items-center gap-4">
            <img src="~/assets/images/iconconnext.png" alt="ConnextFX Trade" class="h-[60px] w-[60px] rounded-xl" />
            <h3 class="text-base sm:text-lg font-semibold text-white">{{ t('downloads.connextfxTrade') }}</h3>
          </div>

          <!-- Divider -->
          <div class="my-4 sm:my-5 h-px bg-white/10" />

          <!-- Mobile App Row -->
          <div class="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
            <p class="text-xs sm:text-sm font-medium text-white sm:text-[#9CA3AF] sm:w-[100px] sm:shrink-0">{{ t('downloads.mobileApp') }}</p>
            <div class="flex gap-2 sm:gap-4">
              <!-- App Store -->
              <a
                href="https://apps.apple.com/us/app/connextfx-trade/id6476312559"
                target="_blank"
                rel="noopener noreferrer"
                class="flex h-10 min-w-0 items-center gap-2 rounded-[8px] bg-black px-3 sm:px-4 transition-all hover:brightness-125"
              >
                <svg class="shrink-0" width="20" height="24" viewBox="0 0 20 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M14.677 12.557c-.022-2.37 1.938-3.516 2.026-3.572-1.105-1.616-2.824-1.837-3.43-1.858-1.454-.148-2.847.857-3.585.857-.738 0-1.872-.836-3.078-.814-1.58.023-3.034.924-3.845 2.34-1.641 2.847-.419 7.07 1.178 9.381.784 1.13 1.718 2.396 2.94 2.35 1.183-.047 1.627-.762 3.054-.762 1.427 0 1.827.762 3.078.738 1.272-.023 2.074-1.152 2.849-2.289.9-1.31 1.27-2.58 1.292-2.647-.028-.013-2.474-.95-2.479-3.724zM12.33 5.48c.65-.787 1.087-1.878.968-2.969-.937.038-2.069.624-2.74 1.41-.602.695-1.128 1.808-.986 2.875 1.044.08 2.109-.53 2.758-1.316z" fill="white"/>
                </svg>
                <div class="min-w-0 text-left">
                  <div class="text-[10px] leading-tight text-white/70 truncate">{{ t('downloads.downloadOnThe') }}</div>
                  <div class="text-sm font-semibold leading-tight text-white truncate">{{ t('downloads.appStore') }}</div>
                </div>
              </a>

              <!-- Google Play -->
              <a
                href="https://play.google.com/store/apps/details?id=com.connext.pelican&hl=en_US&pli=1"
                target="_blank"
                rel="noopener noreferrer"
                class="flex h-10 min-w-0 items-center gap-2 rounded-[8px] bg-black px-3 sm:px-4 transition-all hover:brightness-125"
              >
                <svg class="shrink-0" width="20" height="22" viewBox="0 0 20 22" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M2.114 1.107C1.775 1.466 1.578 2.02 1.578 2.74v14.52c0 .72.197 1.274.546 1.633l.086.082 8.134-8.133v-.192L2.2 1.025l-.086.082z" fill="url(#gp1b)"/>
                  <path d="M13.06 13.555l-2.716-2.716v-.192l2.717-2.717.061.035 3.218 1.829c.919.522.919 1.376 0 1.899l-3.218 1.827-.062.035z" fill="url(#gp2b)"/>
                  <path d="M13.122 13.52L10.344 10.74 2.114 18.97c.302.32.802.36 1.365.04l9.643-5.49" fill="url(#gp3b)"/>
                  <path d="M13.122 6.48L3.479.989C2.916.67 2.416.71 2.114 1.03l8.23 8.23 2.778-2.779z" fill="url(#gp4b)"/>
                  <defs>
                    <linearGradient id="gp1b" x1="10.107" y1="2.156" x2="-1.974" y2="10" gradientUnits="userSpaceOnUse">
                      <stop stop-color="#00A0FF"/><stop offset="1" stop-color="#00A0FF" stop-opacity="0"/>
                    </linearGradient>
                    <linearGradient id="gp2b" x1="17.254" y1="10" x2="1.273" y2="10" gradientUnits="userSpaceOnUse">
                      <stop stop-color="#FFD000"/><stop offset="1" stop-color="#FF9B00"/>
                    </linearGradient>
                    <linearGradient id="gp3b" x1="11.872" y1="11.964" x2="-3.553" y2="24.406" gradientUnits="userSpaceOnUse">
                      <stop stop-color="#FF3A44"/><stop offset="1" stop-color="#C31162"/>
                    </linearGradient>
                    <linearGradient id="gp4b" x1="-0.282" y1="-2.189" x2="6.95" y2="4.53" gradientUnits="userSpaceOnUse">
                      <stop stop-color="#32A071"/><stop offset="1" stop-color="#2DA771" stop-opacity="0"/>
                    </linearGradient>
                  </defs>
                </svg>
                <div class="min-w-0 text-left">
                  <div class="text-[10px] leading-tight text-white/70 truncate">{{ t('downloads.getItOn') }}</div>
                  <div class="text-sm font-semibold leading-tight text-white truncate">{{ t('downloads.googlePlay') }}</div>
                </div>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
