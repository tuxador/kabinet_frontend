<script setup lang="ts">
import { computed, ref, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAppointmentStore } from '../stores/appointment'
import { usePatientStore } from '../stores/patient'
import { Icon } from '@iconify/vue'
import NewAppointmentModal from './NewAppointmentModal.vue'
import { debounce } from 'lodash' // Optional: prevent spamming API on type, or use simple timeout

const appointmentStore = useAppointmentStore()
const patientStore = usePatientStore()
const router = useRouter()

const searchQuery = ref('')
const currentPage = ref(1)
const itemsPerPage = 15 // Set to a reasonable page size (Backend paginates by ROWS, not days)
const showAppointmentModal = ref(false)

// --- Fetch Data Function ---
const fetchData = async () => {
  await appointmentStore.loadAppointments(
    currentPage.value,
    itemsPerPage,
    'appointment_datetime',
    'asc', // Keep 'asc' so days are ordered correctly
    searchQuery.value
  )
}

// Initial Load
onMounted(async () => {
  await fetchData()
})

// Watchers for Server-Side Pagination & Search
watch(currentPage, () => {
  fetchData()
})

// Reset to page 1 when searching, then fetch
let searchTimeout: ReturnType<typeof setTimeout>
watch(searchQuery, (newVal) => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    currentPage.value = 1
    fetchData()
  }, 500) // 500ms debounce to avoid too many API calls
})

// --- Grouping Logic ---
// Applies to the *Current Page* of data returned by the store
const groupedAppointments = computed(() => {
  // We use the store's appointments directly.
  // Note: We do NOT filter locally anymore (backend does search).
  const appts = appointmentStore.appointments

  // Sort locally by date to ensure grouping works nicely within the page
  const sorted = [...appts].sort((a, b) =>
    new Date(a.appointment_datetime).getTime() - new Date(b.appointment_datetime).getTime()
  )

  const groups = new Map<string, any[]>()
  sorted.forEach(appt => {
    const dateKey = new Date(appt.appointment_datetime).toISOString().split('T')[0]
    if (!groups.has(dateKey)) groups.set(dateKey, [])
    groups.get(dateKey)!.push(appt)
  })

  return Array.from(groups.entries())
    .map(([dateKey, appts]) => ({
      dateKey,
      date: new Date(dateKey),
      appointments: appts
    }))
    .sort((a, b) => a.date.getTime() - b.date.getTime())
})

// --- Pagination Logic ---
// Calculated based on Total Records in DB, not just what is loaded
const totalPages = computed(() => {
  return Math.ceil(appointmentStore.total / itemsPerPage)
})

// Helpers
const formatFullDate = (date: Date) => {
  return date.toLocaleDateString('fr-DZ', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).replace(/^\w/, c => c.toUpperCase())
}

const formatTime = (dt: string) => {
  return new Date(dt).toLocaleTimeString('fr-DZ', { hour: '2-digit', minute: '2-digit' })
}

const getPatientName = (id: string) => {
  // Note: If patients are not all loaded in store, this might show "Patient inconnu".
  // Ideally, the Appointment object from backend should include patient_name string
  // to avoid dependency on PatientStore having all patients.
  const p = patientStore.patients.find(p => p.id === id)
  return p ? `${p.first_name} ${p.last_name}` : 'Patient...'
}

const openPatient = (id: string) => router.push(`/patient/${id}`)

const getBadges = (appt: any) => {
  const b = []
  if (appt.emergency) b.push({ l: 'URGENT', c: 'bg-red-100 text-red-800 border-red-300 font-bold' })
  if (appt.consultation) b.push({ l: 'Consultation', c: 'bg-blue-100 text-blue-800 border-blue-300' })
  if (appt.EKG) b.push({ l: 'ECG', c: 'bg-purple-100 text-purple-800 border-purple-300' })
  if (appt.echography) b.push({ l: 'Écho', c: 'bg-green-100 text-green-800 border-green-300' })
  if (appt.ABPM) b.push({ l: 'MAPA', c: 'bg-yellow-100 text-yellow-800 border-yellow-300' })
  if (appt.Holter) b.push({ l: 'Holter', c: 'bg-orange-100 text-orange-800 border-orange-300' })
  if (appt.stress_test) b.push({ l: 'Test effort', c: 'bg-pink-100 text-pink-800 border-pink-300' })
  return b
}

const handleAppointmentAdded = () => {
  // Refresh current page
  fetchData()
}
</script>

<template>
  <div class="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-200">
    <div class="bg-gray-50 border-b border-gray-200 px-6 py-5">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 class="text-2xl font-bold text-gray-900">Rendez-vous à venir</h2>
          <p class="text-gray-600 mt-1">
            Total: {{ appointmentStore.total }} rendez-vous
          </p>
        </div>

        <div class="flex items-center gap-4">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Rechercher un patient..."
            class="px-5 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 w-full sm:w-96 transition"
          />
          <button
            @click="showAppointmentModal = true"
            class="bg-indigo-600 text-white font-semibold px-7 py-3 rounded-xl hover:bg-indigo-700 transition shadow-md"
          >
            + Nouveau RDV
          </button>
        </div>
      </div>
    </div>

    <div class="overflow-x-auto min-h-[400px]">
      <table class="w-full">
        <thead class="bg-gray-50 border-b-2 border-gray-300">
          <tr>
            <th class="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Heure</th>
            <th class="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Patient</th>
            <th class="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Motif / Examens</th>
            <th class="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Action</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-200">
          <tr v-if="appointmentStore.loading">
            <td colspan="4" class="px-6 py-20 text-center text-gray-500">
              <Icon icon="mdi:loading" class="w-10 h-10 animate-spin mx-auto mb-3 text-indigo-600" />
              <p>Chargement...</p>
            </td>
          </tr>

          <template v-else>
             <template v-for="group in groupedAppointments" :key="group.dateKey">
              <tr class="bg-gray-100 border-l-4 border-indigo-500">
                <td colspan="4" class="px-6 py-4">
                  <div class="flex items-center space-x-3">
                    <Icon icon="mdi:calendar-month" class="w-6 h-6 text-indigo-600" />
                    <span class="font-bold text-gray-900 text-lg">
                      {{ formatFullDate(group.date) }}
                    </span>
                    <span class="text-sm font-medium text-gray-600">
                      — {{ group.appointments.length }} rendez-vous
                    </span>
                  </div>
                </td>
              </tr>

              <tr v-for="appt in group.appointments" :key="appt.id" class="hover:bg-indigo-50/30 transition">
                <td class="px-6 py-5">
                  <div class="text-lg font-bold text-indigo-700">{{ formatTime(appt.appointment_datetime) }}</div>
                </td>
                <td class="px-6 py-5">
                  <div class="font-semibold text-gray-900">{{ getPatientName(appt.patient_id) }}</div>
                </td>
                <td class="px-6 py-5">
                  <div class="flex flex-wrap gap-2">
                    <span v-for="b in getBadges(appt)" :key="b.l"
                      class="px-3 py-1.5 rounded-full text-xs font-bold border"
                      :class="b.c">
                      {{ b.l }}
                    </span>
                    <span v-if="getBadges(appt).length === 0" class="text-gray-500 text-xs italic">
                      Consultation simple
                    </span>
                  </div>
                </td>
                <td class="px-6 py-5">
                  <button
                    @click="openPatient(appt.patient_id)"
                    class="bg-indigo-600 text-white px-6 py-2.5 rounded-xl hover:bg-indigo-700 transition font-medium shadow"
                  >
                    Voir dossier
                  </button>
                </td>
              </tr>
            </template>

            <tr v-if="!appointmentStore.loading && groupedAppointments.length === 0">
              <td colspan="4" class="px-6 py-32 text-center text-gray-500">
                <Icon icon="mdi:calendar-check" class="w-20 h-20 mx-auto text-gray-300 mb-4" />
                <p class="text-xl font-medium">Aucun rendez-vous trouvé</p>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>

    <div v-if="totalPages > 1" class="bg-gray-50 border-t px-6 py-5 flex items-center justify-between">
      <div class="text-sm text-gray-700 font-medium">
        Page {{ currentPage }} sur {{ totalPages }}
      </div>
      <div class="flex gap-3">
        <button
          @click="currentPage--"
          :disabled="currentPage === 1 || appointmentStore.loading"
          class="px-6 py-2.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition font-medium"
        >
          ← Précédent
        </button>
        <button
          @click="currentPage++"
          :disabled="currentPage === totalPages || appointmentStore.loading"
          class="px-6 py-2.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition font-medium"
        >
          Suivant →
        </button>
      </div>
    </div>
  </div>

  <NewAppointmentModal
    :visible="showAppointmentModal"
    @close="showAppointmentModal = false"
    @added="handleAppointmentAdded"
  />
</template>


<!-- src/components/AppointmentTable.vue -->
<!-- <script setup lang="ts"> -->
<!-- import { computed, ref, onMounted, watch } from 'vue' -->
<!-- import { useRouter } from 'vue-router' -->
<!-- import { useAppointmentStore } from '../stores/appointment' -->
<!-- import { usePatientStore } from '../stores/patient' -->
<!-- import { Icon } from '@iconify/vue' -->
<!-- import NewAppointmentModal from './NewAppointmentModal.vue' -->

<!-- const appointmentStore = useAppointmentStore() -->
<!-- const patientStore = usePatientStore() -->
<!-- const router = useRouter() -->

<!-- const searchQuery = ref('') -->
<!-- const currentPage = ref(1) -->
<!-- const itemsPerPage = 15   // 15 jours par page -->
<!-- const showAppointmentModal = ref(false) -->

<!-- // Reset page quand on recherche -->
<!-- watch(searchQuery, () => { -->
  <!-- currentPage.value = 1 -->
<!-- }) -->

<!-- onMounted(async () => { -->
  <!-- await appointmentStore.loadAppointments(1, 200, 'appointment_datetime', 'asc') // 500 pour être tranquille même si tu as beaucoup de RDV -->
<!-- }) -->

<!-- // Groupe par jour + filtrage -->
<!-- const groupedAppointments = computed(() => { -->
  <!-- let filtered = appointmentStore.appointments -->

  <!-- if (searchQuery.value) { -->
    <!-- const q = searchQuery.value.toLowerCase() -->
    <!-- filtered = filtered.filter(appt => { -->
      <!-- const patient = patientStore.patients.find(p => p.id === appt.patient_id) -->
      <!-- const name = patient ? `${patient.first_name} ${patient.last_name}`.toLowerCase() : '' -->
      <!-- const reason = (appt.reason || '').toLowerCase() -->
      <!-- return name.includes(q) || reason.includes(q) -->
    <!-- }) -->
  <!-- } -->

  <!-- // Tri par date/heure -->
  <!-- const sorted = [...filtered].sort((a, b) => -->
    <!-- new Date(a.appointment_datetime).getTime() - new Date(b.appointment_datetime).getTime() -->
  <!-- ) -->

  <!-- const groups = new Map<string, any[]>() -->
  <!-- sorted.forEach(appt => { -->
    <!-- const dateKey = new Date(appt.appointment_datetime).toISOString().split('T')[0] -->
    <!-- if (!groups.has(dateKey)) groups.set(dateKey, []) -->
    <!-- groups.get(dateKey)!.push(appt) -->
  <!-- }) -->

  <!-- return Array.from(groups.entries()) -->
    <!-- .map(([dateKey, appts]) => ({ -->
      <!-- dateKey, -->
      <!-- date: new Date(dateKey), -->
      <!-- appointments: appts -->
    <!-- })) -->
    <!-- .sort((a, b) => a.date.getTime() - b.date.getTime()) -->
<!-- }) -->

<!-- // Pagination sur les jours (groupes) -->
<!-- const paginatedGroups = computed(() => { -->
  <!-- const start = (currentPage.value - 1) * itemsPerPage -->
  <!-- return groupedAppointments.value.slice(start, start + itemsPerPage) -->
<!-- }) -->


<!-- const totalPages = computed(() => Math.ceil(groupedAppointments.value.length / itemsPerPage)) -->

<!-- const formatFullDate = (date: Date) => { -->
  <!-- return date.toLocaleDateString('fr-DZ', { -->
    <!-- weekday: 'long', -->
    <!-- day: 'numeric', -->
    <!-- month: 'long', -->
    <!-- year: 'numeric' -->
  <!-- }).replace(/^\w/, c => c.toUpperCase()) -->
<!-- } -->

<!-- const formatTime = (dt: string) => { -->
  <!-- return new Date(dt).toLocaleTimeString('fr-DZ', { hour: '2-digit', minute: '2-digit' }) -->
<!-- } -->

<!-- const getPatientName = (id: string) => { -->
  <!-- const p = patientStore.patients.find(p => p.id === id) -->
  <!-- return p ? `${p.first_name} ${p.last_name}` : 'Patient inconnu' -->
<!-- } -->

<!-- const openPatient = (id: string) => router.push(`/patient/${id}`) -->

<!-- const getBadges = (appt: any) => { -->
  <!-- const b = [] -->
  <!-- if (appt.emergency) b.push({ l: 'URGENT', c: 'bg-red-100 text-red-800 border-red-300 font-bold' }) -->
  <!-- if (appt.consultation) b.push({ l: 'Consultation', c: 'bg-blue-100 text-blue-800 border-blue-300' }) -->
  <!-- if (appt.EKG) b.push({ l: 'ECG', c: 'bg-purple-100 text-purple-800 border-purple-300' }) -->
  <!-- if (appt.echography) b.push({ l: 'Écho', c: 'bg-green-100 text-green-800 border-green-300' }) -->
  <!-- if (appt.ABPM) b.push({ l: 'MAPA', c: 'bg-yellow-100 text-yellow-800 border-yellow-300' }) -->
  <!-- if (appt.Holter) b.push({ l: 'Holter', c: 'bg-orange-100 text-orange-800 border-orange-300' }) -->
  <!-- if (appt.stress_test) b.push({ l: 'Test effort', c: 'bg-pink-100 text-pink-800 border-pink-300' }) -->
  <!-- return b -->
<!-- } -->

<!-- const handleAppointmentAdded = () => { -->
  <!-- appointmentStore.loadAppointments(1, 500) -->
  <!-- currentPage.value = 1 -->
<!-- } -->
<!-- </script> -->

<!-- <template> -->
  <!-- <div class="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-200"> -->
    <!-- Header propre et neutre -->
    <!-- <div class="bg-gray-50 border-b border-gray-200 px-6 py-5"> -->
      <!-- <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"> -->
        <!-- <div> -->
          <!-- <h2 class="text-2xl font-bold text-gray-900">Rendez-vous à venir</h2> -->
          <!-- <p class="text-gray-600 mt-1"> -->
            <!-- {{ groupedAppointments.length }} jour{{ groupedAppointments.length > 1 ? 's' : '' }} programmé{{ groupedAppointments.length > 1 ? 's' : '' }} -->
          <!-- </p> -->
        <!-- </div> -->

        <!-- <div class="flex items-center gap-4"> -->
          <!-- <input -->
            <!-- v-model="searchQuery" -->
            <!-- type="text" -->
            <!-- placeholder="Rechercher un patient..." -->
            <!-- class="px-5 py-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 w-full sm:w-96 transition" -->
          <!-- /> -->
          <!-- <button -->
            <!-- @click="showAppointmentModal = true" -->
            <!-- class="bg-indigo-600 text-white font-semibold px-7 py-3 rounded-xl hover:bg-indigo-700 transition shadow-md" -->
          <!-- > -->
            <!-- + Nouveau RDV -->
          <!-- </button> -->
        <!-- </div> -->
      <!-- </div> -->
    <!-- </div> -->

    <!-- Table -->
    <!-- <div class="overflow-x-auto"> -->
      <!-- <table class="w-full"> -->
        <!-- <thead class="bg-gray-50 border-b-2 border-gray-300"> -->
          <!-- <tr> -->
            <!-- <th class="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Heure</th> -->
            <!-- <th class="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Patient</th> -->
            <!-- <th class="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Motif / Examens</th> -->
            <!-- <th class="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider">Action</th> -->
          <!-- </tr> -->
        <!-- </thead> -->
        <!-- <tbody class="divide-y divide-gray-200"> -->
          <!-- <template v-for="group in paginatedGroups" :key="group.dateKey"> -->
            <!-- En-tête du jour -->
            <!-- <tr class="bg-gray-100 border-l-4 border-indigo-500"> -->
              <!-- <td colspan="4" class="px-6 py-4"> -->
                <!-- <div class="flex items-center space-x-3"> -->
                  <!-- <Icon icon="mdi:calendar-month" class="w-6 h-6 text-indigo-600" /> -->
                  <!-- <span class="font-bold text-gray-900 text-lg"> -->
                    <!-- {{ formatFullDate(group.date) }} -->
                  <!-- </span> -->
                  <!-- <span class="text-sm font-medium text-gray-600"> -->
                    <!-- — {{ group.appointments.length }} rendez-vous -->
                  <!-- </span> -->
                <!-- </div> -->
              <!-- </td> -->
            <!-- </tr> -->

            <!-- Lignes RDV -->
            <!-- <tr v-for="appt in group.appointments" :key="appt.id" class="hover:bg-indigo-50/30 transition"> -->
              <!-- <td class="px-6 py-5"> -->
                <!-- <div class="text-lg font-bold text-indigo-700">{{ formatTime(appt.appointment_datetime) }}</div> -->
              <!-- </td> -->
              <!-- <td class="px-6 py-5"> -->
                <!-- <div class="font-semibold text-gray-900">{{ getPatientName(appt.patient_id) }}</div> -->
              <!-- </td> -->
              <!-- <td class="px-6 py-5"> -->
                <!-- <div class="flex flex-wrap gap-2"> -->
                  <!-- <span v-for="b in getBadges(appt)" :key="b.l" -->
                    <!-- class="px-3 py-1.5 rounded-full text-xs font-bold border" -->
                    <!-- :class="b.c"> -->
                    <!-- {{ b.l }} -->
                  <!-- </span> -->
                  <!-- <span v-if="getBadges(appt).length === 0" class="text-gray-500 text-xs italic"> -->
                    <!-- Consultation simple -->
                  <!-- </span> -->
                <!-- </div> -->
              <!-- </td> -->
              <!-- <td class="px-6 py-5"> -->
                <!-- <button -->
                  <!-- @click="openPatient(appt.patient_id)" -->
                  <!-- class="bg-indigo-600 text-white px-6 py-2.5 rounded-xl hover:bg-indigo-700 transition font-medium shadow" -->
                <!-- > -->
                  <!-- Voir dossier -->
                <!-- </button> -->
              <!-- </td> -->
            <!-- </tr> -->
          <!-- </template> -->

          <!-- États vides / chargement -->
          <!-- <tr v-if="appointmentStore.loading"> -->
            <!-- <td colspan="4" class="px-6 py-20 text-center text-gray-500"> -->
              <!-- <Icon icon="mdi:loading" class="w-10 h-10 animate-spin mx-auto mb-3 text-indigo-600" /> -->
              <!-- <p>Chargement...</p> -->
            <!-- </td> -->
          <!-- </tr> -->
          <!-- <tr v-else-if="groupedAppointments.length === 0"> -->
            <!-- <td colspan="4" class="px-6 py-32 text-center text-gray-500"> -->
              <!-- <Icon icon="mdi:calendar-check" class="w-20 h-20 mx-auto text-gray-300 mb-4" /> -->
              <!-- <p class="text-xl font-medium">Aucun rendez-vous prévu</p> -->
              <!-- <p class="text-gray-400 mt-2">Tout est calme aujourd'hui</p> -->
            <!-- </td> -->
          <!-- </tr> -->
        <!-- </tbody> -->
      <!-- </table> -->
    <!-- </div> -->

    <!-- Pagination (maintenant fonctionnelle) -->
    <!-- <div v-if="totalPages > 1" class="bg-gray-50 border-t px-6 py-5 flex items-center justify-between"> -->
      <!-- <div class="text-sm text-gray-700 font-medium"> -->
        <!-- Page {{ currentPage }} sur {{ totalPages }} ({{ groupedAppointments.length }} jours au total) -->
      <!-- </div> -->
      <!-- <div class="flex gap-3"> -->
        <!-- <button -->
          <!-- @click="currentPage--" -->
          <!-- :disabled="currentPage === 1" -->
          <!-- class="px-6 py-2.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition font-medium" -->
        <!-- > -->
          <!-- ← Précédent -->
        <!-- </button> -->
        <!-- <button -->
          <!-- @click="currentPage++" -->
          <!-- :disabled="currentPage === totalPages" -->
          <!-- class="px-6 py-2.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition font-medium" -->
        <!-- > -->
          <!-- Suivant → -->
        <!-- </button> -->
      <!-- </div> -->
    <!-- </div> -->
  <!-- </div> -->

  <!-- <NewAppointmentModal -->
    <!-- :visible="showAppointmentModal" -->
    <!-- @close="showAppointmentModal = false" -->
    <!-- @added="handleAppointmentAdded" -->
  <!-- /> -->
<!-- </template> -->
