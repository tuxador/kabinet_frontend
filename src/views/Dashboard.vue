<script setup lang="ts">
import AppBar from '../components/AppBar.vue'
import TodayAppointmentTable from '../components/TodayAppointmentTable.vue'
import Footer from '../components/Footer.vue'

      document.title = `Dashboard | Kabinet`
</script>

<template>
  <div class="min-h-screen bg-gray-50 flex flex-col">
    <AppBar />

    <main class="flex-grow container mx-auto py-8 px-4">
      <div class="mb-6">
        <h1 class="text-3xl font-bold text-gray-900">Upcoming Appointments</h1>
        <p class="text-gray-600 mt-2">For today.</p>
      </div>

     <TodayAppointmentTable />
    </main>

  </div>
</template>
