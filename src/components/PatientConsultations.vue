<script setup lang="ts">
import { ref, computed } from 'vue'
import axios from 'axios'
import { format } from 'date-fns'
import { toast } from 'vue3-toastify';
import { Icon } from '@iconify/vue'
import type { Patient } from '../types/patient'
import PatientCorrespondance from './PatientCorrespondance.vue'
import PatientECG from './PatientECG.vue'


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
  id: null as number | null,
  consultation_date: today,
  motif_consultation: [] as number[],

  // General & Clinical
  histoire: '',
  systolic_bp: null as number | null,
  diastolic_bp: null as number | null,
  heart_rate: null as number | null,
  auscultation: 'Bruits du cœur réguliers, pas de souffle.',
  pulse: '',

  // Clinical Flags
  dyspnea_nyha: 1,
  angina_scc: 1,
  fever: false,
  syncope: false,
  ivg: false,
  ivd: false,

  // ECG (Updated)
  rythm: 'SINUSAL', // Default to Enum value
  freq: 70,
  bundle_block: '',
  corrected_qt: 400,
  ecg_conclusion: '', // <--- New Field

  // Imaging
  telethorax: '',
  echocoeur: '',
  date_echo: today,
  eto: '',
  fevg: null as number | null,

  // Conclusion
  resume: '',
  dispositions: '',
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
    pulse: '',
    dyspnea_nyha: 1,
    angina_scc: 1,
    fever: false,
    syncope: false,
    ivg: false,
    ivd: false,

    // ECG Reset
    rythm: 'SINUSAL',
    freq: 70,
    bundle_block: '',
    corrected_qt: 400,
    ecg_conclusion: '',

    telethorax: '',
    echocoeur: '',
    date_echo: today,
    eto: '',
    fevg: null,
    resume: '',
    dispositions: '',
  }
}

// --- Actions ---

const formatDate = (d: string) => format(new Date(d), 'dd/MM/yyyy')

const editConsultation = (cons: any) => {
  resetForm()
  form.value = {
    id: cons.id,
    consultation_date: cons.consultation_date,
    motif_consultation: [],
    histoire: cons.histoire || '',
    systolic_bp: cons.systolic_bp,
    diastolic_bp: cons.diastolic_bp,
    heart_rate: cons.heart_rate,
    auscultation: cons.auscultation || '',
    pulse: cons.pulse || '',
    dyspnea_nyha: cons.dyspnea_nyha || 1,
    angina_scc: cons.angina_scc || 1,
    fever: cons.fever || false,
    syncope: cons.syncope || false,
    ivg: cons.ivg || false,
    ivd: cons.ivd || false,

    // ECG Map
    rythm: cons.rythm || 'SINUSAL',
    freq: cons.freq || 70,
    bundle_block: cons.bundle_block || '',
    corrected_qt: cons.corrected_qt || 400,
    ecg_conclusion: cons.ecg_conclusion || '',

    telethorax: cons.telethorax || '',
    echocoeur: cons.echocoeur || '',
    date_echo: cons.date_echo || today,
    eto: cons.eto || '',
    fevg: cons.fevg,

    resume: cons.resume || '',
    dispositions: cons.dispositions || '',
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
      bundle_block: form.value.bundle_block || null,
      ecg_conclusion: form.value.ecg_conclusion || null,
    }

    if (form.value.id) {
      await axios.put(`/consultations/${form.value.id}`, payload)
    } else {
      await axios.post('/consultations/', payload)
    }

    showModal.value = false
    resetForm()
    refresh()
    toast.success('Consultation sauvegardée')
  } catch (error) {
    console.error(error)
    toast.error('Erreur lors de la sauvegarde de la consultation')
  }
}

const deleteConsultation = async (id: number) => {
  if(!confirm("Are you sure you want to delete this consultation?")) return
  try {
    await axios.delete(`/consultations/${id}`)
    refresh()
  } catch (error) {
    console.error(error)
    toast.error('Error deleting consultation')
  }
}

// 1. Add this helper function
const getApiUrl = (path: string) => {
  const baseURL = axios.defaults.baseURL || ''
  return `${baseURL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`
}

// 2. Update openPdf to take an ID and build the specific URL
const openPdf = async (id: number) => {
  try {
    // Construct the specific URL for Consultations
    const path = `/consultations/api/patients/${props.patient.slug}/consultations/${id}/pdf`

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

//const openPdf = (id: number) => {
//  const url = `${axios.defaults.baseURL}/consultations/api/patients/${props.patient.slug}/consultations/${id}/pdf`
//  window.open(url, '_blank')
// }

</script>

<template>
  <div class="py-6">
    <div class="flex justify-between items-center mb-6 px-1">
      <h2 class="text-2xl font-bold text-gray-800">Consultations</h2>

      <button
        @click="showModal = true; resetForm()"
        class="flex items-center gap-2 px-4 py-2 text-cyan-700 bg-cyan-50 hover:bg-cyan-100 hover:text-cyan-800 border border-cyan-200 rounded-lg transition-colors shadow-sm font-medium"
      >
        <Icon icon="mdi:stethoscope" class="w-5 h-5" />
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
              <span v-if="cons.rythm">
                <Icon icon="mdi:heart-flash" class="inline w-4 h-4 text-cyan-500 mr-1" />
                {{ cons.rythm }}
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
    <div class="py-6">
        <PatientCorrespondance :patient="patient" @refresh-patient="refresh" />
         <PatientECG :patient="patient" @refresh-patient="refresh" />
    </div>

    <teleport to="body">
      <div v-if="showModal" class="modal-overlay" @click.self="showModal = false">
        <div class="modal-card max-w-5xl w-full max-h-[95vh] overflow-y-auto">

          <div class="flex justify-between items-center mb-6 pb-4 border-b sticky top-0 bg-white z-10 pt-2">
            <h3 class="text-xl font-bold text-gray-800">
              {{ form.id ? 'Edit Consultation' : 'New Consultation' }}
            </h3>
            <button @click="showModal = false" class="text-gray-400 hover:text-gray-600">
              <Icon icon="mdi:close" class="w-6 h-6" />
            </button>
          </div>

          <form @submit.prevent="submitConsultation" class="space-y-8 px-2">

            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label class="label">Date</label>
                <input type="date" v-model="form.consultation_date" required class="input" />
              </div>
            </div>

            <div class="border-t pt-4">
              <h4 class="section-title"><Icon icon="mdi:doctor" /> Examen Clinique</h4>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                <div class="bg-gray-50 p-4 rounded-lg border border-gray-200">
                  <h5 class="text-xs font-bold text-gray-500 uppercase mb-3">Constantes</h5>
                  <div class="grid grid-cols-3 gap-3">
                    <div>
                      <label class="label text-xs">TAS (mmHg)</label>
                      <input type="number" v-model="form.systolic_bp" class="input text-sm" />
                    </div>
                    <div>
                      <label class="label text-xs">TAD (mmHg)</label>
                      <input type="number" v-model="form.diastolic_bp" class="input text-sm" />
                    </div>
                    <div>
                      <label class="label text-xs">FC (bpm)</label>
                      <input type="number" v-model="form.heart_rate" class="input text-sm" />
                    </div>
                  </div>
                </div>

                <div class="grid grid-cols-2 gap-3">
                   <div>
                      <label class="label text-xs">Dyspnée (NYHA)</label>
                      <select v-model="form.dyspnea_nyha" class="input text-sm">
                        <option :value="1">Stade I</option>
                        <option :value="2">Stade II</option>
                        <option :value="3">Stade III</option>
                        <option :value="4">Stade IV</option>
                      </select>
                   </div>
                   <div>
                      <label class="label text-xs">Angor (CCS)</label>
                      <select v-model="form.angina_scc" class="input text-sm">
                        <option :value="1">Stade I</option>
                        <option :value="2">Stade II</option>
                        <option :value="3">Stade III</option>
                        <option :value="4">Stade IV</option>
                      </select>
                   </div>
                </div>
              </div>

              <div class="grid grid-cols-1 gap-4 mb-4">
                <div>
                  <label class="label">Histoire / Anamnèse</label>
                  <textarea v-model="form.histoire" rows="2" class="input"></textarea>
                </div>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label class="label">Auscultation</label>
                    <textarea v-model="form.auscultation" rows="2" class="input"></textarea>
                  </div>
                  <div>
                    <label class="label">Pouls Périphériques</label>
                    <input type="text" v-model="form.pulse" class="input" placeholder="Perçus, diminués..." />
                  </div>
                </div>
              </div>

              <div class="flex flex-wrap gap-4 p-3 bg-gray-50 rounded-lg border border-gray-200">
                 <label class="checkbox-label"><input type="checkbox" v-model="form.fever" /> Fièvre</label>
                 <label class="checkbox-label"><input type="checkbox" v-model="form.syncope" /> Syncope</label>
                 <label class="checkbox-label"><input type="checkbox" v-model="form.ivg" /> IVG (Gauche)</label>
                 <label class="checkbox-label"><input type="checkbox" v-model="form.ivd" /> IVD (Droite)</label>
              </div>
            </div>

            <div class="border-t pt-4">
              <h4 class="section-title"><Icon icon="mdi:heart-pulse" /> ECG</h4>

              <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                <div class="col-span-2 md:col-span-1">
                  <label class="label text-xs">Rythme</label>
                  <select v-model="form.rythm" class="input text-sm">
                    <option value="SINUSAL">Sinusal</option>
                    <option value="FIBRILLATION ATRIALE">ACFA</option>
                    <option value="FLUTTER ATRIAL">Flutter</option>
                    <option value="ÉLECTROSTIMULÉ">Électro-stimulé</option>
                    <option value="BAV">BAV</option>
                    <option value="AUTRE">Autre</option>
                  </select>
                </div>
                <div>
                  <label class="label text-xs">Fréquence (/min)</label>
                  <input type="number" v-model="form.freq" class="input text-sm" />
                </div>
                <div>
                  <label class="label text-xs">QT Corrigé (ms)</label>
                  <input type="number" v-model="form.corrected_qt" class="input text-sm" />
                </div>
                <div>
                  <label class="label text-xs">Bloc de Branche</label>
                  <select v-model="form.bundle_block" class="input text-sm">
                    <option value="">Aucun</option>
                    <option value="G">Gauche (BBG)</option>
                    <option value="D">Droit (BBD)</option>
                  </select>
                </div>
              </div>

              <div>
                 <label class="label text-xs">Conclusion ECG</label>
                 <textarea v-model="form.ecg_conclusion" rows="2" class="input" placeholder="Anomalies de repolarisation, ischémie, hypertrophie..."></textarea>
              </div>
            </div>

            <div class="border-t pt-4">
              <h4 class="section-title"><Icon icon="mdi:radiology" /> Imagerie</h4>
              <div class="grid grid-cols-1 gap-4">
                <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                   <div class="md:col-span-2">
                      <label class="label">Échocardiographie</label>
                      <textarea v-model="form.echocoeur" rows="2" class="input" placeholder="Compte rendu écho..."></textarea>
                   </div>
                   <div>
                      <label class="label">Date Écho</label>
                      <input type="date" v-model="form.date_echo" class="input" />
                      <label class="label mt-2">FEVG (%)</label>
                      <input type="number" v-model="form.fevg" class="input" />
                   </div>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                   <div>
                      <label class="label">ETO</label>
                      <textarea v-model="form.eto" rows="2" class="input"></textarea>
                   </div>
                   <div>
                      <label class="label">Téléthorax</label>
                      <textarea v-model="form.telethorax" rows="2" class="input"></textarea>
                   </div>
                </div>
              </div>
            </div>

            <div class="border-t pt-4 bg-gray-50/50 p-4 rounded-lg">
              <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label class="label font-bold text-indigo-700">Conclusion / Résumé</label>
                  <textarea v-model="form.resume" rows="4" class="input bg-white border-indigo-200" placeholder="Synthèse du dossier..."></textarea>
                </div>
                <div>
                  <label class="label font-bold text-orange-700">Dispositions / Traitement</label>
                  <textarea v-model="form.dispositions" rows="4" class="input bg-white border-orange-200" placeholder="CAT, modifications thérapeutiques..."></textarea>
                </div>
              </div>
            </div>

            <div class="flex justify-end gap-3 pt-4 border-t pb-4">
              <button type="button" @click="showModal = false" class="btn-secondary">Annuler</button>
              <button type="submit" class="btn-primary">
                {{ form.id ? 'Mettre à jour' : 'Enregistrer' }}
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

.label { @apply block text-sm font-medium text-gray-700 mb-1; }
.input { @apply w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition text-sm; }
.checkbox-label { @apply flex items-center gap-2 text-sm text-gray-700 cursor-pointer select-none; }
.section-title { @apply text-base font-bold text-gray-800 mb-3 flex items-center gap-2 uppercase tracking-wide; }
.btn-icon { @apply p-2 rounded-lg transition-colors duration-200; }
.btn-primary { @apply bg-indigo-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-indigo-700 transition flex items-center shadow-sm; }
.btn-secondary { @apply bg-gray-200 text-gray-800 px-6 py-2.5 rounded-lg font-medium hover:bg-gray-300 transition; }
.modal-overlay { @apply fixed inset-0 bg-black/60 flex items-center justify-center z-50 backdrop-blur-sm p-4; }
.modal-card { @apply bg-white rounded-2xl shadow-2xl border border-gray-100; }
.card { @apply rounded-xl shadow-sm p-5 border border-gray-100; }
</style>


<!-- <script setup lang="ts"> -->
<!-- import { ref, computed } from 'vue' -->
<!-- import axios from 'axios' -->
<!-- import { format } from 'date-fns' -->
<!-- import { toast } from 'vue3-toastify'; -->
<!-- import { Icon } from '@iconify/vue' -->
<!-- import type { Patient } from '../types/patient' -->
<!-- import PatientCorrespondance from './PatientCorrespondance.vue' // <--- ADD IMPORT -->


<!-- const props = defineProps<{ -->
  <!-- patient: Patient -->
<!-- }>() -->

<!-- const emit = defineEmits(['refresh-patient']) -->
<!-- const refresh = () => emit('refresh-patient') -->

<!-- // --- State --- -->
<!-- const consultations = computed(() => { -->
  <!-- const list = props.patient?.consultations || [] -->
  <!-- return [...list].sort((a, b) => -->
    <!-- new Date(b.consultation_date).getTime() - new Date(a.consultation_date).getTime() -->
  <!-- ) -->
<!-- }) -->

<!-- const showModal = ref(false) -->
<!-- const today = new Date().toISOString().split('T')[0] -->

<!-- // --- Form --- -->
<!-- const form = ref({ -->
  <!-- id: null as number | null, -->
  <!-- consultation_date: today, -->
  <!-- motif_consultation: [] as number[], -->

  <!-- // General & Clinical -->
  <!-- histoire: '', -->
  <!-- systolic_bp: null as number | null, -->
  <!-- diastolic_bp: null as number | null, -->
  <!-- heart_rate: null as number | null, -->
  <!-- auscultation: 'Bruits du cœur réguliers, pas de souffle.', -->
  <!-- pulse: '', -->

  <!-- // Clinical Flags -->
  <!-- dyspnea_nyha: 1, -->
  <!-- angina_scc: 1, -->
  <!-- fever: false, -->
  <!-- syncope: false, -->
  <!-- ivg: false, -->
  <!-- ivd: false, -->

  <!-- // ECG -->
  <!-- rythm: 'S', // Default Sinusal -->
  <!-- freq: 70, -->
  <!-- bundle_block: '', -->
  <!-- hypertrophy: false, -->
  <!-- necrosis: '', -->
  <!-- ischaemia: '', -->
  <!-- lesion: '', -->
  <!-- t_inversion: '', -->
  <!-- corrected_qt: 400, -->

  <!-- // Imaging -->
  <!-- telethorax: '', -->
  <!-- echocoeur: '', -->
  <!-- date_echo: today, -->
  <!-- eto: '', -->
  <!-- fevg: null as number | null, -->

  <!-- // Conclusion -->
  <!-- resume: '', -->
  <!-- dispositions: '', -->
<!-- }) -->

<!-- const resetForm = () => { -->
  <!-- form.value = { -->
    <!-- id: null, -->
    <!-- consultation_date: today, -->
    <!-- motif_consultation: [], -->
    <!-- histoire: '', -->
    <!-- systolic_bp: null, -->
    <!-- diastolic_bp: null, -->
    <!-- heart_rate: null, -->
    <!-- auscultation: 'Bruits du cœur réguliers, pas de souffle.', -->
    <!-- pulse: '', -->
    <!-- dyspnea_nyha: 1, -->
    <!-- angina_scc: 1, -->
    <!-- fever: false, -->
    <!-- syncope: false, -->
    <!-- ivg: false, -->
    <!-- ivd: false, -->
    <!-- rythm: 'S', -->
    <!-- freq: 70, -->
    <!-- bundle_block: '', -->
    <!-- hypertrophy: false, -->
    <!-- necrosis: '', -->
    <!-- ischaemia: '', -->
    <!-- lesion: '', -->
    <!-- t_inversion: '', -->
    <!-- corrected_qt: 400, -->
    <!-- telethorax: '', -->
    <!-- echocoeur: '', -->
    <!-- date_echo: today, -->
    <!-- eto: '', -->
    <!-- fevg: null, -->
    <!-- resume: '', -->
    <!-- dispositions: '', -->
  <!-- } -->
<!-- } -->

<!-- // --- Actions --- -->

<!-- const formatDate = (d: string) => format(new Date(d), 'dd/MM/yyyy') -->

<!-- const editConsultation = (cons: any) => { -->
  <!-- resetForm() -->
  <!-- form.value = { -->
    <!-- id: cons.id, -->
    <!-- consultation_date: cons.consultation_date, -->
    <!-- motif_consultation: [], -->
    <!-- histoire: cons.histoire || '', -->
    <!-- systolic_bp: cons.systolic_bp, -->
    <!-- diastolic_bp: cons.diastolic_bp, -->
    <!-- heart_rate: cons.heart_rate, -->
    <!-- auscultation: cons.auscultation || '', -->
    <!-- pulse: cons.pulse || '', -->
    <!-- dyspnea_nyha: cons.dyspnea_nyha || 1, -->
    <!-- angina_scc: cons.angina_scc || 1, -->
    <!-- fever: cons.fever || false, -->
    <!-- syncope: cons.syncope || false, -->
    <!-- ivg: cons.ivg || false, -->
    <!-- ivd: cons.ivd || false, -->

    <!-- rythm: cons.rythm || 'S', -->
    <!-- freq: cons.freq || 70, -->
    <!-- bundle_block: cons.bundle_block || '', -->
    <!-- hypertrophy: cons.hypertrophy || false, -->
    <!-- necrosis: cons.necrosis || '', -->
    <!-- ischaemia: cons.ischaemia || '', -->
    <!-- lesion: cons.lesion || '', -->
    <!-- t_inversion: cons.t_inversion || '', -->
    <!-- corrected_qt: cons.corrected_qt || 400, -->

    <!-- telethorax: cons.telethorax || '', -->
    <!-- echocoeur: cons.echocoeur || '', -->
    <!-- date_echo: cons.date_echo || today, -->
    <!-- eto: cons.eto || '', -->
    <!-- fevg: cons.fevg, -->

    <!-- resume: cons.resume || '', -->
    <!-- dispositions: cons.dispositions || '', -->
  <!-- } -->
  <!-- showModal.value = true -->
<!-- } -->

<!-- const submitConsultation = async () => { -->
  <!-- try { -->
    <!-- const payload = { -->
      <!-- ...form.value, -->
      <!-- patient_id: props.patient.id, -->
      <!-- systolic_bp: form.value.systolic_bp || 0, -->
      <!-- diastolic_bp: form.value.diastolic_bp || 0, -->
      <!-- heart_rate: form.value.heart_rate || 0, -->
      <!-- bundle_block: form.value.bundle_block || null, -->
      <!-- necrosis: form.value.necrosis || null, -->
      <!-- ischaemia: form.value.ischaemia || null, -->
      <!-- lesion: form.value.lesion || null, -->
      <!-- t_inversion: form.value.t_inversion || null, -->
    <!-- } -->

    <!-- if (form.value.id) { -->
      <!-- await axios.put(`/consultations/${form.value.id}`, payload) -->
    <!-- } else { -->
      <!-- await axios.post('/consultations/', payload) -->
    <!-- } -->

    <!-- showModal.value = false -->
    <!-- resetForm() -->
    <!-- refresh() -->
    <!-- toast.success('Consultation sauvegardée') -->
  <!-- } catch (error) { -->
    <!-- console.error(error) -->
    <!-- toast.error('Erreur lors de la sauvegarde de la consultation') -->
  <!-- } -->
<!-- } -->

<!-- const deleteConsultation = async (id: number) => { -->
  <!-- if(!confirm("Are you sure you want to delete this consultation?")) return -->
  <!-- try { -->
    <!-- await axios.delete(`/consultations/${id}`) -->
    <!-- refresh() -->
  <!-- } catch (error) { -->
    <!-- console.error(error) -->
    <!-- toast.error('Error deleting consultation') -->
  <!-- } -->
<!-- } -->

<!-- const openPdf = (id: number) => { -->
  <!-- const url = `${axios.defaults.baseURL}/consultations/api/patients/${props.patient.slug}/consultations/${id}/pdf` -->
  <!-- window.open(url, '_blank') -->
<!-- } -->
<!-- </script> -->

<!-- <template> -->
  <!-- <div class="py-6"> -->
    <!-- <div class="flex justify-between items-center mb-6 px-1"> -->
      <!-- <h2 class="text-2xl font-bold text-gray-800">Consultations</h2> -->

      <!-- <button -->
        <!-- @click="showModal = true; resetForm()" -->
        <!-- class="flex items-center gap-2 px-4 py-2 text-cyan-700 bg-cyan-50 hover:bg-cyan-100 hover:text-cyan-800 border border-cyan-200 rounded-lg transition-colors shadow-sm font-medium" -->
      <!-- > -->
        <!-- <Icon icon="mdi:stethoscope" class="w-5 h-5" /> -->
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
            <!-- <button @click="editConsultation(cons)" class="btn-icon text-indigo-600 bg-indigo-50 hover:bg-indigo-100" title="Edit"> -->
              <!-- <Icon icon="mdi:pencil" class="w-5 h-5" /> -->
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
<!-- <PatientCorrespondance :patient="patient" @refresh-patient="refresh" /> -->
    <!-- <teleport to="body"> -->
      <!-- <div v-if="showModal" class="modal-overlay" @click.self="showModal = false"> -->
        <!-- <div class="modal-card max-w-5xl w-full max-h-[95vh] overflow-y-auto"> -->

          <!-- <div class="flex justify-between items-center mb-6 pb-4 border-b sticky top-0 bg-white z-10 pt-2"> -->
            <!-- <h3 class="text-xl font-bold text-gray-800"> -->
              <!-- {{ form.id ? 'Edit Consultation' : 'New Consultation' }} -->
            <!-- </h3> -->
            <!-- <button @click="showModal = false" class="text-gray-400 hover:text-gray-600"> -->
              <!-- <Icon icon="mdi:close" class="w-6 h-6" /> -->
            <!-- </button> -->
          <!-- </div> -->

          <!-- <form @submit.prevent="submitConsultation" class="space-y-8 px-2"> -->

            <!-- <div class="grid grid-cols-1 md:grid-cols-3 gap-4"> -->
              <!-- <div> -->
                <!-- <label class="label">Date</label> -->
                <!-- <input type="date" v-model="form.consultation_date" required class="input" /> -->
              <!-- </div> -->
            <!-- </div> -->

            <!-- <div class="border-t pt-4"> -->
              <!-- <h4 class="section-title"><Icon icon="mdi:doctor" /> Examen Clinique</h4> -->

              <!-- <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4"> -->
                <!-- <div class="bg-gray-50 p-4 rounded-lg border border-gray-200"> -->
                  <!-- <h5 class="text-xs font-bold text-gray-500 uppercase mb-3">Constantes</h5> -->
                  <!-- <div class="grid grid-cols-3 gap-3"> -->
                    <!-- <div> -->
                      <!-- <label class="label text-xs">TAS (mmHg)</label> -->
                      <!-- <input type="number" v-model="form.systolic_bp" class="input text-sm" /> -->
                    <!-- </div> -->
                    <!-- <div> -->
                      <!-- <label class="label text-xs">TAD (mmHg)</label> -->
                      <!-- <input type="number" v-model="form.diastolic_bp" class="input text-sm" /> -->
                    <!-- </div> -->
                    <!-- <div> -->
                      <!-- <label class="label text-xs">FC (bpm)</label> -->
                      <!-- <input type="number" v-model="form.heart_rate" class="input text-sm" /> -->
                    <!-- </div> -->
                  <!-- </div> -->
                <!-- </div> -->

                <!-- <div class="grid grid-cols-2 gap-3"> -->
                   <!-- <div> -->
                      <!-- <label class="label text-xs">Dyspnée (NYHA)</label> -->
                      <!-- <select v-model="form.dyspnea_nyha" class="input text-sm"> -->
                        <!-- <option :value="1">Stade I</option> -->
                        <!-- <option :value="2">Stade II</option> -->
                        <!-- <option :value="3">Stade III</option> -->
                        <!-- <option :value="4">Stade IV</option> -->
                      <!-- </select> -->
                   <!-- </div> -->
                   <!-- <div> -->
                      <!-- <label class="label text-xs">Angor (CCS)</label> -->
                      <!-- <select v-model="form.angina_scc" class="input text-sm"> -->
                        <!-- <option :value="1">Stade I</option> -->
                        <!-- <option :value="2">Stade II</option> -->
                        <!-- <option :value="3">Stade III</option> -->
                        <!-- <option :value="4">Stade IV</option> -->
                      <!-- </select> -->
                   <!-- </div> -->
                <!-- </div> -->
              <!-- </div> -->

              <!-- <div class="grid grid-cols-1 gap-4 mb-4"> -->
                <!-- <div> -->
                  <!-- <label class="label">Histoire / Anamnèse</label> -->
                  <!-- <textarea v-model="form.histoire" rows="2" class="input"></textarea> -->
                <!-- </div> -->
                <!-- <div class="grid grid-cols-1 md:grid-cols-2 gap-4"> -->
                  <!-- <div> -->
                    <!-- <label class="label">Auscultation</label> -->
                    <!-- <textarea v-model="form.auscultation" rows="2" class="input"></textarea> -->
                  <!-- </div> -->
                  <!-- <div> -->
                    <!-- <label class="label">Pouls Périphériques</label> -->
                    <!-- <input type="text" v-model="form.pulse" class="input" placeholder="Perçus, diminués..." /> -->
                  <!-- </div> -->
                <!-- </div> -->
              <!-- </div> -->

              <!-- <div class="flex flex-wrap gap-4 p-3 bg-gray-50 rounded-lg border border-gray-200"> -->
                 <!-- <label class="checkbox-label"><input type="checkbox" v-model="form.fever" /> Fièvre</label> -->
                 <!-- <label class="checkbox-label"><input type="checkbox" v-model="form.syncope" /> Syncope</label> -->
                 <!-- <label class="checkbox-label"><input type="checkbox" v-model="form.ivg" /> IVG (Gauche)</label> -->
                 <!-- <label class="checkbox-label"><input type="checkbox" v-model="form.ivd" /> IVD (Droite)</label> -->
              <!-- </div> -->
            <!-- </div> -->

            <!-- <div class="border-t pt-4"> -->
              <!-- <h4 class="section-title"><Icon icon="mdi:heart-pulse" /> ECG</h4> -->

              <!-- <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4"> -->
                <!-- <div> -->
                  <!-- <label class="label text-xs">Rythme</label> -->
                  <!-- <select v-model="form.rythm" class="input text-sm"> -->
                    <!-- <option value="S">Sinusal</option> -->
                    <!-- <option value="F">FA (Fibrillation)</option> -->
                    <!-- <option value="R">Flutter</option> -->
                    <!-- <option value="T">Tachycardie V.</option> -->
                    <!-- <option value="P">Stimulé (PM)</option> -->
                  <!-- </select> -->
                <!-- </div> -->
                <!-- <div> -->
                  <!-- <label class="label text-xs">Fréquence (/min)</label> -->
                  <!-- <input type="number" v-model="form.freq" class="input text-sm" /> -->
                <!-- </div> -->
                <!-- <div> -->
                  <!-- <label class="label text-xs">QT Corrigé (ms)</label> -->
                  <!-- <input type="number" v-model="form.corrected_qt" class="input text-sm" /> -->
                <!-- </div> -->
                <!-- <div> -->
                  <!-- <label class="label text-xs">Bloc de Branche</label> -->
                  <!-- <select v-model="form.bundle_block" class="input text-sm"> -->
                    <!-- <option value="">Aucun</option> -->
                    <!-- <option value="G">Gauche (BBG)</option> -->
                    <!-- <option value="D">Droit (BBD)</option> -->
                  <!-- </select> -->
                <!-- </div> -->
              <!-- </div> -->

              <!-- <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-2"> -->
                 <!-- <div> -->
                    <!-- <label class="label text-xs">Lésion</label> -->
                    <!-- <select v-model="form.lesion" class="input text-sm"> -->
                      <!-- <option value="">Non</option> -->
                      <!-- <option value="S">Septal</option> -->
                      <!-- <option value="A">Antérieur</option> -->
                      <!-- <option value="L">Latéral</option> -->
                      <!-- <option value="P">Postérieur</option> -->
                    <!-- </select> -->
                 <!-- </div> -->
                 <!-- <div> -->
                    <!-- <label class="label text-xs">Ischémie</label> -->
                    <!-- <select v-model="form.ischaemia" class="input text-sm"> -->
                      <!-- <option value="">Non</option> -->
                      <!-- <option value="S">Septal</option> -->
                      <!-- <option value="A">Antérieur</option> -->
                      <!-- <option value="L">Latéral</option> -->
                      <!-- <option value="P">Postérieur</option> -->
                    <!-- </select> -->
                 <!-- </div> -->
                 <!-- <div> -->
                    <!-- <label class="label text-xs">Onde T (-)</label> -->
                    <!-- <select v-model="form.t_inversion" class="input text-sm"> -->
                      <!-- <option value="">Non</option> -->
                      <!-- <option value="S">Septal</option> -->
                      <!-- <option value="A">Antérieur</option> -->
                      <!-- <option value="L">Latéral</option> -->
                      <!-- <option value="P">Postérieur</option> -->
                    <!-- </select> -->
                 <!-- </div> -->
                 <!-- <div class="flex items-end pb-2"> -->
                    <!-- <label class="checkbox-label"><input type="checkbox" v-model="form.hypertrophy" /> HVG Électrique</label> -->
                 <!-- </div> -->
              <!-- </div> -->
            <!-- </div> -->

            <!-- <div class="border-t pt-4"> -->
              <!-- <h4 class="section-title"><Icon icon="mdi:radiology" /> Imagerie</h4> -->

              <!-- <div class="grid grid-cols-1 gap-4"> -->
                <!-- <div class="grid grid-cols-1 md:grid-cols-3 gap-4"> -->
                   <!-- <div class="md:col-span-2"> -->
                      <!-- <label class="label">Échocardiographie</label> -->
                      <!-- <textarea v-model="form.echocoeur" rows="2" class="input" placeholder="Compte rendu écho..."></textarea> -->
                   <!-- </div> -->
                   <!-- <div> -->
                      <!-- <label class="label">Date Écho</label> -->
                      <!-- <input type="date" v-model="form.date_echo" class="input" /> -->
                      <!-- <label class="label mt-2">FEVG (%)</label> -->
                      <!-- <input type="number" v-model="form.fevg" class="input" /> -->
                   <!-- </div> -->
                <!-- </div> -->

                <!-- <div class="grid grid-cols-1 md:grid-cols-2 gap-4"> -->
                   <!-- <div> -->
                      <!-- <label class="label">ETO (Transoesophagienne)</label> -->
                      <!-- <textarea v-model="form.eto" rows="2" class="input"></textarea> -->
                   <!-- </div> -->
                   <!-- <div> -->
                      <!-- <label class="label">Téléthorax</label> -->
                      <!-- <textarea v-model="form.telethorax" rows="2" class="input"></textarea> -->
                   <!-- </div> -->
                <!-- </div> -->
              <!-- </div> -->
            <!-- </div> -->

            <!-- <div class="border-t pt-4 bg-gray-50/50 p-4 rounded-lg"> -->
              <!-- <div class="grid grid-cols-1 md:grid-cols-2 gap-6"> -->
                <!-- <div> -->
                  <!-- <label class="label font-bold text-indigo-700">Conclusion / Résumé</label> -->
                  <!-- <textarea v-model="form.resume" rows="4" class="input bg-white border-indigo-200" placeholder="Synthèse du dossier..."></textarea> -->
                <!-- </div> -->
                <!-- <div> -->
                  <!-- <label class="label font-bold text-orange-700">Dispositions / Traitement</label> -->
                  <!-- <textarea v-model="form.dispositions" rows="4" class="input bg-white border-orange-200" placeholder="CAT, modifications thérapeutiques..."></textarea> -->
                <!-- </div> -->
              <!-- </div> -->
            <!-- </div> -->

            <!-- <div class="flex justify-end gap-3 pt-4 border-t pb-4"> -->
              <!-- <button type="button" @click="showModal = false" class="btn-secondary">Annuler</button> -->
              <!-- <button type="submit" class="btn-primary"> -->
                <!-- {{ form.id ? 'Mettre à jour' : 'Enregistrer' }} -->
              <!-- </button> -->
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
  <!-- @apply w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition text-sm; -->
<!-- } -->
<!-- .checkbox-label { -->
  <!-- @apply flex items-center gap-2 text-sm text-gray-700 cursor-pointer select-none; -->
<!-- } -->
<!-- .section-title { -->
  <!-- @apply text-base font-bold text-gray-800 mb-3 flex items-center gap-2 uppercase tracking-wide; -->
<!-- } -->
<!-- .btn-icon { -->
  <!-- @apply p-2 rounded-lg transition-colors duration-200; -->
<!-- } -->
<!-- .btn-primary { -->
  <!-- @apply bg-indigo-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-indigo-700 transition flex items-center shadow-sm; -->
<!-- } -->
<!-- .btn-secondary { -->
  <!-- @apply bg-gray-200 text-gray-800 px-6 py-2.5 rounded-lg font-medium hover:bg-gray-300 transition; -->
<!-- } -->
<!-- .modal-overlay { -->
  <!-- @apply fixed inset-0 bg-black/60 flex items-center justify-center z-50 backdrop-blur-sm p-4; -->
<!-- } -->
<!-- .modal-card { -->
  <!-- @apply bg-white rounded-2xl shadow-2xl border border-gray-100; -->
<!-- } -->
<!-- .card { -->
  <!-- @apply rounded-xl shadow-sm p-5 border border-gray-100; -->
<!-- } -->
<!-- </style> -->
