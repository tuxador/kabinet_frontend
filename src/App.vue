<script setup lang="ts">
import { RouterView } from 'vue-router'
// Import the new Footer
import Footer from './components/Footer.vue'
</script>

<template>
  <div class="flex flex-col min-h-screen bg-gray-50">

    <div class="flex-grow">
      <router-view :key="$route.fullPath" />
    </div>

    <Footer />
  </div>
</template>











<!-- <template> -->
  <!-- <div id="app" class="h-full bg-gray-50 text-gray-900 antialiased"> -->
    <!-- <router-view /> -->
  <!-- </div> -->
<!-- </template> -->

<!-- <script setup lang="ts"> -->
<!-- // No logic -->
<!-- </script> -->

