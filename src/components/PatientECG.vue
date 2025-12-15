<script setup lang="ts">
import { ref, computed } from 'vue'
import axios from 'axios'
import { format } from 'date-fns'
import { toast } from 'vue3-toastify'
import { Icon } from '@iconify/vue'
import type { Patient } from '../types/patient'

const props = defineProps<{
  patient: Patient
}>()

const emit = defineEmits(['refresh-patient'])
const refresh = () => emit('refresh-patient')

// --- State ---
const ecgs = computed(() => {
  const list = props.patient?.ecgs || []
  return [...list].sort((a, b) => new Date(b.ecg_date).getTime() - new Date(a.ecg_date).getTime())
})

const showModal = ref(false)
const today = new Date().toISOString().split('T')[0]

// --- Form ---
const form = ref({
  id: null as number | null,
  ecg_date: today,
  rythm: 'SINUSAL',
  rate: 70,
  axis: 0,
  pr_interval: 160,
  qrs_duration: 90,
  qt_interval: 380,
  qtc: 400,
  conduction_disorders: '',
  hypertrophy: '',
  ischemia_infarction: '',
  conclusion: ''
})

const resetForm = () => {
  form.value = {
    id: null,
    ecg_date: today,
    rythm: 'SINUSAL',
    rate: 70,
    axis: 0,
    pr_interval: 160,
    qrs_duration: 90,
    qt_interval: 380,
    qtc: 400,
    conduction_disorders: '',
    hypertrophy: '',
    ischemia_infarction: '',
    conclusion: ''
  }
}

const openEdit = (item: any) => {
  resetForm()
  form.value = {
    id: item.id,
    ecg_date: item.ecg_date,
    rythm: item.rythm || 'SINUSAL',
    rate: item.rate,
    axis: item.axis ?? 0,
    pr_interval: item.pr_interval ?? 0,
    qrs_duration: item.qrs_duration ?? 0,
    qt_interval: item.qt_interval ?? 0,
    qtc: item.qtc ?? 0,
    conduction_disorders: item.conduction_disorders || '',
    hypertrophy: item.hypertrophy || '',
    ischemia_infarction: item.ischemia_infarction || '',
    conclusion: item.conclusion || ''
  }
  showModal.value = true
}

const submitForm = async () => {
  try {
    // 1. Prepare Payload: Ensure numbers are numbers, and empty strings are null for optional ints
    const cleanPayload: any = {
      patient_id: props.patient.id,
      ecg_date: form.value.ecg_date,
      rythm: form.value.rythm,
      rate: Number(form.value.rate), // Force number
      // For optional ints, convert "" to null, otherwise Number()
      axis: form.value.axis === '' ? null : Number(form.value.axis),
      pr_interval: form.value.pr_interval === '' ? null : Number(form.value.pr_interval),
      qrs_duration: form.value.qrs_duration === '' ? null : Number(form.value.qrs_duration),
      qt_interval: form.value.qt_interval === '' ? null : Number(form.value.qt_interval),
      qtc: form.value.qtc === '' ? null : Number(form.value.qtc),

      conduction_disorders: form.value.conduction_disorders || null,
      hypertrophy: form.value.hypertrophy || null,
      ischemia_infarction: form.value.ischemia_infarction || null,
      conclusion: form.value.conclusion || null
    }

    if (form.value.id) {
      // Update
      await axios.put(`/ecgs/${form.value.id}`, cleanPayload)
    } else {
      // Create - DO NOT send 'id' field here
      await axios.post('/ecgs/', cleanPayload)
    }

    showModal.value = false
    refresh()
    toast.success('ECG sauvegardé')
  } catch (e: any) {
    console.error("Submission Error:", e)
    // Detailed error logging
    if (e.response && e.response.data && e.response.data.detail) {
        console.error("Validation Details:", e.response.data.detail)
        toast.error(`Erreur de validation: ${JSON.stringify(e.response.data.detail)}`)
    } else {
        toast.error('Erreur lors de la sauvegarde')
    }
  }
}

const deleteItem = async (id: number) => {
  if(!confirm("Supprimer cet ECG ?")) return
  try {
    await axios.delete(`/ecgs/${id}`)
    refresh()
    toast.success('ECG supprimé')
  } catch (e) {
    console.error(e)
    toast.error('Erreur')
  }
}

//const openPdf = (id: number) => {
//  const url = `${axios.defaults.baseURL}/ecgs/api/patients/${props.patient.slug}/ecgs/${id}`
//  window.open(url, '_blank')
// }



// 1. Add helper
const getApiUrl = (path: string) => {
  const baseURL = axios.defaults.baseURL || ''
  return `${baseURL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`
}

// 2. Update openPdf for ECGs
const openPdf = async (id: number) => {
  try {
    // Construct the specific URL for ECGs
    const path = `/ecgs/api/patients/${props.patient.slug}/ecgs/${id}`

    const response = await axios.get(getApiUrl(path), {
      responseType: 'blob'
    })

    const file = new Blob([response.data], { type: 'application/pdf' })
    const fileURL = URL.createObjectURL(file)
    window.open(fileURL, '_blank')
  } catch (error) {
    console.error('Error downloading PDF:', error)
    toast.error("Impossible d'ouvrir le PDF (Non autorisé)")
  }
}

const formatDate = (d: string) => format(new Date(d), 'dd/MM/yyyy')
</script>

<template>
  <div class="mt-8 pt-6 border-t border-gray-200">
    <div class="flex justify-between items-center mb-4 px-1">
      <h3 class="text-xl font-bold text-gray-800 flex items-center gap-2">
        <Icon icon="mdi:heart-pulse" class="text-pink-500" />
        Examens ECG
      </h3>

 <button
        @click="showModal = true; resetForm()"
        class="flex items-center gap-2 px-4 py-2 text-cyan-700 bg-cyan-50 hover:bg-cyan-100 hover:text-cyan-800 border border-cyan-200 rounded-lg transition-colors shadow-sm font-medium"
      >
        <Icon icon="mdi:pulse" class="w-5 h-5" />
        Ajouter ECG
      </button>

    </div>

    <div v-if="ecgs.length" class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div v-for="ecg in ecgs" :key="ecg.id" class="card bg-white hover:shadow-md transition p-4 border border-gray-100 rounded-xl">
        <div class="flex justify-between items-start mb-2">
          <div>
            <span class="font-bold text-gray-900">{{ formatDate(ecg.ecg_date) }}</span>
            <span class="ml-2 text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{{ ecg.rythm }}</span>
          </div>
          <div class="flex gap-1">
            <button @click="openPdf(ecg.id)" class="btn-icon text-blue-600 hover:bg-blue-50"><Icon icon="mdi:file-pdf-box" /></button>
            <button @click="openEdit(ecg)" class="btn-icon text-indigo-600 hover:bg-indigo-50"><Icon icon="mdi:pencil" /></button>
            <button @click="deleteItem(ecg.id)" class="btn-icon text-red-600 hover:bg-red-50"><Icon icon="mdi:trash-can" /></button>
          </div>
        </div>

        <div class="grid grid-cols-4 gap-2 text-xs text-center mb-3 bg-gray-50 p-2 rounded-lg">
           <div><span class="block text-gray-400">Freq</span><strong class="text-gray-800">{{ ecg.rate }}</strong></div>
           <div><span class="block text-gray-400">PR</span><strong class="text-gray-800">{{ ecg.pr_interval }}</strong></div>
           <div><span class="block text-gray-400">QRS</span><strong class="text-gray-800">{{ ecg.qrs_duration }}</strong></div>
           <div><span class="block text-gray-400">QTc</span><strong class="text-gray-800">{{ ecg.qtc }}</strong></div>
        </div>

        <p v-if="ecg.conclusion" class="text-sm text-gray-600 italic border-l-2 border-pink-400 pl-2">
          {{ ecg.conclusion }}
        </p>
      </div>
    </div>
    <p v-else class="text-gray-500 italic text-center py-4 bg-gray-50 rounded-lg">Aucun ECG enregistré.</p>

    <teleport to="body">
      <div v-if="showModal" class="modal-overlay" @click.self="showModal = false">
        <div class="modal-card max-w-4xl max-h-[90vh] overflow-y-auto">
          <div class="flex justify-between mb-6 border-b pb-2">
            <h3 class="text-xl font-bold">{{ form.id ? 'Modifier ECG' : 'Nouvel ECG' }}</h3>
            <button @click="showModal = false"><Icon icon="mdi:close" class="w-6 h-6 text-gray-400" /></button>
          </div>

          <form @submit.prevent="submitForm" class="space-y-6">
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
               <div>
                 <label class="label">Date</label>
                 <input type="date" v-model="form.ecg_date" class="input" required />
               </div>
               <div>
                 <label class="label">Rythme</label>
                 <select v-model="form.rythm" class="input">
                    <option value="SINUSAL">Sinusal</option>
                    <option value="FIBRILLATION ATRIALE">ACFA</option>
                    <option value="FLUTTER ATRIAL">Flutter</option>
                    <option value="ÉLECTROSTIMULÉ">Électro-stimulé</option>
                    <option value="BAV">BAV</option>
                    <option value="AUTRE">Autre</option>
                 </select>
               </div>
               <div>
                 <label class="label">Fréquence (bpm)</label>
                 <input type="number" v-model.number="form.rate" class="input" />
               </div>
            </div>

            <div class="bg-gray-50 p-4 rounded-lg border border-gray-200">
               <h4 class="text-xs font-bold text-gray-500 uppercase mb-3">Mesures (ms / °)</h4>
               <div class="grid grid-cols-5 gap-3">
                  <div><label class="label text-xs">PR</label><input type="number" v-model.number="form.pr_interval" class="input text-sm px-2" /></div>
                  <div><label class="label text-xs">QRS</label><input type="number" v-model.number="form.qrs_duration" class="input text-sm px-2" /></div>
                  <div><label class="label text-xs">QT</label><input type="number" v-model.number="form.qt_interval" class="input text-sm px-2" /></div>
                  <div><label class="label text-xs">QTc</label><input type="number" v-model.number="form.qtc" class="input text-sm px-2" /></div>
                  <div><label class="label text-xs">Axe</label><input type="number" v-model.number="form.axis" class="input text-sm px-2" /></div>
               </div>
            </div>

            <div class="space-y-4">
               <div>
                 <label class="label">Troubles de la Conduction</label>
                 <textarea v-model="form.conduction_disorders" rows="2" class="input" placeholder="BBG, BBD, HBAG..."></textarea>
               </div>
               <div>
                 <label class="label">Hypertrophie</label>
                 <textarea v-model="form.hypertrophy" rows="2" class="input" placeholder="HVG, HAG..."></textarea>
               </div>
               <div>
                 <label class="label">Ischémie / Repolarisation</label>
                 <textarea v-model="form.ischemia_infarction" rows="2" class="input" placeholder="Ondes Q, Sous-décalage..."></textarea>
               </div>
               <div>
                 <label class="label font-bold text-indigo-700">Conclusion</label>
                 <textarea v-model="form.conclusion" rows="2" class="input border-indigo-200 bg-indigo-50/30"></textarea>
               </div>
            </div>

            <div class="flex justify-end gap-3 pt-4 border-t">
               <button type="button" @click="showModal = false" class="btn-secondary">Annuler</button>
               <button type="submit" class="btn-primary">{{ form.id ? 'Mettre à jour' : 'Enregistrer' }}</button>
            </div>
          </form>
        </div>
      </div>
    </teleport>
  </div>
</template>

<style scoped>
@reference '../style.css';
.label { @apply block text-sm font-medium text-gray-700 mb-1; }
.input { @apply w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition text-sm; }
.btn-icon { @apply p-2 rounded-lg transition-colors duration-200; }
.btn-secondary { @apply bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-lg font-medium hover:bg-gray-50 transition; }
.btn-primary { @apply bg-indigo-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-indigo-700 transition; }
.modal-overlay { @apply fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm p-4; }
.modal-card { @apply bg-white rounded-2xl p-6 w-full shadow-2xl; }
</style>
