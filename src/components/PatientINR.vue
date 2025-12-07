<!-- components/PatientINR.vue -->
<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { toast } from 'vue3-toastify';
import { Icon } from '@iconify/vue'
import {
  Chart as ChartJS,
  Title,
  Tooltip,
  Legend,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  TimeScale,
  Filler
} from 'chart.js'
import { Line } from 'vue-chartjs'
import 'chartjs-adapter-date-fns'
import { format } from 'date-fns'
import axios from 'axios'

ChartJS.register(Title, Tooltip, Legend, LineElement, PointElement, CategoryScale, LinearScale, TimeScale, Filler)

const props = defineProps<{
  patient: any
}>()

const inrs = ref<any[]>([])
const loading = ref(true)
const chartData = ref<any>({ datasets: [] })

// Modal
const showModal = ref(false)
const isEditing = ref(false)
const currentInr = ref<any>({
  inr_date: new Date().toISOString().split('T')[0],
  tp: null,
  inr: 2.5,
  dose_precedente: '',
  dose_actuelle: '',
  controle: null,
  observation: ''
})

// Format dose as tablet fraction
const formatDose = (dose: string | null | undefined): string => {
  if (!dose) return '—'
  const d = dose.toString().trim().toLowerCase()
  if (d === '0.25') return '¼ cp'
  if (d === '0.5') return '½ cp'
  if (d === '0.75') return '¾ cp'
  if (d === '1') return '1 cp'
  if (d === '1.5') return '1 ½ cp'
  if (d === '2') return '2 cp'
  return d // for alternating like "1 / ½"
}

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  plugins: {
    legend: { position: 'top' as const },
    title: { display: true, text: 'Suivi INR & TP (%) – Dose en comprimés' },
    tooltip: {
      callbacks: {
        label: (ctx: any) => {
          const item = inrs.value[ctx.dataIndex]
          if (ctx.datasetIndex === 0) return `INR: ${item.inr?.toFixed(2)}`
          if (ctx.datasetIndex === 1) return `TP: ${item.tp ?? '-'} %`
          return `Dose: ${formatDose(item.dose_actuelle || item.dose_precedente)}`
        }
      }
    }
  },
  scales: {
    x: {
      type: 'time' as const,
      time: { unit: 'month', tooltipFormat: 'dd/MM/yyyy' },
      title: { display: true, text: 'Date' }
    },
    'inr-axis': {
      position: 'left' as const,
      title: { display: true, text: 'INR', color: '#F06058', font: { weight: 'bold' } },
      min: 0,
      max: 6,
      ticks: { stepSize: 0.5, color: '#F06058' },
      grid: { drawOnChartArea: false }
    },
    'tp-axis': {
      position: 'right' as const,
      title: { display: true, text: 'TP (%)', color: '#0B838E', font: { weight: 'bold' } },
      min: 0,
      max: 120,
      ticks: { stepSize: 10, color: '#0B838E' },
      grid: { drawOnChartArea: false }
    }
  }
}

function updateChart() {
  if (!props.patient?.inrs?.length) {
    inrs.value = []
    chartData.value = { datasets: [] }
    loading.value = false
    return
  }

  inrs.value = [...props.patient.inrs]
    .filter((i: any) => i.inr_date)
    .sort((a: any, b: any) => new Date(a.inr_date).getTime() - new Date(b.inr_date).getTime())

  const firstDate = new Date(inrs.value[0].inr_date)
  const lastDate = new Date(inrs.value[inrs.value.length - 1].inr_date)

  chartData.value = {
    datasets: [
      // Target INR zone – perfect green band
      {
        label: 'Zone cible INR (2.0 – 3.0)',
        data: [
          { x: firstDate, y: 2.0 },
          { x: lastDate, y: 2.0 },
          { x: lastDate, y: 3.0 },
          { x: firstDate, y: 3.0 }
        ],
        backgroundColor: 'rgba(34, 197, 94, 0.2)',
        borderColor: 'rgba(34, 197, 94, 0.6)',
        borderWidth: 2,
        fill: true,
        pointRadius: 0,
        order: 0
      },
      // INR Line
      {
        label: 'INR',
        data: inrs.value.map((i: any) => ({ x: new Date(i.inr_date), y: i.inr })),
        borderColor: '#F06058',
        backgroundColor: 'rgba(240, 96, 88, 0.1)',
        tension: 0.3,
        yAxisID: 'inr-axis',
        pointRadius: 7,
        pointHoverRadius: 10,
        pointBackgroundColor: '#F06058',
        pointBorderColor: '#fff',
        pointBorderWidth: 3,
        order: 2
      },
      // TP Line
      {
        label: 'TP (%)',
        data: inrs.value.map((i: any) => ({ x: new Date(i.inr_date), y: i.tp ?? null })),
        borderColor: '#0B838E',
        backgroundColor: 'rgba(11, 131, 142, 0.1)',
        tension: 0.3,
        yAxisID: 'tp-axis',
        pointRadius: 6,
        pointHoverRadius: 9,
        pointBackgroundColor: '#0B838E',
        pointBorderColor: '#fff',
        pointBorderWidth: 3,
        order: 2
      }
    ]
  }

  loading.value = false
}

// Modal functions – FIXED
const openAddModal = () => {
  isEditing.value = false
  currentInr.value = {
    inr_date: new Date().toISOString().split('T')[0],
    tp: null,
    inr: 2.5,
    dose_precedente: '',
    dose_actuelle: '',
    controle: null,
    observation: ''
  }
  showModal.value = true
}

const openEditModal = (item: any) => {
  isEditing.value = true
  currentInr.value = {
    id: item.id,
    inr_date: item.inr_date,
    tp: item.tp,
    inr: item.inr,
    dose_precedente: item.dose_precedente || '',
    dose_actuelle: item.dose_actuelle || '',
    controle: item.controle || null,
    observation: item.observation || ''
  }
  showModal.value = true
}

const saveInr = async () => {
  try {
    const payload = {
      patient_id: props.patient.id,
      inr_date: currentInr.value.inr_date,
      tp: currentInr.value.tp ? Number(currentInr.value.tp) : null,
      inr: Number(currentInr.value.inr),
      dose_precedente: currentInr.value.dose_precedente.trim() || null,
      dose_actuelle: currentInr.value.dose_actuelle.trim() || null,
      controle: currentInr.value.controle || null,
      observation: currentInr.value.observation?.trim() || null
    }

    if (isEditing.value) {
      await axios.put(`/inrs/${currentInr.value.id}`, payload)
      toast.success('INR  ajouté')
    } else {
      await axios.post('/inrs', payload)
    }

    // Refresh full patient data
    const res = await axios.get(`/patients/${props.patient.id}/detailed`)
    props.patient.inrs = res.data.inrs
    showModal.value = false
  } catch (err: any) {
    toast.error('Erreur : ' + (err.response?.data?.detail || err.message))
  }
}

onMounted(updateChart)
watch(() => props.patient?.inrs, updateChart, { deep: true })
</script>

<template>
  <div class="space-y-8">
    <!-- Chart -->
    <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div class="h-96">
        <Line v-if="!loading && inrs.length" :data="chartData" :options="chartOptions" />
        <div v-else-if="loading" class="flex h-full items-center justify-center text-gray-500">Chargement...</div>
        <div v-else class="flex h-full flex-col items-center justify-center text-gray-500">
          <Icon icon="mdi:chart-line" class="mb-4 h-16 w-16 opacity-20" />
          <p>Aucune donnée INR</p>
        </div>
      </div>
    </div>

    <!-- Table -->
    <div class="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <div class="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-6 py-4">
        <h3 class="text-lg font-medium text-gray-900">Historique des contrôles INR</h3>
        <button
          @click="openAddModal"
          class="flex items-center gap-2 rounded-lg border border-cyan-200 bg-cyan-50 px-4 py-2 text-sm font-medium text-cyan-700 shadow-sm transition hover:bg-cyan-100 hover:text-cyan-800"
        >
          <Icon icon="mdi:plus" class="h-5 w-5" />
          Ajouter INR
        </button>
      </div>

      <div class="overflow-x-auto">
        <table class="min-w-full divide-y divide-gray-200">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Date</th>
              <th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">TP (%)</th>
              <th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">INR</th>
              <th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Dose préc.</th>
              <th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Dose act.</th>
              <th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Prochain</th>
              <th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">Obs.</th>
              <th class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500"></th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200 bg-white">
            <tr v-for="item in inrs" :key="item.id" class="hover:bg-gray-50">
              <td class="px-6 py-4 text-sm text-gray-900">{{ format(new Date(item.inr_date), 'dd/MM/yyyy') }}</td>
              <td class="px-6 py-4 text-sm" :class="{ 'font-medium text-red-600': item.tp < 30 }">{{ item.tp || '-' }}</td>
              <td class="px-6 py-4">
                <span
                  class="inline-flex rounded-full px-3 py-1 text-sm font-semibold"
                  :class="{
                    'bg-green-100 text-green-800': item.inr >= 2.0 && item.inr <= 3.0,
                    'bg-yellow-100 text-yellow-800': item.inr > 3.0 && item.inr <= 3.5 || item.inr >= 1.8 && item.inr < 2.0,
                    'bg-red-100 text-red-800': item.inr > 3.5 || item.inr < 1.8
                  }"
                >
                  {{ item.inr?.toFixed(2) }}
                </span>
              </td>
              <td class="px-6 py-4 text-sm text-gray-600">{{ formatDose(item.dose_precedente) }}</td>
              <td class="px-6 py-4 text-sm font-medium text-cyan-700">{{ formatDose(item.dose_actuelle) }}</td>
              <td class="px-6 py-4 text-sm text-gray-600">
                {{ item.controle ? format(new Date(item.controle), 'dd/MM/yyyy') : '-' }}
              </td>
              <td class="max-w-xs truncate px-6 py-4 text-sm italic text-gray-500" :title="item.observation">
                {{ item.observation || '-' }}
              </td>
              <td class="px-6 py-4 text-right">
                <button @click="openEditModal(item)" class="text-cyan-600 hover:text-cyan-800">
                  <Icon icon="mdi:pencil" class="h-5 w-5" />
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Modal – copy-paste from previous working version (form fields unchanged) -->
    <teleport to="body">
      <div v-if="showModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
        <div class="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
          <h2 class="mb-6 text-xl font-bold text-gray-900">
            {{ isEditing ? 'Modifier' : 'Ajouter' }} un contrôle INR
          </h2>
          <form @submit.prevent="saveInr" class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-gray-700">Date du contrôle</label>
              <input v-model="currentInr.inr_date" type="date" required class="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500" />
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700">TP (%)</label>
                <input v-model.number="currentInr.tp" type="number" step="1" min="0" max="120" class="mt-1 block w-full rounded-md border-gray-300 shadow-sm" />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700">INR</label>
                <input v-model.number="currentInr.inr" type="number" step="0.01" required class="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500" />
              </div>
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700">Dose précédente</label>
                <input v-model="currentInr.dose_precedente" type="text" placeholder="ex: ½ ou 1" class="mt-1 block w-full rounded-md border-gray-300" />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700">Dose actuelle</label>
                <input v-model="currentInr.dose_actuelle" type="text" placeholder="ex: 1 / ½" class="mt-1 block w-full rounded-md border-gray-300" />
              </div>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Prochain contrôle</label>
              <input v-model="currentInr.controle" type="date" class="mt-1 block w-full rounded-md border-gray-300" />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700">Observation</label>
              <textarea v-model="currentInr.observation" rows="3" class="mt-1 block w-full rounded-md border-gray-300"></textarea>
            </div>
            <div class="mt-6 flex justify-end gap-3">
              <button type="button" @click="showModal = false" class="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200">
                Annuler
              </button>
              <button type="submit" class="rounded-lg bg-indigo-600 px-6 py-2 font-medium text-white hover:bg-indigo-700">
                {{ isEditing ? 'Enregistrer' : 'Ajouter' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </teleport>
  </div>
</template>

<!-- components/PatientINR.vue -->
<!-- <script setup lang="ts"> -->
<!-- import { ref, onMounted, watch } from 'vue' -->
<!-- import { Icon } from '@iconify/vue' -->
<!-- import { -->
  <!-- Chart as ChartJS, -->
  <!-- Title, -->
  <!-- Tooltip, -->
  <!-- Legend, -->
  <!-- LineElement, -->
  <!-- PointElement, -->
  <!-- CategoryScale, -->
  <!-- LinearScale, -->
  <!-- TimeScale, -->
  <!-- Filler -->
<!-- } from 'chart.js' -->
<!-- import { Line } from 'vue-chartjs' -->
<!-- import 'chartjs-adapter-date-fns' -->
<!-- import { format } from 'date-fns' -->
<!-- import axios from 'axios' -->

<!-- ChartJS.register(Title, Tooltip, Legend, LineElement, PointElement, CategoryScale, LinearScale, TimeScale, Filler) -->

<!-- const props = defineProps<{ -->
  <!-- patient: any -->
<!-- }>() -->

<!-- const inrs = ref<any[]>([]) -->
<!-- const loading = ref(true) -->
<!-- const chartData = ref({ datasets: [] }) -->

<!-- // Modal state -->
<!-- const showModal = ref(false) -->
<!-- const isEditing = ref(false) -->
<!-- const currentInr = ref<any>({ -->
  <!-- inr_date: new Date().toISOString().split('T')[0], -->
  <!-- tp: null, -->
  <!-- inr: 2.5, -->
  <!-- dose_precedente: '', -->
  <!-- dose_actuelle: '', -->
  <!-- controle: null, -->
  <!-- observation: '' -->
<!-- }) -->

<!-- // Convert dose string to human-readable tablet fraction -->
<!-- const formatDose = (doseStr: string | null | undefined): string => { -->
  <!-- if (!doseStr) return '—' -->
  <!-- const clean = doseStr.toString().trim().toLowerCase() -->

  <!-- // Handle alternating doses -->
  <!-- if (clean.includes('/') && !clean.includes('cp')) { -->
    <!-- return doseStr.trim() // e.g. "1 / ½" -->
  <!-- } -->

  <!-- const num = parseFloat(clean) -->
  <!-- if (isNaN(num)) return doseStr.trim() -->

  <!-- if (num === 0.25) return '¼ cp' -->
  <!-- if (num === 0.5) return '½ cp' -->
  <!-- if (num === 0.75) return '¾ cp' -->
  <!-- if (num === 1) return '1 cp' -->
  <!-- if (num > 1) return `${num} cp` -->

  <!-- return doseStr.trim() -->
<!-- } -->

<!-- const chartOptions = { -->
  <!-- responsive: true, -->
  <!-- maintainAspectRatio: false, -->
  <!-- interaction: { mode: 'index' as const, intersect: false }, -->
  <!-- plugins: { -->
    <!-- legend: { position: 'top' as const }, -->
    <!-- title: { display: true, text: 'Suivi INR & TP (%) – Dose en comprimés' }, -->
    <!-- tooltip: { -->
      <!-- callbacks: { -->
        <!-- label: function(context: any) { -->
          <!-- const item = inrs.value[context.dataIndex] -->
          <!-- if (!item) return '' -->
          <!-- if (context.datasetIndex === 0) return `INR: ${item.inr?.toFixed(2)}` -->
          <!-- if (context.datasetIndex === 1) return `TP: ${item.tp || '-'} %` -->
          <!-- return `Dose: ${formatDose(item.dose_actuelle || item.dose_precedente)}` -->
        <!-- } -->
      <!-- } -->
    <!-- } -->
  <!-- }, -->
  <!-- scales: { -->
    <!-- x: { -->
      <!-- type: 'time' as const, -->
      <!-- time: { unit: 'month', tooltipFormat: 'dd/MM/yyyy', displayFormats: { month: 'MMM yyyy' } }, -->
      <!-- title: { display: true, text: 'Date' } -->
    <!-- }, -->
    <!-- 'inr-axis': { -->
      <!-- type: 'linear' as const, -->
      <!-- position: 'left' as const, -->
      <!-- title: { display: true, text: 'INR', color: '#F06058', font: { weight: 'bold' } }, -->
      <!-- min: 0, -->
      <!-- max: 6, -->
      <!-- ticks: { stepSize: 0.5, color: '#F06058' }, -->
      <!-- grid: { drawOnChartArea: false } -->
    <!-- }, -->
    <!-- 'tp-axis': { -->
      <!-- type: 'linear' as const, -->
      <!-- position: 'right' as const, -->
      <!-- title: { display: true, text: 'TP (%)', color: '#0B838E', font: { weight: 'bold' } }, -->
      <!-- min: 0, -->
      <!-- max: 120, -->
      <!-- ticks: { stepSize: 10, color: '#0B838E' }, -->
      <!-- grid: { drawOnChartArea: false } -->
    <!-- } -->
  <!-- } -->
<!-- } -->

<!-- function updateChart() { -->
  <!-- if (!props.patient?.inrs || props.patient.inrs.length === 0) { -->
    <!-- inrs.value = [] -->
    <!-- chartData.value = { datasets: [] } -->
    <!-- loading.value = false -->
    <!-- return -->
  <!-- } -->

  <!-- inrs.value = [...props.patient.inrs] -->
    <!-- .filter(i => i.inr_date) -->
    <!-- .sort((a, b) => new Date(a.inr_date).getTime() - new Date(b.inr_date).getTime()) -->

  <!-- const dates = inrs.value.map(i => new Date(i.inr_date)) -->

  <!-- chartData.value = { -->
    <!-- datasets: [ -->
      <!-- // Target INR zone (2.0 – 3.0) -->
      <!-- { -->
        <!-- label: 'Zone cible INR (2.0–3.0)', -->
        <!-- data: [ -->
          <!-- { x: dates[0], y: 2.0 }, -->
          <!-- { x: dates[dates.length - 1], y: 2.0 }, -->
          <!-- { x: dates[dates.length - 1], y: 3.0 }, -->
          <!-- { x: dates[0], y: 3.0 } -->
        <!-- ], -->
        <!-- backgroundColor: 'rgba(34, 197, 94, 0.15)', -->
        <!-- borderColor: 'rgba(34, 197, 94, 0.4)', -->
        <!-- borderWidth: 1, -->
        <!-- fill: true, -->
        <!-- pointRadius: 0, -->
        <!-- order: 0 -->
      <!-- }, -->
      <!-- // INR Line -->
      <!-- { -->
        <!-- label: 'INR', -->
        <!-- data: inrs.value.map(i => ({ x: new Date(i.inr_date), y: i.inr })), -->
        <!-- borderColor: '#F06058', -->
        <!-- backgroundColor: 'rgba(240, 96, 88, 0.1)', -->
        <!-- tension: 0.3, -->
        <!-- yAxisID: 'inr-axis', -->
        <!-- pointRadius: 7, -->
        <!-- pointHoverRadius: 10, -->
        <!-- pointBackgroundColor: '#F06058', -->
        <!-- pointBorderColor: '#fff', -->
        <!-- pointBorderWidth: 3, -->
        <!-- order: 2 -->
      <!-- }, -->
      <!-- // TP Line -->
      <!-- { -->
        <!-- label: 'TP (%)', -->
        <!-- data: inrs.value.map(i => ({ x: new Date(i.inr_date), y: i.tp || null })), -->
        <!-- borderColor: '#0B838E', -->
        <!-- backgroundColor: 'rgba(11, 131, 142, 0.1)', -->
        <!-- tension: 0.3, -->
        <!-- yAxisID: 'tp-axis', -->
        <!-- pointRadius: 6, -->
        <!-- pointHoverRadius: 9, -->
        <!-- pointBackgroundColor: '#0B838E', -->
        <!-- pointBorderColor: '#fff', -->
        <!-- pointBorderWidth: 3, -->
        <!-- order: 2 -->
      <!-- } -->
    <!-- ] -->
  <!-- } -->
  <!-- loading.value = false -->
<!-- } -->

<!-- // Modal functions (same as before) -->
<!-- const openAddModal = () => { -->
  <!-- isEditing.value = false -->
  <!-- currentInr.value = { -->
    <!-- inr_date: new Date().toISOString().split('T')[0], -->
    <!-- tp: null, -->
    <!-- inr: 2.5, -->
    <!-- dose_precedente: '', -->
    <!-- dose_actuelle: '', -->
    <!-- controle: null, -->
    <!-- observation: '' -->
  <!-- } -->
  <!-- showModal.value = true -->
<!-- } -->

<!-- const openEditModal = (item: any) => { -->
  <!-- isEditing.value = true -->
  <!-- currentInr.value = { ...item } -->
  <!-- showModal.value = true -->
<!-- } -->

<!-- const saveInr = async () => { -->
  <!-- try { -->
    <!-- const payload = { -->
      <!-- patient_id: props.patient.id, -->
      <!-- inr_date: currentInr.value.inr_date, -->
      <!-- tp: currentInr.value.tp || null, -->
      <!-- inr: parseFloat(currentInr.value.inr), -->
      <!-- dose_precedente: currentInr.value.dose_precedente?.trim() || null, -->
      <!-- dose_actuelle: currentInr.value.dose_actuelle?.trim() || null, -->
      <!-- controle: currentInr.value.controle || null, -->
      <!-- observation: currentInr.value.observation?.trim() || null -->
    <!-- } -->

    <!-- if (isEditing.value) { -->
      <!-- await axios.put(`/inrs/${currentInr.value.id}`, payload) -->
    <!-- } else { -->
      <!-- await axios.post('/inrs', payload) -->
    <!-- } -->

    <!-- // Refresh patient data -->
    <!-- const res = await axios.get(`/patients/${props.patient.id}/detailed`) -->
    <!-- props.patient.inrs = res.data.inrs -->
    <!-- showModal.value = false -->
  <!-- } catch (err) { -->
    <!-- alert('Erreur lors de la sauvegarde') -->
    <!-- console.error(err) -->
  <!-- } -->
<!-- } -->

<!-- onMounted(updateChart) -->
<!-- watch(() => props.patient?.inrs, updateChart, { deep: true }) -->
<!-- </script> -->

<!-- <template> -->
  <!-- <div class="space-y-8"> -->
    <!-- Chart with target zone -->
    <!-- <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-6"> -->
      <!-- <div class="h-96"> -->
        <!-- <Line v-if="!loading && inrs.length > 0" :data="chartData" :options="chartOptions" /> -->
        <!-- <div v-else-if="loading" class="flex items-center justify-center h-full text-gray-500">Chargement...</div> -->
        <!-- <div v-else class="flex flex-col items-center justify-center h-full text-gray-500"> -->
          <!-- <Icon icon="mdi:chart-line" class="w-16 h-16 mb-4 opacity-20" /> -->
          <!-- <p>Aucune donnée INR disponible</p> -->
        <!-- </div> -->
      <!-- </div> -->
    <!-- </div> -->

    <!-- Table with beautiful Add button -->
    <!-- <div class="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden"> -->
      <!-- <div class="px-6 py-4 border-b border-gray-200 bg-gray-50 flex justify-between items-center"> -->
        <!-- <h3 class="text-lg font-medium text-gray-900">Historique des contrôles INR</h3> -->
        <!-- <button -->
          <!-- @click="openAddModal" -->
          <!-- class="ml-auto flex items-center gap-2 px-4 py-2 text-cyan-700 bg-cyan-50 hover:bg-cyan-100 hover:text-cyan-800 border border-cyan-200 rounded-lg transition-colors shadow-sm font-medium text-sm" -->
        <!-- > -->
          <!-- <Icon icon="mdi:plus" class="w-5 h-5" /> -->
          <!-- Ajouter INR -->
        <!-- </button> -->
      <!-- </div> -->

      <!-- <div class="overflow-x-auto"> -->
        <!-- <table class="min-w-full divide-y divide-gray-200"> -->
          <!-- <thead class="bg-gray-50"> -->
            <!-- <tr> -->
              <!-- <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th> -->
              <!-- <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">TP (%)</th> -->
              <!-- <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">INR</th> -->
              <!-- <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Dose préc.</th> -->
              <!-- <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Dose act.</th> -->
              <!-- <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Prochain</th> -->
              <!-- <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Obs.</th> -->
              <!-- <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"></th> -->
            <!-- </tr> -->
          <!-- </thead> -->
          <!-- <tbody class="bg-white divide-y divide-gray-200"> -->
            <!-- <tr v-for="item in inrs" :key="item.id" class="hover:bg-gray-50"> -->
              <!-- <td class="px-6 py-4 text-sm text-gray-900">{{ format(new Date(item.inr_date), 'dd/MM/yyyy') }}</td> -->
              <!-- <td class="px-6 py-4 text-sm" :class="item.tp < 30 ? 'text-red-600 font-medium' : 'text-gray-900'">{{ item.tp || '-' }}</td> -->
              <!-- <td class="px-6 py-4"> -->
                <!-- <span -->
                  <!-- class="inline-flex px-3 py-1 text-sm font-semibold rounded-full" -->
                  <!-- :class="{ -->
                    <!-- 'bg-red-100 text-red-800': item.inr > 3.5 || item.inr < 1.8, -->
                    <!-- 'bg-green-100 text-green-800': item.inr >= 2.0 && item.inr <= 3.5, -->
                    <!-- 'bg-yellow-100 text-yellow-800': true -->
                  <!-- }" -->
                <!-- > -->
                  <!-- {{ item.inr?.toFixed(2) }} -->
                <!-- </span> -->
              <!-- </td> -->
              <!-- <td class="px-6 py-4 text-sm text-gray-600">{{ formatDose(item.dose_precedente) }}</td> -->
              <!-- <td class="px-6 py-4 text-sm font-medium text-cyan-700">{{ formatDose(item.dose_actuelle) }}</td> -->
              <!-- <td class="px-6 py-4 text-sm text-gray-600"> -->
                <!-- {{ item.controle ? format(new Date(item.controle), 'dd/MM/yyyy') : '-' }} -->
              <!-- </td> -->
              <!-- <td class="px-6 py-4 text-sm text-gray-500 italic max-w-xs truncate" :title="item.observation"> -->
                <!-- {{ item.observation || '-' }} -->
              <!-- </td> -->
              <!-- <td class="px-6 py-4 text-right"> -->
                <!-- <button @click="openEditModal(item)" class="text-cyan-600 hover:text-cyan-800 transition"> -->
                  <!-- <Icon icon="mdi:pencil" class="w-5 h-5" /> -->
                <!-- </button> -->
              <!-- </td> -->
            <!-- </tr> -->
          <!-- </tbody> -->
        <!-- </table> -->
      <!-- </div> -->
    <!-- </div> -->

    <!-- Modal (same as before, unchanged) -->
    <!-- <teleport to="body"> -->
      <!-- <div v-if="showModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"> -->
        <!-- <div class="bg-white rounded-xl shadow-xl p-6 w-full max-w-lg"> -->
          <!-- <h2 class="text-xl font-bold text-gray-900 mb-6"> -->
            <!-- {{ isEditing ? 'Modifier' : 'Ajouter' }} un contrôle INR -->
          <!-- </h2> -->
          <!-- <form @submit.prevent="saveInr" class="space-y-4"> -->
            <!-- ... same form as before ... -->
            <!-- (keep exactly the same form from previous version) -->
          <!-- </form> -->
        <!-- </div> -->
      <!-- </div> -->
    <!-- </teleport> -->
  <!-- </div> -->
<!-- </template> -->
