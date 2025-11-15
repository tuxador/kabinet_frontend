import type { Directive } from 'vue'

interface DirectiveBinding {
  value: (event: MouseEvent | TouchEvent) => void
}

const clickOutside: Directive<HTMLElement, (event: MouseEvent | TouchEvent) => void> = {
  mounted(el: HTMLElement, binding: DirectiveBinding) {
    function handleClick(event: MouseEvent | TouchEvent): void {
      if (el && !el.contains(event.target as Node)) {
        binding.value(event)
      }
    }
    document.addEventListener('click', handleClick, true)
    document.addEventListener('touchstart', handleClick, true)
    el._clickOutsideHandle = handleClick
  },
  unmounted(el: HTMLElement) {
    if (el._clickOutsideHandle) {
      document.removeEventListener('click', el._clickOutsideHandle, true)
      document.removeEventListener('touchstart', el._clickOutsideHandle, true)
    }
  }
}

export { clickOutside }
