<script setup lang="ts">
import { Icon } from '@iconify/vue'

const currentYear = new Date().getFullYear()
</script>

<template>
  <footer class="bg-white border-t border-gray-200 mt-auto">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div class="md:flex md:items-center md:justify-between">
        <div class="flex justify-center md:justify-start space-x-6 md:order-2">
          <a href="#" class="text-gray-400 hover:text-gray-500">
            <span class="sr-only">Facebook</span>
            <Icon icon="mdi:facebook" class="h-6 w-6" />
          </a>
          <a href="#" class="text-gray-400 hover:text-gray-500">
            <span class="sr-only">Twitter</span>
            <Icon icon="mdi:twitter" class="h-6 w-6" />
          </a>
          <a href="#" class="text-gray-400 hover:text-gray-500">
            <span class="sr-only">GitHub</span>
            <Icon icon="mdi:github" class="h-6 w-6" />
          </a>
        </div>
        <div class="mt-8 md:mt-0 md:order-1">
          <p class="text-center text-sm text-gray-500">
            &copy; {{ currentYear }} Kabinet Medical. All rights reserved.
          </p>
          <p class="text-center text-xs text-gray-400 mt-1">
            Designed for excellence in patient care.
          </p>
        </div>
      </div>
    </div>
  </footer>
</template>
