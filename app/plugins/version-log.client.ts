/**
 * Version Log Plugin (client-only)
 * Logs the current build commit hash to the browser console
 */
export default defineNuxtPlugin(() => {
  const { appCommit } = useRuntimeConfig().public
  if (import.meta.dev) {
    console.log(`[CONNEXT] build: ${appCommit}`)
  }
})
