<script setup lang="ts">
import { ref, computed } from 'vue'
import axios from 'axios'
import { format } from 'date-fns'
import { Icon } from '@iconify/vue'
import type { Patient } from '../types/patient'

const props = defineProps<{
  patient: Patient
}>()

const emit = defineEmits(['refresh-patient'])
const refresh = () => emit('refresh-patient')

// --- State ---
const consultations = computed(() => {
  const list = props.patient?.consultations || []
  return [...list].sort((a, b) =>
    new Date(b.consultation_date).getTime() - new Date(a.consultation_date).getTime()
  )
})

const showModal = ref(false)
const today = new Date().toISOString().split('T')[0]

// --- Form ---
const form = ref({
  id: null as number | null, // ID for editing
  consultation_date: today,
  motif_consultation: [] as number[],
  histoire: '',
  systolic_bp: null as number | null,
  diastolic_bp: null as number | null,
  heart_rate: null as number | null,
  auscultation: 'Bruits du cœur réguliers, pas de souffle.',
  resume: '',
  dispositions: '',

  dyspnea_nyha: 1,
  angina_scc: 1,
  fever: false,
  syncope: false,
  ivg: false,
  ivd: false
})

const resetForm = () => {
  form.value = {
    id: null,
    consultation_date: today,
    motif_consultation: [],
    histoire: '',
    systolic_bp: null,
    diastolic_bp: null,
    heart_rate: null,
    auscultation: 'Bruits du cœur réguliers, pas de souffle.',
    resume: '',
    dispositions: '',
    dyspnea_nyha: 1,
    angina_scc: 1,
    fever: false,
    syncope: false,
    ivg: false,
    ivd: false
  }
}

// --- Actions ---

const formatDate = (d: string) => format(new Date(d), 'dd/MM/yyyy')

const editConsultation = (cons: any) => {
  resetForm()
  form.value = {
    id: cons.id,
    consultation_date: cons.consultation_date, // Ensure this is YYYY-MM-DD
    motif_consultation: [], // Complex mapping skipped per prompt context
    histoire: cons.histoire || '',
    systolic_bp: cons.systolic_bp,
    diastolic_bp: cons.diastolic_bp,
    heart_rate: cons.heart_rate,
    auscultation: cons.auscultation || '',
    resume: cons.resume || '',
    dispositions: cons.dispositions || '',
    dyspnea_nyha: cons.dyspnea_nyha || 1,
    angina_scc: cons.angina_scc || 1,
    fever: cons.fever || false,
    syncope: cons.syncope || false,
    ivg: cons.ivg || false,
    ivd: cons.ivd || false
  }
  showModal.value = true
}

const submitConsultation = async () => {
  try {
    const payload = {
      ...form.value,
      patient_id: props.patient.id,
      systolic_bp: form.value.systolic_bp || 0,
      diastolic_bp: form.value.diastolic_bp || 0,
      heart_rate: form.value.heart_rate || 0,
    }

    if (form.value.id) {
      // UPDATE
      await axios.put(`/consultations/${form.value.id}`, payload)
    } else {
      // CREATE
      await axios.post('/consultations/', payload)
    }

    showModal.value = false
    resetForm()
    refresh()
    alert('Consultation saved successfully')
  } catch (error) {
    console.error(error)
    alert('Error saving consultation')
  }
}

const deleteConsultation = async (id: number) => {
  if(!confirm("Are you sure you want to delete this consultation?")) return
  try {
    await axios.delete(`/consultations/${id}`)
    refresh()
  } catch (error) {
    console.error(error)
    alert('Error deleting consultation')
  }
}

const openPdf = (id: number) => {
  const url = `${axios.defaults.baseURL}/consultations/api/patients/${props.patient.slug}/consultations/${id}/pdf`
  window.open(url, '_blank')
}
</script>

<template>
  <div class="py-6">
    <div class="flex justify-between items-center mb-6 px-1">
      <h2 class="text-2xl font-bold text-gray-800">Consultations</h2>
      <button @click="showModal = true; resetForm()" class="btn-primary">
        <Icon icon="mdi:stethoscope" class="w-5 h-5 mr-2" />
        New Consultation
      </button>
    </div>

    <div v-if="consultations.length" class="space-y-4">
      <div v-for="cons in consultations" :key="cons.id" class="card hover:shadow-md transition bg-white">
        <div class="flex justify-between items-start">

          <div class="space-y-2">
            <div class="flex items-center gap-3">
              <span class="text-lg font-semibold text-indigo-900">
                {{ formatDate(cons.consultation_date) }}
              </span>
              <span v-if="cons.resume" class="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-xs rounded-full border border-indigo-100">
                Conclusion available
              </span>
            </div>

            <div class="text-sm text-gray-600 flex gap-4">
              <span v-if="cons.systolic_bp || cons.diastolic_bp">
                <Icon icon="mdi:heart-pulse" class="inline w-4 h-4 text-red-500 mr-1" />
                BP: {{ cons.systolic_bp }}/{{ cons.diastolic_bp }}
              </span>
              <span v-if="cons.heart_rate">
                <Icon icon="mdi:speedometer" class="inline w-4 h-4 text-orange-500 mr-1" />
                HR: {{ cons.heart_rate }}
              </span>
            </div>

            <p v-if="cons.resume" class="text-gray-500 text-sm line-clamp-2 max-w-2xl">
              {{ cons.resume }}
            </p>
          </div>

          <div class="flex gap-2">
            <button @click="openPdf(cons.id)" class="btn-icon text-blue-600 bg-blue-50 hover:bg-blue-100" title="PDF Report">
              <Icon icon="mdi:file-pdf-box" class="w-5 h-5" />
            </button>

            <button @click="editConsultation(cons)" class="btn-icon text-indigo-600 bg-indigo-50 hover:bg-indigo-100" title="Edit">
              <Icon icon="mdi:pencil" class="w-5 h-5" />
            </button>

            <button @click="deleteConsultation(cons.id)" class="btn-icon text-red-600 bg-red-50 hover:bg-red-100" title="Delete">
              <Icon icon="mdi:trash-can" class="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
    <p v-else class="text-center py-12 text-gray-500 bg-white rounded-xl border border-gray-200">
      <Icon icon="mdi:folder-open-outline" class="w-12 h-12 mx-auto text-gray-300 mb-2" />
      No consultations found for this patient.
    </p>

    <teleport to="body">
      <div v-if="showModal" class="modal-overlay" @click.self="showModal = false">
        <div class="modal-card max-w-4xl w-full max-h-[90vh] overflow-y-auto">

          <div class="flex justify-between items-center mb-6 pb-4 border-b">
            <h3 class="text-xl font-bold text-gray-800">
              {{ form.id ? 'Edit Consultation' : 'New Consultation' }}
            </h3>
            <button @click="showModal = false" class="text-gray-400 hover:text-gray-600">
              <Icon icon="mdi:close" class="w-6 h-6" />
            </button>
          </div>

          <form @submit.prevent="submitConsultation" class="space-y-6">

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label class="label">Date</label>
                <input type="date" v-model="form.consultation_date" required class="input" />
              </div>
            </div>

            <div class="bg-gray-50 p-4 rounded-lg border border-gray-200">
              <h4 class="text-sm font-bold text-gray-700 uppercase mb-3 flex items-center gap-2">
                <Icon icon="mdi:heart-pulse" /> Vitals
              </h4>
              <div class="grid grid-cols-3 gap-4">
                <div>
                  <label class="label">Systolic (TAS)</label>
                  <input type="number" v-model="form.systolic_bp" placeholder="e.g. 120" class="input" />
                </div>
                <div>
                  <label class="label">Diastolic (TAD)</label>
                  <input type="number" v-model="form.diastolic_bp" placeholder="e.g. 80" class="input" />
                </div>
                <div>
                  <label class="label">Heart Rate</label>
                  <input type="number" v-model="form.heart_rate" placeholder="e.g. 72" class="input" />
                </div>
              </div>
            </div>

            <div class="grid grid-cols-1 gap-4">
              <div>
                <label class="label">History / Anamnesis</label>
                <textarea v-model="form.histoire" rows="3" class="input" placeholder="Patient complaints, history of present illness..."></textarea>
              </div>
              <div>
                <label class="label">Auscultation / Physical Exam</label>
                <textarea v-model="form.auscultation" rows="2" class="input"></textarea>
              </div>
            </div>

            <div class="flex flex-wrap gap-4 p-3 bg-gray-50 rounded-lg border border-gray-200">
               <label class="flex items-center space-x-2 cursor-pointer">
                 <input type="checkbox" v-model="form.fever" class="rounded text-indigo-600" />
                 <span class="text-sm">Fever</span>
               </label>
               <label class="flex items-center space-x-2 cursor-pointer">
                 <input type="checkbox" v-model="form.syncope" class="rounded text-indigo-600" />
                 <span class="text-sm">Syncope</span>
               </label>
               <label class="flex items-center space-x-2 cursor-pointer">
                 <input type="checkbox" v-model="form.ivg" class="rounded text-indigo-600" />
                 <span class="text-sm">IVG (Left HF)</span>
               </label>
               <label class="flex items-center space-x-2 cursor-pointer">
                 <input type="checkbox" v-model="form.ivd" class="rounded text-indigo-600" />
                 <span class="text-sm">IVD (Right HF)</span>
               </label>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label class="label font-bold text-indigo-700">Conclusion / Résumé</label>
                <textarea v-model="form.resume" rows="4" class="input bg-indigo-50/30 border-indigo-200" placeholder="Summary of findings..."></textarea>
              </div>
              <div>
                <label class="label font-bold text-orange-700">Dispositions / Treatment</label>
                <textarea v-model="form.dispositions" rows="4" class="input bg-orange-50/30 border-orange-200" placeholder="Plan, prescriptions adjustment..."></textarea>
              </div>
            </div>

            <div class="flex justify-end gap-3 pt-4 border-t">
              <button type="button" @click="showModal = false" class="btn-secondary">Cancel</button>
              <button type="submit" class="btn-primary">
                {{ form.id ? 'Update' : 'Save' }}
              </button>
            </div>

          </form>
        </div>
      </div>
    </teleport>
  </div>
</template>

<style scoped>
@reference '../style.css';

.label {
  @apply block text-sm font-medium text-gray-700 mb-1;
}
.input {
  @apply w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition;
}
.btn-icon {
  @apply p-2 rounded-lg transition-colors duration-200;
}
.btn-primary {
  @apply bg-indigo-600 text-white px-5 py-2 rounded-lg font-medium hover:bg-indigo-700 transition flex items-center;
}
.btn-secondary {
  @apply bg-gray-200 text-gray-800 px-5 py-2 rounded-lg font-medium hover:bg-gray-300 transition;
}
.modal-overlay {
  @apply fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm p-4;
}
.modal-card {
  @apply bg-white rounded-2xl p-8 shadow-2xl border border-gray-100;
}
.card {
  @apply rounded-xl shadow-sm p-5 border border-gray-100;
}
</style>

<!-- <script setup lang="ts"> -->
<!-- import { ref, computed } from 'vue' -->
<!-- import axios from 'axios' -->
<!-- import { format } from 'date-fns' -->
<!-- import { Icon } from '@iconify/vue' -->
<!-- import type { Patient } from '../types/patient' -->

<!-- const props = defineProps<{ -->
  <!-- patient: Patient -->
<!-- }>() -->

<!-- const emit = defineEmits(['refresh-patient']) -->
<!-- const refresh = () => emit('refresh-patient') -->

<!-- // --- State --- -->
<!-- // Safe access to consultations from the patient prop -->
<!-- const consultations = computed(() => { -->
  <!-- const list = props.patient?.consultations || [] -->
  <!-- // Sort by date descending -->
  <!-- return [...list].sort((a, b) => -->
    <!-- new Date(b.consultation_date).getTime() - new Date(a.consultation_date).getTime() -->
  <!-- ) -->
<!-- }) -->

<!-- const showModal = ref(false) -->
<!-- const today = new Date().toISOString().split('T')[0] -->

<!-- // --- Form --- -->
<!-- // Initialize with defaults matching schemas.py -->
<!-- const form = ref({ -->
  <!-- consultation_date: today, -->
  <!-- motif_consultation: [] as number[], // IDs of motifs (if you have a motif selector, otherwise simplistic) -->
  <!-- histoire: '', // History/Anamnesis -->
  <!-- systolic_bp: null as number | null, -->
  <!-- diastolic_bp: null as number | null, -->
  <!-- heart_rate: null as number | null, -->
  <!-- auscultation: 'Bruits du cœur réguliers, pas de souffle.', -->
  <!-- resume: '', // Conclusion -->
  <!-- dispositions: '', // Plan/Treatment -->

  <!-- // Flags (Cardio specific) -->
  <!-- dyspnea_nyha: 1, -->
  <!-- angina_scc: 1, -->
  <!-- fever: false, -->
  <!-- syncope: false, -->
  <!-- ivg: false, -->
  <!-- ivd: false -->
<!-- }) -->

<!-- const resetForm = () => { -->
  <!-- form.value = { -->
    <!-- consultation_date: today, -->
    <!-- motif_consultation: [], -->
    <!-- histoire: '', -->
    <!-- systolic_bp: null, -->
    <!-- diastolic_bp: null, -->
    <!-- heart_rate: null, -->
    <!-- auscultation: 'Bruits du cœur réguliers, pas de souffle.', -->
    <!-- resume: '', -->
    <!-- dispositions: '', -->
    <!-- dyspnea_nyha: 1, -->
    <!-- angina_scc: 1, -->
    <!-- fever: false, -->
    <!-- syncope: false, -->
    <!-- ivg: false, -->
    <!-- ivd: false -->
  <!-- } -->
<!-- } -->

<!-- // --- Actions --- -->

<!-- const formatDate = (d: string) => format(new Date(d), 'dd/MM/yyyy') -->

<!-- const createConsultation = async () => { -->
  <!-- try { -->
    <!-- const payload = { -->
      <!-- ...form.value, -->
      <!-- patient_id: props.patient.id, -->
      <!-- // Backend expects ints for BP/HR, handle empty strings from inputs -->
      <!-- systolic_bp: form.value.systolic_bp || 0, -->
      <!-- diastolic_bp: form.value.diastolic_bp || 0, -->
      <!-- heart_rate: form.value.heart_rate || 0, -->
    <!-- } -->

    <!-- await axios.post('/consultations/', payload) -->
    <!-- showModal.value = false -->
    <!-- resetForm() -->
    <!-- refresh() -->
    <!-- alert('Consultation created successfully') -->
  <!-- } catch (error) { -->
    <!-- console.error(error) -->
    <!-- alert('Error creating consultation') -->
  <!-- } -->
<!-- } -->

<!-- const deleteConsultation = async (id: number) => { -->
  <!-- if(!confirm("Are you sure you want to delete this consultation?")) return -->
  <!-- try { -->
    <!-- await axios.delete(`/consultations/${id}`) -->
    <!-- refresh() -->
  <!-- } catch (error) { -->
    <!-- console.error(error) -->
    <!-- alert('Error deleting consultation') -->
  <!-- } -->
<!-- } -->

<!-- const openPdf = (id: number) => { -->
  <!-- // Matches router.py: /consultations/api/patients/{slug}/consultations/{id}/pdf -->
  <!-- const url = `${axios.defaults.baseURL}/consultations/api/patients/${props.patient.slug}/consultations/${id}/pdf` -->
  <!-- window.open(url, '_blank') -->
<!-- } -->
<!-- </script> -->

<!-- <template> -->
  <!-- <div class="py-6"> -->
    <!-- <div class="flex justify-between items-center mb-6 px-1"> -->
      <!-- <h2 class="text-2xl font-bold text-gray-800">Consultations</h2> -->
      <!-- <button @click="showModal = true; resetForm()" class="btn-primary"> -->
        <!-- <Icon icon="mdi:stethoscope" class="w-5 h-5 mr-2" /> -->
        <!-- New Consultation -->
      <!-- </button> -->
    <!-- </div> -->

    <!-- <div v-if="consultations.length" class="space-y-4"> -->
      <!-- <div v-for="cons in consultations" :key="cons.id" class="card hover:shadow-md transition bg-white"> -->
        <!-- <div class="flex justify-between items-start"> -->

          <!-- <div class="space-y-2"> -->
            <!-- <div class="flex items-center gap-3"> -->
              <!-- <span class="text-lg font-semibold text-indigo-900"> -->
                <!-- {{ formatDate(cons.consultation_date) }} -->
              <!-- </span> -->
              <!-- <span v-if="cons.resume" class="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-xs rounded-full border border-indigo-100"> -->
                <!-- Conclusion available -->
              <!-- </span> -->
            <!-- </div> -->

            <!-- <div class="text-sm text-gray-600 flex gap-4"> -->
              <!-- <span v-if="cons.systolic_bp || cons.diastolic_bp"> -->
                <!-- <Icon icon="mdi:heart-pulse" class="inline w-4 h-4 text-red-500 mr-1" /> -->
                <!-- BP: {{ cons.systolic_bp }}/{{ cons.diastolic_bp }} -->
              <!-- </span> -->
              <!-- <span v-if="cons.heart_rate"> -->
                <!-- <Icon icon="mdi:speedometer" class="inline w-4 h-4 text-orange-500 mr-1" /> -->
                <!-- HR: {{ cons.heart_rate }} -->
              <!-- </span> -->
            <!-- </div> -->

            <!-- <p v-if="cons.resume" class="text-gray-500 text-sm line-clamp-2 max-w-2xl"> -->
              <!-- {{ cons.resume }} -->
            <!-- </p> -->
          <!-- </div> -->

          <!-- <div class="flex gap-2"> -->
            <!-- <button @click="openPdf(cons.id)" class="btn-icon text-blue-600 bg-blue-50 hover:bg-blue-100" title="PDF Report"> -->
              <!-- <Icon icon="mdi:file-pdf-box" class="w-5 h-5" /> -->
            <!-- </button> -->
            <!-- <button @click="deleteConsultation(cons.id)" class="btn-icon text-red-600 bg-red-50 hover:bg-red-100" title="Delete"> -->
              <!-- <Icon icon="mdi:trash-can" class="w-5 h-5" /> -->
            <!-- </button> -->
          <!-- </div> -->
        <!-- </div> -->
      <!-- </div> -->
    <!-- </div> -->
    <!-- <p v-else class="text-center py-12 text-gray-500 bg-white rounded-xl border border-gray-200"> -->
      <!-- <Icon icon="mdi:folder-open-outline" class="w-12 h-12 mx-auto text-gray-300 mb-2" /> -->
      <!-- No consultations found for this patient. -->
    <!-- </p> -->

    <!-- <teleport to="body"> -->
      <!-- <div v-if="showModal" class="modal-overlay" @click.self="showModal = false"> -->
        <!-- <div class="modal-card max-w-4xl w-full max-h-[90vh] overflow-y-auto"> -->

          <!-- <div class="flex justify-between items-center mb-6 pb-4 border-b"> -->
            <!-- <h3 class="text-xl font-bold text-gray-800">New Consultation</h3> -->
            <!-- <button @click="showModal = false" class="text-gray-400 hover:text-gray-600"> -->
              <!-- <Icon icon="mdi:close" class="w-6 h-6" /> -->
            <!-- </button> -->
          <!-- </div> -->

          <!-- <form @submit.prevent="createConsultation" class="space-y-6"> -->

            <!-- <div class="grid grid-cols-1 md:grid-cols-2 gap-4"> -->
              <!-- <div> -->
                <!-- <label class="label">Date</label> -->
                <!-- <input type="date" v-model="form.consultation_date" required class="input" /> -->
              <!-- </div> -->
              <!-- </div> -->

            <!-- <div class="bg-gray-50 p-4 rounded-lg border border-gray-200"> -->
              <!-- <h4 class="text-sm font-bold text-gray-700 uppercase mb-3 flex items-center gap-2"> -->
                <!-- <Icon icon="mdi:heart-pulse" /> Vitals -->
              <!-- </h4> -->
              <!-- <div class="grid grid-cols-3 gap-4"> -->
                <!-- <div> -->
                  <!-- <label class="label">Systolic (TAS)</label> -->
                  <!-- <input type="number" v-model="form.systolic_bp" placeholder="e.g. 120" class="input" /> -->
                <!-- </div> -->
                <!-- <div> -->
                  <!-- <label class="label">Diastolic (TAD)</label> -->
                  <!-- <input type="number" v-model="form.diastolic_bp" placeholder="e.g. 80" class="input" /> -->
                <!-- </div> -->
                <!-- <div> -->
                  <!-- <label class="label">Heart Rate</label> -->
                  <!-- <input type="number" v-model="form.heart_rate" placeholder="e.g. 72" class="input" /> -->
                <!-- </div> -->
              <!-- </div> -->
            <!-- </div> -->

            <!-- <div class="grid grid-cols-1 gap-4"> -->
              <!-- <div> -->
                <!-- <label class="label">History / Anamnesis</label> -->
                <!-- <textarea v-model="form.histoire" rows="3" class="input" placeholder="Patient complaints, history of present illness..."></textarea> -->
              <!-- </div> -->
              <!-- <div> -->
                <!-- <label class="label">Auscultation / Physical Exam</label> -->
                <!-- <textarea v-model="form.auscultation" rows="2" class="input"></textarea> -->
              <!-- </div> -->
            <!-- </div> -->

            <!-- <div class="flex flex-wrap gap-4 p-3 bg-gray-50 rounded-lg border border-gray-200"> -->
               <!-- <label class="flex items-center space-x-2 cursor-pointer"> -->
                 <!-- <input type="checkbox" v-model="form.fever" class="rounded text-indigo-600" /> -->
                 <!-- <span class="text-sm">Fever</span> -->
               <!-- </label> -->
               <!-- <label class="flex items-center space-x-2 cursor-pointer"> -->
                 <!-- <input type="checkbox" v-model="form.syncope" class="rounded text-indigo-600" /> -->
                 <!-- <span class="text-sm">Syncope</span> -->
               <!-- </label> -->
               <!-- <label class="flex items-center space-x-2 cursor-pointer"> -->
                 <!-- <input type="checkbox" v-model="form.ivg" class="rounded text-indigo-600" /> -->
                 <!-- <span class="text-sm">IVG (Left HF)</span> -->
               <!-- </label> -->
               <!-- <label class="flex items-center space-x-2 cursor-pointer"> -->
                 <!-- <input type="checkbox" v-model="form.ivd" class="rounded text-indigo-600" /> -->
                 <!-- <span class="text-sm">IVD (Right HF)</span> -->
               <!-- </label> -->
            <!-- </div> -->

            <!-- <div class="grid grid-cols-1 md:grid-cols-2 gap-4"> -->
              <!-- <div> -->
                <!-- <label class="label font-bold text-indigo-700">Conclusion / Résumé</label> -->
                <!-- <textarea v-model="form.resume" rows="4" class="input bg-indigo-50/30 border-indigo-200" placeholder="Summary of findings..."></textarea> -->
              <!-- </div> -->
              <!-- <div> -->
                <!-- <label class="label font-bold text-orange-700">Dispositions / Treatment</label> -->
                <!-- <textarea v-model="form.dispositions" rows="4" class="input bg-orange-50/30 border-orange-200" placeholder="Plan, prescriptions adjustment..."></textarea> -->
              <!-- </div> -->
            <!-- </div> -->

            <!-- <div class="flex justify-end gap-3 pt-4 border-t"> -->
              <!-- <button type="button" @click="showModal = false" class="btn-secondary">Cancel</button> -->
              <!-- <button type="submit" class="btn-primary">Save Consultation</button> -->
            <!-- </div> -->

          <!-- </form> -->
        <!-- </div> -->
      <!-- </div> -->
    <!-- </teleport> -->
  <!-- </div> -->
<!-- </template> -->

<!-- <style scoped> -->
<!-- @reference '../style.css'; -->

<!-- .label { -->
  <!-- @apply block text-sm font-medium text-gray-700 mb-1; -->
<!-- } -->
<!-- .input { -->
  <!-- @apply w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition; -->
<!-- } -->
<!-- .btn-icon { -->
  <!-- @apply p-2 rounded-lg transition-colors duration-200; -->
<!-- } -->
<!-- .btn-primary { -->
  <!-- @apply bg-indigo-600 text-white px-5 py-2 rounded-lg font-medium hover:bg-indigo-700 transition flex items-center; -->
<!-- } -->
<!-- .btn-secondary { -->
  <!-- @apply bg-gray-200 text-gray-800 px-5 py-2 rounded-lg font-medium hover:bg-gray-300 transition; -->
<!-- } -->
<!-- .modal-overlay { -->
  <!-- @apply fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm p-4; -->
<!-- } -->
<!-- .modal-card { -->
  <!-- @apply bg-white rounded-2xl p-8 shadow-2xl border border-gray-100; -->
<!-- } -->
<!-- .card { -->
  <!-- @apply rounded-xl shadow-sm p-5 border border-gray-100; -->
<!-- } -->
<!-- </style> -->
