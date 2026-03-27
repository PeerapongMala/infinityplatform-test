export function useSidebar() {
  const isOpen = useState('layout:sidebarOpen', () => false)
  const isCollapsed = useState('layout:sidebarCollapsed', () => false)

  const open = () => { isOpen.value = true }
  const close = () => { isOpen.value = false }
  const toggle = () => { isOpen.value = !isOpen.value }
  const toggleCollapse = () => { isCollapsed.value = !isCollapsed.value }

  return { isOpen, isCollapsed, open, close, toggle, toggleCollapse }
}
