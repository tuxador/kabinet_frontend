<script setup lang="ts">
import { ref, computed } from 'vue'
import axios from 'axios'
import { format } from 'date-fns'
import { toast } from 'vue3-toastify';
import { Icon } from '@iconify/vue'
import type { Patient } from '../types/patient'

const props = defineProps<{
  patient: Patient
}>()

const emit = defineEmits(['refresh-patient'])
const refresh = () => emit('refresh-patient')

// --- State ---
const correspondances = computed(() => {
  const list = props.patient?.correspondances || []
  return [...list].sort((a, b) =>
    new Date(b.courrier_date).getTime() - new Date(a.courrier_date).getTime()
  )
})

const showModal = ref(false)
const today = new Date().toISOString().split('T')[0]

// --- Form ---
const form = ref({
  id: null as number | null,
  courrier_date: today,
  reponse: false, // false = Orientation, true = Reponse
  correspondant: '',
  correspondant_adress: '',
  salutation: 'CONFRERE',
  diagnostic: '', // Used as "Motif" or "Objet"
  declaration: '', // Main body
  conclusion: '',
  closing: ''
})

const resetForm = () => {
  form.value = {
    id: null,
    courrier_date: today,
    reponse: false,
    correspondant: '',
    correspondant_adress: '',
    salutation: 'CONFRERE',
    diagnostic: '',
    declaration: '',
    conclusion: '',
    closing: ''
  }
}

// --- Helpers ---
const formatDate = (d: string) => format(new Date(d), 'dd/MM/yyyy')

const getApiUrl = (path: string) => {
  const baseURL = axios.defaults.baseURL || ''
  return `${baseURL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`
}

//const openPdf = (id: number) => {
  // Matches router: /correspondances/{id}/export OR custom endpoint
  // Using the patient-aware endpoint if you added it, otherwise standard export
  // Assuming standard export for simplicity or update router to match pattern
//  const url = `${axios.defaults.baseURL}/correspondances/api/patients/${props.patient.slug}/correspondances/${id}`
//  window.open(url, '_blank')
//}



// Update openPdf for Correspondances
const openPdf = async (id: number) => {
  try {
    // Construct the specific URL for Correspondances
    const path = `/correspondances/api/patients/${props.patient.slug}/correspondances/${id}`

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



// --- Actions ---
const openEdit = (item: any) => {
  resetForm()
  form.value = {
    id: item.id,
    courrier_date: item.courrier_date,
    reponse: item.reponse,
    correspondant: item.correspondant || '',
    correspondant_adress: item.correspondant_adress || '',
    salutation: item.salutation || 'CONFRERE',
    diagnostic: item.diagnostic || '',
    declaration: item.declaration || '',
    conclusion: item.conclusion || '',
    closing: item.closing || ''
  }
  showModal.value = true
}

const submitForm = async () => {
  try {
    const payload = { ...form.value, patient_id: props.patient.id }

    if (form.value.id) {
      await axios.put(`/correspondances/${form.value.id}`, payload)
    } else {
      await axios.post('/correspondances/', payload)
    }

    showModal.value = false
    refresh()
    toast.success('Courrier ajouté avec succès!')
  } catch (error) {
    console.error(error)
    toast.error('Erreur lors de la sauvegarde')
  }
}

const deleteItem = async (id: number) => {
  if (!confirm("Supprimer ce courrier ?")) return
  try {
    await axios.delete(`/correspondances/${id}`)
    refresh()
    toast.info('Courrier supprimé')
  } catch (error) {
    console.error(error)
    toast.warn('Erreur suppression')
  }
}
</script>

<template>
  <div class="py-6 border-t border-gray-200 mt-8">
    <div class="flex justify-between items-center mb-6 px-1">
      <div class="flex items-center gap-3">
        <div class="p-2 bg-teal-50 text-teal-600 rounded-lg">
          <Icon icon="mdi:email-seal-outline" class="w-6 h-6" />
        </div>
        <h2 class="text-2xl font-bold text-gray-800">Correspondances</h2>
      </div>

<button
        @click="showModal = true; resetForm()"
        class="flex items-center gap-2 px-4 py-2 text-cyan-700 bg-cyan-50 hover:bg-cyan-100 hover:text-cyan-800 border border-cyan-200 rounded-lg transition-colors shadow-sm font-medium"
      >
        <Icon icon="mdi:email-plus-outline" class="w-5 h-5" />
        New Courrier
      </button>
          </div>

    <div v-if="correspondances.length" class="grid grid-cols-1 gap-4">
      <div v-for="item in correspondances" :key="item.id" class="card hover:shadow-md transition bg-white border border-gray-200">
        <div class="flex justify-between items-start">
          <div class="flex-1">
            <div class="flex items-center gap-3 mb-2">
              <span class="text-[10px] font-bold uppercase px-2 py-0.5 rounded border"
                :class="item.reponse ? 'bg-purple-50 text-purple-700 border-purple-200' : 'bg-blue-50 text-blue-700 border-blue-200'">
                {{ item.reponse ? 'COMPTE RENDU' : 'ORIENTATION' }}
              </span>
              <span class="text-xs text-gray-500 flex items-center gap-1">
                <Icon icon="mdi:calendar" class="w-3 h-3" />
                {{ formatDate(item.courrier_date) }}
              </span>
            </div>

            <h4 class="font-bold text-gray-800 text-sm mb-1">
              <span class="text-gray-500 font-normal">Pour:</span> {{ item.correspondant || 'Confrère' }}
            </h4>

            <p class="text-sm text-gray-600 line-clamp-2">
              <span class="font-medium text-gray-700">Objet:</span> {{ item.diagnostic }}
            </p>
          </div>

          <div class="flex gap-2 ml-4">
            <button @click="openPdf(item.id)" class="btn-icon text-blue-600 bg-blue-50 hover:bg-blue-100" title="PDF">
              <Icon icon="mdi:file-pdf-box" class="w-5 h-5" />
            </button>
            <button @click="openEdit(item)" class="btn-icon text-indigo-600 bg-indigo-50 hover:bg-indigo-100" title="Modifier">
              <Icon icon="mdi:pencil" class="w-5 h-5" />
            </button>
            <button @click="deleteItem(item.id)" class="btn-icon text-red-600 bg-red-50 hover:bg-red-100" title="Supprimer">
              <Icon icon="mdi:trash-can" class="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <div v-else class="text-center py-8 text-gray-500 bg-gray-50 rounded-xl border border-dashed border-gray-300">
      <p>Aucune correspondance enregistrée.</p>
    </div>

    <teleport to="body">
      <div v-if="showModal" class="modal-overlay" @click.self="showModal = false">
        <div class="modal-card max-w-4xl w-full max-h-[90vh] overflow-y-auto">

          <div class="flex justify-between items-center mb-6 pb-4 border-b">
            <h3 class="text-xl font-bold text-gray-800">
              {{ form.id ? 'Modifier le courrier' : 'Nouveau courrier' }}
            </h3>
            <button @click="showModal = false"><Icon icon="mdi:close" class="w-6 h-6 text-gray-400" /></button>
          </div>

          <form @submit.prevent="submitForm" class="space-y-6">

            <div class="flex justify-center mb-6">
              <div class="bg-gray-100 p-1 rounded-lg inline-flex relative">
                <button type="button"
                  @click="form.reponse = false"
                  class="px-4 py-2 rounded-md text-sm font-medium transition-all z-10"
                  :class="!form.reponse ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'">
                  Lettre d'Orientation
                </button>
                <button type="button"
                  @click="form.reponse = true"
                  class="px-4 py-2 rounded-md text-sm font-medium transition-all z-10"
                  :class="form.reponse ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'">
                  Compte Rendu (Réponse)
                </button>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="label">Date</label>
                <input type="date" v-model="form.courrier_date" class="input" required />
              </div>
              <div>
                <label class="label">Salutation</label>
                <select v-model="form.salutation" class="input">
                  <option value="CONFRERE">Cher Confrère</option>
                  <option value="CONSOEUR">Chère Consœur</option>
                  <option value="AMI">Cher Ami</option>
                  <option value="AMIE">Chère Amie</option>
                  <option value="MAITRE">Maître</option>
                  <option value="SOEURFRERE">Chers Confrères</option>
                </select>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="label">Correspondant (Nom)</label>
                <input type="text" v-model="form.correspondant" class="input" placeholder="Dr X..." />
              </div>
              <div>
                <label class="label">Adresse / Service</label>
                <input type="text" v-model="form.correspondant_adress" class="input" placeholder="Hôpital Y..." />
              </div>
            </div>

            <div class="border-t border-gray-100 pt-4">
              <div class="mb-4">
                <label class="label">
                  {{ form.reponse ? 'Objet du Compte Rendu (Motif initial)' : 'Motif de l\'orientation' }}
                </label>
                <input type="text" v-model="form.diagnostic" class="input"
                  :placeholder="form.reponse ? 'Ex: Bilan d\'HTA...' : 'Ex: Avis spécialisé pour...'" />
              </div>

              <div class="mb-4">
                <label class="label">
                  {{ form.reponse ? 'Résultats / Constatations' : 'Histoire / Motif détaillé' }}
                </label>
                <textarea v-model="form.declaration" rows="4" class="input"
                  :placeholder="form.reponse ? 'Le bilan retrouve...' : 'Je vous adresse ce patient pour...'"></textarea>
              </div>

              <div class="mb-4">
                <label class="label">Conclusion / CAT proposée</label>
                <textarea v-model="form.conclusion" rows="2" class="input"></textarea>
              </div>

              <div>
                <label class="label">Formule de politesse (Optionnel)</label>
                <input type="text" v-model="form.closing" class="input" placeholder="Cordialement," />
              </div>
            </div>

            <div class="flex justify-end gap-3 pt-4 border-t">
              <button type="button" @click="showModal = false" class="btn-secondary">Annuler</button>
              <button type="submit" class="btn-primary">Enregistrer</button>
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
  @apply w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition;
}
.btn-primary {
  @apply bg-teal-600 text-white px-5 py-2 rounded-lg font-medium hover:bg-teal-700 transition flex items-center shadow-sm;
}
.btn-secondary {
  @apply bg-gray-200 text-gray-800 px-5 py-2 rounded-lg font-medium hover:bg-gray-300 transition;
}
.btn-icon {
  @apply p-2 rounded-lg transition-colors duration-200;
}
.modal-overlay {
  @apply fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm p-4;
}
.modal-card {
  @apply bg-white rounded-2xl p-8 shadow-2xl border border-gray-100;
}
</style>
