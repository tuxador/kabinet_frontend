 22:59:14 up 1 day, 10:01,  1 user,  load average: 0,32, 0,38, 0,48
UTIL.    TTY       LOGIN@   IDLE   JCPU   PCPU  WHAT
kaddour  tty1      mar.12   34:01m  0.03s  0.03s /usr/bin/startplasma-wayland<script setup lang="ts">
import { ref, computed } from 'vue'
import axios from 'axios'
import { format, differenceInDays, parseISO } from 'date-fns'
import type { Patient } from '../types/patient'

const props = defineProps<{
  patient: Patient
}>()

const emit = defineEmits(['refresh-patient'])

const refresh = () => emit('refresh-patient')

// Safe access to relations
const ordonnances = computed(() => props.patient?.ordonnances || [])
const certificats = computed(() => props.patient?.certificats || [])
const arrets = computed(() => props.patient?.arrets || [])
const stomatos = computed(() => props.patient?.stomatos || [])

// Modals state
const showOrdo = ref(false)
const showCert = ref(false)
const showArret = ref(false)
const showStomato = ref(false)

// Forms
const today = new Date().toISOString().split('T')[0]

// Updated Ordonnance Form State
const ordoForm = ref({
  date: today,
  medications: [{ medoc: '', poso: '', qsp: '' }]
})

const certForm = ref({ notes: '' })
const arretForm = ref({ start_date: today, end_date: today, reason: '' })
const stomatoForm = ref({ date: today, findings: '', treatment: '' })

// Helpers
const formatDate = (d: string | Date | null) => {
  if (!d) return 'N/A'
  return format(new Date(d), 'dd/MM/yyyy')
}

const resetForms = () => {
  // Reset to single empty line and today's date
  ordoForm.value = {
    date: today,
    medications: [{ medoc: '', poso: '', qsp: '' }]
  }
  certForm.value = { notes: '' }
  arretForm.value = { start_date: today, end_date: today, reason: '' }
  stomatoForm.value = { date: today, findings: '', treatment: '' }
}

// Ordonnance Line Actions
const addMedicationLine = () => {
  if (ordoForm.value.medications.length < 15) {
    ordoForm.value.medications.push({ medoc: '', poso: '', qsp: '' })
  }
}

const removeMedicationLine = (index: number) => {
  if (ordoForm.value.medications.length > 1) {
    ordoForm.value.medications.splice(index, 1)
  }
}

// --- API URL Helper ---
const getApiUrl = (path: string) => {
  const baseURL = axios.defaults.baseURL || ''
  return `${baseURL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`
}

// --- CRUD Actions ---

const createOrdonnance = async () => {
  try {
    // 1. Base payload
    // LOGIC CHANGE: If date is empty/null, fallback to 'today'
    const selectedDate = ordoForm.value.date ? ordoForm.value.date : today

    const payload: any = {
      patient_id: props.patient.id,
      ordonnance_date: selectedDate,
    }

    // 2. Map array to medoc1...medoc15
    ordoForm.value.medications.forEach((item, index) => {
      if (index < 15 && item.medoc.trim()) {
        const i = index + 1
        payload[`medoc${i}`] = item.medoc
        payload[`poso${i}`] = item.poso
        payload[`qsp${i}`] = item.qsp
      }
    })

    await axios.post('/ordonnances/', payload)
    showOrdo.value = false
    resetForms()
    refresh()
  } catch (e) {
    console.error(e)
    alert('Error creating ordonnance')
  }
}

const createCertificat = async () => {
  try {
    const payload = {
      patient_id: props.patient.id,
      certificat_date: today,
      declaration: certForm.value.notes,
      closing: "Certificat remis en main propre pour servir et valoir ce que de droit."
    }
    await axios.post('/certificats/', payload)
    showCert.value = false
    resetForms()
    refresh()
  } catch (e) {
    console.error(e)
    alert('Error creating certificat')
  }
}

const createArret = async () => {
  try {
    const start = parseISO(arretForm.value.start_date)
    const end = parseISO(arretForm.value.end_date)
    const durationDays = differenceInDays(end, start) + 1

    const payload = {
      patient_id: props.patient.id,
      arret_date: arretForm.value.start_date,
      duration: durationDays > 0 ? durationDays : 1,
      observation: arretForm.value.reason
    }
    await axios.post('/arrets/', payload)
    showArret.value = false
    resetForms()
    refresh()
  } catch (e) {
    console.error(e)
    alert('Error creating Arrêt')
  }
}

const createStomato = async () => {
  try {
    const payload = {
      patient_id: props.patient.id,
      stomato_date: stomatoForm.value.date || today,
      diagnostic: stomatoForm.value.findings,
      atb_therapie: stomatoForm.value.treatment,
      avk_interruption: false
    }
    await axios.post('/stomatos/', payload)
    showStomato.value = false
    resetForms()
    refresh()
  } catch (e) {
    console.error(e)
    alert('Error creating Stomato record')
  }
}

const deleteItem = async (endpoint: string, id: number) => {
  if (!confirm('Supprimer cet élément ?')) return
  try {
    await axios.delete(`/${endpoint}/${id}`)
    refresh()
  } catch (e) {
    console.error(e)
    alert('Error deleting item')
  }
}

const openPdf = (path: string) => {
  if (typeof window !== 'undefined') {
    const url = getApiUrl(path)
    window.open(url, '_blank')
  }
}
</script>

<template>
  <div class="space-y-12 py-6">

    <section>
      <div class="flex justify-between items-center mb-6">
        <h2 class="text-2xl font-bold text-gray-800">Ordonnances</h2>
        <button @click="showOrdo = true; resetForms()" class="btn-primary">
          + Nouvelle ordonnance
        </button>
      </div>

      <div v-if="ordonnances.length" class="space-y-4">
        <div v-for="o in ordonnances" :key="o.id" class="card">
          <div class="flex justify-between items-start">
            <div>
              <p class="font-semibold text-lg">{{ o.medoc1 || 'Médicaments multiples' }} ...</p>
              <p class="text-xs text-gray-500 mt-1">Date: {{ formatDate(o.ordonnance_date) }}</p>
            </div>
            <div class="flex gap-2">
              <button
                @click="openPdf(`ordonnances/api/patients/${props.patient.slug}/ordonnances/${o.id}`)"
                class="btn-pdf"
              >
                PDF
              </button>
              <button @click="deleteItem('ordonnances', o.id)" class="btn-delete">
                Supprimer
              </button>
            </div>
          </div>
        </div>
      </div>
      <p v-else class="text-gray-500 italic">Aucune ordonnance enregistrée.</p>
    </section>

    <section>
      <div class="flex justify-between items-center mb-6">
        <h2 class="text-2xl font-bold text-gray-800">Certificats médicaux</h2>
        <button @click="showCert = true; resetForms()" class="btn-primary">
          + Nouveau certificat
        </button>
      </div>

      <div v-if="certificats.length" class="space-y-4">
        <div v-for="c in certificats" :key="c.id" class="card">
          <div class="flex justify-between items-start">
            <div class="max-w-2xl">
              <p class="font-semibold text-lg">Certificat Médical</p>
              <p class="text-gray-600 truncate">{{ c.declaration }}</p>
              <p class="text-xs text-gray-500 mt-1">Émis le {{ formatDate(c.certificat_date) }}</p>
            </div>
            <div class="flex gap-2">
              <button
                @click="openPdf(`certificats/api/patients/${props.patient.slug}/certificats/${c.id}`)"
                class="btn-pdf"
              >
                PDF
              </button>
              <button @click="deleteItem('certificats', c.id)" class="btn-delete">
                Supprimer
              </button>
            </div>
          </div>
        </div>
      </div>
      <p v-else class="text-gray-500 italic">Aucun certificat enregistré.</p>
    </section>

    <section>
      <div class="flex justify-between items-center mb-6">
        <h2 class="text-2xl font-bold text-gray-800">Arrêts de travail</h2>
        <button @click="showArret = true; resetForms()" class="btn-primary">
          + Nouvel arrêt
        </button>
      </div>

      <div v-if="arrets.length" class="space-y-4">
        <div v-for="a in arrets" :key="a.id" class="card">
          <div class="flex justify-between items-start">
            <div>
              <p class="font-semibold">
                 Arrêt de {{ a.duration }} jours
              </p>
              <p class="text-sm text-gray-500">Date début: {{ formatDate(a.arret_date) }}</p>
              <p class="text-gray-600 mt-1">Motif: {{ a.observation }}</p>
            </div>
            <div class="mt-4 flex gap-2">
              <button
                @click="openPdf(`arrets/api/patients/${props.patient.slug}/arrets/${a.id}`)"
                class="btn-pdf"
              >
                PDF
              </button>
              <button @click="deleteItem('arrets', a.id)" class="btn-delete">
                Supprimer
              </button>
            </div>
          </div>
        </div>
      </div>
      <p v-else class="text-gray-500 italic">Aucun arrêt de travail.</p>
    </section>

    <section>
      <div class="flex justify-between items-center mb-6">
        <h2 class="text-2xl font-bold text-gray-800">Examens stomatologiques</h2>
        <button @click="showStomato = true; resetForms(); stomatoForm.date = today" class="btn-primary">
          + Nouvel examen
        </button>
      </div>

      <div v-if="stomatos.length" class="space-y-4">
        <div v-for="s in stomatos" :key="s.id" class="card">
          <div class="flex justify-between items-start">
            <div>
                <p class="text-sm text-gray-500">Date: {{ formatDate(s.stomato_date) }}</p>
                <p class="font-medium mt-1">Diagnostic: {{ s.diagnostic || s.teeth }}</p>
                <p class="text-sm text-gray-600 mt-1">Traitement: {{ s.atb_therapie || s.comments || 'Aucun' }}</p>
            </div>
            <button @click="deleteItem('stomatos', s.id)" class="btn-delete">
                Supprimer
            </button>
          </div>
        </div>
      </div>
      <p v-else class="text-gray-500 italic">Aucun examen stomatologique.</p>
    </section>

    <teleport to="body">

      <div v-if="showOrdo" class="modal-overlay" @click.self="showOrdo = false">
        <div class="modal-card max-w-4xl">
          <h3 class="text-lg font-bold mb-4">Nouvelle ordonnance</h3>
          <form @submit.prevent="createOrdonnance">

            <div class="mb-6 bg-gray-50 p-4 rounded-lg border border-gray-200">
              <label class="block text-sm font-bold text-gray-700 mb-2">Date de l'ordonnance</label>
              <input type="date" v-model="ordoForm.date" class="input max-w-xs" />
            </div>

            <div class="grid grid-cols-12 gap-2 mb-2 text-xs font-semibold text-gray-500">
              <div class="col-span-5">Médicament</div>
              <div class="col-span-4">Posologie</div>
              <div class="col-span-2">QSP</div>
              <div class="col-span-1"></div>
            </div>

            <div class="max-h-[50vh] overflow-y-auto pr-2 space-y-2">
              <div
                v-for="(line, index) in ordoForm.medications"
                :key="index"
                class="grid grid-cols-12 gap-2 items-start"
              >
                <div class="col-span-5">
                  <input v-model="line.medoc" placeholder="Nom du médicament" class="input text-sm" />
                </div>
                <div class="col-span-4">
                  <input v-model="line.poso" placeholder="Ex: 1cp/j" class="input text-sm" />
                </div>
                <div class="col-span-2">
                  <input v-model="line.qsp" placeholder="Durée" class="input text-sm" />
                </div>
                <div class="col-span-1 flex justify-center">
                  <button
                    type="button"
                    @click="removeMedicationLine(index)"
                    class="text-red-400 hover:text-red-600 font-bold text-lg px-2"
                    :disabled="ordoForm.medications.length === 1"
                    v-if="ordoForm.medications.length > 1"
                  >
                    &times;
                  </button>
                </div>
              </div>
            </div>

            <div class="mt-2">
               <button
                type="button"
                @click="addMedicationLine"
                v-if="ordoForm.medications.length < 15"
                class="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
              >
                + Ajouter une ligne
              </button>
            </div>

            <div class="mt-6 flex justify-end gap-3">
              <button type="button" @click="showOrdo = false" class="btn-secondary">Annuler</button>
              <button type="submit" class="btn-primary">Créer</button>
            </div>
          </form>
        </div>
      </div>

      <div v-if="showCert" class="modal-overlay" @click.self="showCert = false">
        <div class="modal-card">
          <h3 class="text-lg font-bold mb-4">Nouveau certificat</h3>
          <form @submit.prevent="createCertificat">
            <label class="text-sm text-gray-600 mb-1 block">Contenu du certificat</label>
            <textarea
              v-model="certForm.notes"
              placeholder="Ex: Je soussigné Docteur X, certifie avoir examiné..."
              required
              class="input mt-1 h-32"
              rows="4"
            ></textarea>
            <div class="mt-5 flex gap-3">
              <button type="submit" class="btn-primary">Créer</button>
              <button type="button" @click="showCert = false" class="btn-secondary">Annuler</button>
            </div>
          </form>
        </div>
      </div>

      <div v-if="showArret" class="modal-overlay" @click.self="showArret = false">
        <div class="modal-card">
          <h3 class="text-lg font-bold mb-4">Nouvel arrêt de travail</h3>
          <form @submit.prevent="createArret">
            <label class="text-xs text-gray-500">Date de début</label>
            <input type="date" v-model="arretForm.start_date" required class="input" />

            <label class="text-xs text-gray-500 mt-3 block">Date de fin</label>
            <input type="date" v-model="arretForm.end_date" required class="input" />

            <textarea v-model="arretForm.reason" placeholder="Motif médical" required class="input mt-3" rows="3"></textarea>
            <div class="mt-5 flex gap-3">
              <button type="submit" class="btn-primary">Créer</button>
              <button type="button" @click="showArret = false" class="btn-secondary">Annuler</button>
            </div>
          </form>
        </div>
      </div>

      <div v-if="showStomato" class="modal-overlay" @click.self="showStomato = false">
        <div class="modal-card">
          <h3 class="text-lg font-bold mb-4">Nouvel examen stomatologique</h3>
          <form @submit.prevent="createStomato">
            <input type="date" v-model="stomatoForm.date" class="input" />
            <textarea v-model="stomatoForm.findings" placeholder="Diagnostic / Constatations" required class="input mt-3" rows="3"></textarea>
            <textarea v-model="stomatoForm.treatment" placeholder="Traitement / CAT" class="input mt-3" rows="3"></textarea>
            <div class="mt-5 flex gap-3">
              <button type="submit" class="btn-primary">Enregistrer</button>
              <button type="button" @click="showStomato = false" class="btn-secondary">Annuler</button>
            </div>
          </form>
        </div>
      </div>
    </teleport>
  </div>
</template>

<style lang="css">
@reference '../style.css';

@layer utilities {
  .card {
    @apply bg-white rounded-xl shadow-md p-6 border border-gray-100;
  }
  .btn-primary {
    @apply bg-indigo-600 text-white px-5 py-2.5 rounded-lg font-medium hover:bg-indigo-700 transition;
  }
  .btn-pdf {
    @apply bg-blue-100 text-blue-700 px-4 py-1.5 rounded text-sm font-medium hover:bg-blue-200 transition;
  }
  .btn-delete {
    @apply bg-red-100 text-red-700 px-4 py-1.5 rounded text-sm font-medium hover:bg-red-200 transition;
  }
  .btn-secondary {
    @apply bg-gray-200 text-gray-800 px-5 py-2.5 rounded-lg;
  }
  .input {
    @apply w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500;
  }
  .modal-overlay {
    @apply fixed inset-0 bg-black/50 flex items-center justify-center z-50;
  }
  .modal-card {
    @apply bg-white rounded-xl p-8 w-full max-w-lg shadow-2xl;
  }
}
</style>
