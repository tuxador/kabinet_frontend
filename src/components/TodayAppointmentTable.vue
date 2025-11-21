<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAppointmentStore } from '../stores/appointment'
import { usePatientStore } from '../stores/patient'
import { Icon } from '@iconify/vue'

const appointmentStore = useAppointmentStore()
const patientStore = usePatientStore()
const router = useRouter()

// Helper to compare dates (ignoring time)
const isToday = (dateString: string) => {
  const d = new Date(dateString)
  const today = new Date()
  return d.getDate() === today.getDate() &&
         d.getMonth() === today.getMonth() &&
         d.getFullYear() === today.getFullYear()
}

// Fetch data on mount
onMounted(async () => {
  // We fetch a larger batch (e.g., 100) to ensure we catch today's appointments
  // even if there are many others. Ideally, the backend should support date filtering.
  await appointmentStore.loadAppointments(1, 100, 'appointment_datetime', 'asc')
})

// Filter appointments for Today only
const todaysAppointments = computed(() => {
  // 1. Filter for today
  const todayList = appointmentStore.appointments.filter(appt =>
    isToday(appt.appointment_datetime)
  )

  // 2. Sort by time (Ascending)
  return todayList.sort((a, b) =>
    new Date(a.appointment_datetime).getTime() - new Date(b.appointment_datetime).getTime()
  )
})

// Current Date Display (e.g., "Jeudi 21 Novembre 2024")
const todayDateDisplay = computed(() => {
  return new Date().toLocaleDateString('fr-DZ', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).replace(/^\w/, c => c.toUpperCase())
})

// Time Helper
const formatTime = (dt: string) => {
  return new Date(dt).toLocaleTimeString('fr-DZ', { hour: '2-digit', minute: '2-digit' })
}

// Patient Helper
const getPatientName = (id: string) => {
  const p = patientStore.patients.find(p => p.id === id)
  return p ? `${p.first_name} ${p.last_name}` : 'Patient...'
}

// Badge Helper
const getBadges = (appt: any) => {
  const b = []
  if (appt.emergency) b.push({ l: 'URGENT', c: 'bg-red-100 text-red-800 border-red-300 font-bold' })
  if (appt.consultation) b.push({ l: 'Consult', c: 'bg-blue-100 text-blue-800 border-blue-300' })
  if (appt.EKG) b.push({ l: 'ECG', c: 'bg-purple-100 text-purple-800 border-purple-300' })
  if (appt.echography) b.push({ l: 'Écho', c: 'bg-green-100 text-green-800 border-green-300' })
  return b
}

const openPatient = (id: string) => router.push(`/patient/${id}`)
</script>

<template>
  <div class="bg-white rounded-2xl shadow-lg border border-indigo-100 overflow-hidden">
    <div class="bg-indigo-600 px-6 py-5 flex flex-col sm:flex-row justify-between items-center">
      <div class="flex items-center gap-3 text-white">
        <div class="p-2 bg-white/20 rounded-lg">
          <Icon icon="mdi:calendar-today" class="w-6 h-6" />
        </div>
        <div>
          <h2 class="text-xl font-bold leading-tight">Aujourd'hui</h2>
          <p class="text-indigo-100 text-sm font-medium opacity-90">{{ todayDateDisplay }}</p>
        </div>
      </div>

      <div class="mt-4 sm:mt-0">
        <span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-white text-indigo-600 shadow-sm">
          {{ todaysAppointments.length }} Rendez-vous
        </span>
      </div>
    </div>

    <div class="overflow-x-auto">
      <table class="w-full">
        <thead class="bg-gray-50 border-b border-gray-200">
          <tr>
            <th class="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Heure</th>
            <th class="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Patient</th>
            <th class="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Type</th>
            <th class="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">Action</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-100">
          <tr v-if="appointmentStore.loading">
            <td colspan="4" class="px-6 py-12 text-center text-gray-500">
              <Icon icon="mdi:loading" class="w-8 h-8 animate-spin mx-auto mb-2 text-indigo-600" />
              Loading...
            </td>
          </tr>

          <template v-else>
            <tr
              v-for="appt in todaysAppointments"
              :key="appt.id"
              class="hover:bg-indigo-50/40 transition duration-150 group"
            >
              <td class="px-6 py-4 whitespace-nowrap">
                <div class="flex items-center">
                  <Icon icon="mdi:clock-outline" class="text-gray-400 mr-2 w-4 h-4" />
                  <span class="text-lg font-bold text-gray-800">{{ formatTime(appt.appointment_datetime) }}</span>
                </div>
              </td>

              <td class="px-6 py-4 whitespace-nowrap">
                <div class="font-semibold text-gray-900">{{ getPatientName(appt.patient_id) }}</div>
              </td>

              <td class="px-6 py-4">
                <div class="flex flex-wrap gap-1">
                  <span v-for="b in getBadges(appt)" :key="b.l"
                    class="px-2 py-1 rounded text-[10px] font-bold border uppercase tracking-wide"
                    :class="b.c">
                    {{ b.l }}
                  </span>
                </div>
              </td>

              <td class="px-6 py-4 text-right">
                <button
                  @click="openPatient(appt.patient_id)"
                  class="text-indigo-600 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 p-2 rounded-lg transition"
                  title="Ouvrir le dossier"
                >
                  <Icon icon="mdi:folder-account" class="w-5 h-5" />
                </button>
              </td>
            </tr>

            <tr v-if="!appointmentStore.loading && todaysAppointments.length === 0">
              <td colspan="4" class="px-6 py-12 text-center">
                <div class="flex flex-col items-center justify-center text-gray-400">
                  <div class="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mb-3">
                    <Icon icon="mdi:coffee-outline" class="w-6 h-6 text-gray-400" />
                  </div>
                  <p class="text-sm font-medium text-gray-500">Aucun rendez-vous pour aujourd'hui</p>
                </div>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>
  </div>
</template>
