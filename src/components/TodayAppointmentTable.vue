<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAppointmentStore } from '../stores/appointment'
import { usePatientStore } from '../stores/patient'
import { Icon } from '@iconify/vue'
import NewAppointmentModal from './NewAppointmentModal.vue' // <--- Import Modal

const appointmentStore = useAppointmentStore()
const patientStore = usePatientStore()
const router = useRouter()

const showAppointmentModal = ref(false) // <--- Modal State

// Helper to compare dates (ignoring time)
const isToday = (dateString: string) => {
  const d = new Date(dateString)
  const today = new Date()
  return d.getDate() === today.getDate() &&
         d.getMonth() === today.getMonth() &&
         d.getFullYear() === today.getFullYear()
}

// Refactored load function
const loadData = async () => {
  await appointmentStore.loadAppointments(1, 100, 'appointment_datetime', 'asc')
}

onMounted(() => {
  loadData()
})

const handleAppointmentAdded = async () => {
  showAppointmentModal.value = false
  await loadData() // Refresh list
}

const todaysAppointments = computed(() => {
  const todayList = appointmentStore.appointments.filter(appt =>
    isToday(appt.appointment_datetime)
  )
  return todayList.sort((a, b) =>
    new Date(a.appointment_datetime).getTime() - new Date(b.appointment_datetime).getTime()
  )
})

const todayDateDisplay = computed(() => {
  return new Date().toLocaleDateString('fr-DZ', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).replace(/^\w/, c => c.toUpperCase())
})

const formatTime = (dt: string) => {
  return new Date(dt).toLocaleTimeString('fr-DZ', { hour: '2-digit', minute: '2-digit' })
}

const getPatientName = (id: string) => {
  const p = patientStore.patients.find(p => p.id === id)
  return p ? `${p.first_name} ${p.last_name}` : 'Patient...'
}


const getBadges = (appt: Appointment) => {
  const badges = []
  if (appt.emergency) badges.push({ label: 'URGENT', color: 'bg-red-100 text-red-800 font-bold border-red-200' })
  if (appt.consultation) badges.push({ label: 'CS', color: 'bg-blue-50 text-blue-700 border-blue-100' })
  if (appt.EKG) badges.push({ label: 'ECG', color: 'bg-cyan-50 text-cyan-700 border-cyan-100' })
  if (appt.echography) badges.push({ label: 'Echo', color: 'bg-green-50 text-green-700 border-green-100' })
  if (appt.tsa) badges.push({ label: 'TSA', color: 'bg-purple-50 text-purple-700 border-purple-100' })
  if (appt.mi) badges.push({ label: 'MI', color: 'bg-orange-50 text-orange-700 border-orange-100' })
  if (appt.ABPM) badges.push({ label: 'ABPM', color: 'bg-yellow-50 text-yellow-700 border-yellow-100' })
  if (appt.Holter) badges.push({ label: 'Holter', color: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-100' })
  if (appt.stress_test) badges.push({ label: 'Stress', color: 'bg-pink-50 text-pink-700 border-pink-100' })
  return badges
}




const openPatient = (id: string) => router.push(`/patient/${id}`)
</script>

<template>
  <div class="bg-white rounded-2xl shadow-lg border border-cyan-100 overflow-hidden">

    <div class="bg-cyan-600 px-6 py-5 flex flex-col sm:flex-row justify-between items-center gap-4">
      <div class="flex items-center gap-3 text-white">
        <div class="p-2 bg-white/20 rounded-lg">
          <Icon icon="mdi:calendar-today" class="w-6 h-6" />
        </div>
        <div>
          <h2 class="text-xl font-bold leading-tight">Aujourd'hui</h2>
          <p class="text-cyan-50 text-sm font-medium opacity-90">{{ todayDateDisplay }}</p>
        </div>
      </div>

      <div class="flex items-center gap-3">
        <span class="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold bg-cyan-800 text-cyan-50 shadow-sm border border-cyan-700">
          {{ todaysAppointments.length }} RDV
        </span>

        <button
          @click="showAppointmentModal = true"
          class="flex items-center gap-2 bg-white text-cyan-700 px-4 py-2 rounded-lg hover:bg-cyan-50 transition-colors shadow-sm font-bold text-sm"
        >
          <Icon icon="mdi:plus" class="w-5 h-5" />
          Ajouter RDV
        </button>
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
              <Icon icon="mdi:loading" class="w-8 h-8 animate-spin mx-auto mb-2 text-cyan-600" />
              Loading...
            </td>
          </tr>

          <template v-else>
            <tr
              v-for="appt in todaysAppointments"
              :key="appt.id"
              class="hover:bg-cyan-50/40 transition duration-150 group"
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

                 <span
                    v-for="(b, index) in getBadges(appt)"
                    :key="index"
                    class="px-2 py-1 rounded text-[10px] font-bold border uppercase tracking-wide"
                    :class="b.color">
                      {{ b.label }}
                </span>

                </div>
              </td>

              <td class="px-6 py-4 text-right">
                <button
                  @click="openPatient(appt.patient_id)"
                  class="text-cyan-700 hover:text-cyan-900 bg-cyan-50 hover:bg-cyan-100 p-2 rounded-lg transition shadow-sm"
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

    <NewAppointmentModal
      :visible="showAppointmentModal"
      @close="showAppointmentModal = false"
      @added="handleAppointmentAdded"
    />
  </div>
</template>
