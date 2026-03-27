/**
 * Version Log Plugin (client-only)
 * Logs the current build commit hash to the browser console
 */
export default defineNuxtPlugin(() => {
  const { appCommit } = useRuntimeConfig().public
  console.log(`[CONNEXT] build: ${appCommit}`)
})
