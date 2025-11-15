<script setup lang="ts">
import { ref, onMounted } from 'vue'
import AppBar from '../components/AppBar.vue'
import AppointmentTable from '../components/AppointmentTable.vue'
import { useAppointmentStore } from '../stores/appointment'

const appointmentStore = useAppointmentStore()

onMounted(() => {
  appointmentStore.loadAppointments()
})
</script>

<template>
  <div class="h-full">
    <AppBar />
    <main class="container mx-auto py-8 px-4">
      <div class="mb-6">
        <h1 class="text-3xl font-bold text-gray-900">Upcoming Appointments</h1>
        <p class="text-gray-600 mt-2">Manage and view patient schedules.</p>
      </div>
      <AppointmentTable />
    </main>
  </div>
</template>
