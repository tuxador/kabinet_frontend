<script setup lang="ts">
import { ref, computed } from 'vue'
import axios from 'axios'
import { format, differenceInDays, parseISO, addDays } from 'date-fns'
import type { Patient } from '../types/patient'
import { Icon } from '@iconify/vue'

const props = defineProps<{
  patient: Patient
}>()

const emit = defineEmits(['refresh-patient'])
const refresh = () => emit('refresh-patient')

// --- State ---
const ordonnances = computed(() => props.patient?.ordonnances || [])
const certificats = computed(() => props.patient?.certificats || [])
const arrets = computed(() => props.patient?.arrets || [])
const stomatos = computed(() => props.patient?.stomatos || [])

// Collapsible Sections State
const expandedSections = ref({
  ordonnances: true,
  certificats: false,
  arrets: false,
  stomatos: false
})

const toggleSection = (section: keyof typeof expandedSections.value) => {
  expandedSections.value[section] = !expandedSections.value[section]
}

// Modals state
const showOrdo = ref(false)
const showCert = ref(false)
const showArret = ref(false)
const showStomato = ref(false)
const isEditingArret = ref(false)

const today = new Date().toISOString().split('T')[0]

// --- Forms ---
const useOrdonnanceDate = ref(true)

// Updated Ordo Form with ID
const ordoForm = ref({
  id: null as number | null, // Null = New, Number = Edit
  date: today,
  medications: [{ medoc: '', poso: '', qsp: '' }]
})

const certForm = ref({ notes: '' })
const arretForm = ref({
  id: null as number | null,
  start_date: today,
  end_date: today,
  reason: '',
  prolongation: false
})
const stomatoForm = ref({ date: today, findings: '', treatment: '' })

// --- Helpers ---
const formatDate = (d: string | Date | null) => {
  if (!d) return 'N/A'
  return format(new Date(d), 'dd/MM/yyyy')
}

const getArretEndDate = (startDate: string, duration: number) => {
  if (!startDate || !duration) return 'N/A'
  const end = addDays(new Date(startDate), duration - 1)
  return format(end, 'dd/MM/yyyy')
}

const computedArretDuration = computed(() => {
  const start = parseISO(arretForm.value.start_date)
  const end = parseISO(arretForm.value.end_date)
  const diff = differenceInDays(end, start) + 1
  return diff > 0 ? diff : 0
})

const resetForms = () => {
  useOrdonnanceDate.value = true
  // Reset Ordo
  ordoForm.value = { id: null, date: today, medications: [{ medoc: '', poso: '', qsp: '' }] }

  certForm.value = { notes: '' }
  isEditingArret.value = false
  arretForm.value = { id: null, start_date: today, end_date: today, reason: '', prolongation: false }
  stomatoForm.value = { date: today, findings: '', treatment: '' }
}

const getApiUrl = (path: string) => {
  const baseURL = axios.defaults.baseURL || ''
  return `${baseURL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`
}

const openPdf = (path: string) => {
  if (typeof window !== 'undefined') {
    window.open(getApiUrl(path), '_blank')
  }
}

// --- Ordonnance Actions ---

const openEditOrdonnance = (ordo: any) => {
  resetForms()

  // 1. Basic Info
  ordoForm.value.id = ordo.id
  if (ordo.ordonnance_date) {
    ordoForm.value.date = ordo.ordonnance_date
    useOrdonnanceDate.value = true
  } else {
    ordoForm.value.date = today
    useOrdonnanceDate.value = false
  }

  // 2. Parse flat medoc1..15 into array
  const meds = []
  for (let i = 1; i <= 15; i++) {
    const m = ordo[`medoc${i}`]
    if (m) {
      meds.push({
        medoc: m,
        poso: ordo[`poso${i}`] || '',
        qsp: ordo[`qsp${i}`] || ''
      })
    }
  }

  // Ensure at least one empty line if none found
  ordoForm.value.medications = meds.length > 0 ? meds : [{ medoc: '', poso: '', qsp: '' }]

  showOrdo.value = true
}

const submitOrdonnance = async () => {
  try {
    const selectedDate = useOrdonnanceDate.value ? ordoForm.value.date : null

    // Prepare base payload (reset all slots first to ensure deletions work on update)
    const payload: any = {
      patient_id: props.patient.id,
      ordonnance_date: selectedDate,
    }

    // Clear slots 1-15 in payload explicitly (important for updates)
    for(let i=1; i<=15; i++) {
      payload[`medoc${i}`] = null
      payload[`poso${i}`] = null
      payload[`qsp${i}`] = null
    }

    // Fill slots from array
    ordoForm.value.medications.forEach((item, index) => {
      if (index < 15 && item.medoc.trim()) {
        const i = index + 1
        payload[`medoc${i}`] = item.medoc
        payload[`poso${i}`] = item.poso
        payload[`qsp${i}`] = item.qsp
      }
    })

    if (ordoForm.value.id) {
      // UPDATE
      await axios.put(`/ordonnances/${ordoForm.value.id}`, payload)
    } else {
      // CREATE
      await axios.post('/ordonnances/', payload)
    }

    showOrdo.value = false
    resetForms()
    refresh()
  } catch (e) {
    console.error(e)
    alert('Error saving ordonnance')
  }
}

// --- Other Actions (Certificats, etc.) ---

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

// --- Arret Actions ---
const openArretModal = (arret?: any) => {
  resetForms()
  if (arret) {
    isEditingArret.value = true
    const start = new Date(arret.arret_date)
    const end = addDays(start, arret.duration - 1)
    arretForm.value = {
      id: arret.id,
      start_date: arret.arret_date,
      end_date: end.toISOString().split('T')[0],
      reason: arret.observation || '',
      prolongation: arret.prolongation
    }
  } else {
    isEditingArret.value = false
    arretForm.value = { id: null, start_date: today, end_date: today, reason: '', prolongation: false }
  }
  showArret.value = true
}

const submitArret = async () => {
  try {
    const start = parseISO(arretForm.value.start_date)
    const end = parseISO(arretForm.value.end_date)
    const durationDays = differenceInDays(end, start) + 1

    if (durationDays <= 0) {
      alert('La date de fin doit être postérieure à la date de début.')
      return
    }

    const payload = {
      arret_date: arretForm.value.start_date,
      duration: durationDays,
      observation: arretForm.value.reason,
      prolongation: arretForm.value.prolongation
    }

    if (isEditingArret.value && arretForm.value.id) {
      await axios.put(`/arrets/${arretForm.value.id}`, payload)
    } else {
      await axios.post('/arrets/', { ...payload, patient_id: props.patient.id })
    }
    showArret.value = false
    resetForms()
    refresh()
  } catch (e) {
    console.error(e)
    alert('Erreur lors de la sauvegarde de l\'arrêt')
  }
}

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
</script>

<template>
  <div class="space-y-6 py-6">

    <section class="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      <div
        @click="toggleSection('ordonnances')"
        class="flex justify-between items-center px-6 py-4 cursor-pointer hover:bg-gray-50 transition-colors select-none"
      >
        <div class="flex items-center gap-3">
          <Icon
            icon="mdi:chevron-down"
            class="w-6 h-6 text-gray-400 transition-transform duration-300"
            :class="{ '-rotate-90': !expandedSections.ordonnances }"
          />
          <h2 class="text-xl font-bold text-gray-800">Ordonnances</h2>
          <span class="text-sm bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{{ ordonnances.length }}</span>
        </div>
        <button @click.stop="showOrdo = true; resetForms()" class="btn-secondary text-sm py-1.5 px-3">
          + Nouvelle
        </button>
      </div>

      <div v-show="expandedSections.ordonnances" class="px-6 pb-6 pt-2 border-t border-gray-100 bg-gray-50/30">
        <div v-if="ordonnances.length" class="grid grid-cols-1 gap-4">
          <div v-for="o in ordonnances" :key="o.id" class="card hover:shadow-md transition bg-white">
            <div class="flex justify-between items-start">
              <div>
                <p class="font-semibold text-lg text-gray-900">{{ o.medoc1 || 'Médicaments multiples' }} ...</p>
                <p class="text-xs text-gray-500 mt-1 flex items-center gap-1">
                  <Icon icon="mdi:calendar" class="w-3 h-3" />
                  {{ formatDate(o.ordonnance_date) }}
                </p>
              </div>
              <div class="flex gap-2">
                <button @click="openPdf(`ordonnances/api/patients/${props.patient.slug}/ordonnances/${o.id}`)" class="btn-icon text-blue-600 bg-blue-50 hover:bg-blue-100" title="PDF">
                  <Icon icon="mdi:file-pdf-box" class="w-5 h-5" />
                </button>

                <button @click="openEditOrdonnance(o)" class="btn-icon text-indigo-600 bg-indigo-50 hover:bg-indigo-100" title="Modifier">
                  <Icon icon="mdi:pencil" class="w-5 h-5" />
                </button>

                <button @click="deleteItem('ordonnances', o.id)" class="btn-icon text-red-600 bg-red-50 hover:bg-red-100" title="Supprimer">
                  <Icon icon="mdi:trash-can" class="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
        <p v-else class="text-gray-500 italic py-4 text-center">Aucune ordonnance enregistrée.</p>
      </div>
    </section>

    <section class="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      <div
        @click="toggleSection('certificats')"
        class="flex justify-between items-center px-6 py-4 cursor-pointer hover:bg-gray-50 transition-colors select-none"
      >
        <div class="flex items-center gap-3">
          <Icon
            icon="mdi:chevron-down"
            class="w-6 h-6 text-gray-400 transition-transform duration-300"
            :class="{ '-rotate-90': !expandedSections.certificats }"
          />
          <h2 class="text-xl font-bold text-gray-800">Certificats médicaux</h2>
          <span class="text-sm bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{{ certificats.length }}</span>
        </div>
        <button @click.stop="showCert = true; resetForms()" class="btn-secondary text-sm py-1.5 px-3">
          + Nouveau
        </button>
      </div>

      <div v-show="expandedSections.certificats" class="px-6 pb-6 pt-2 border-t border-gray-100 bg-gray-50/30">
        <div v-if="certificats.length" class="grid grid-cols-1 gap-4">
          <div v-for="c in certificats" :key="c.id" class="card hover:shadow-md transition bg-white">
            <div class="flex justify-between items-start">
              <div class="max-w-2xl">
                <p class="font-semibold text-lg text-gray-900">Certificat Médical</p>
                <p class="text-gray-600 truncate mt-1">{{ c.declaration }}</p>
                <p class="text-xs text-gray-500 mt-2 flex items-center gap-1">
                  <Icon icon="mdi:calendar" class="w-3 h-3" />
                  Émis le {{ formatDate(c.certificat_date) }}
                </p>
              </div>
              <div class="flex gap-2">
                <button @click="openPdf(`certificats/api/patients/${props.patient.slug}/certificats/${c.id}`)" class="btn-icon text-blue-600 bg-blue-50 hover:bg-blue-100" title="PDF">
                  <Icon icon="mdi:file-pdf-box" class="w-5 h-5" />
                </button>
                <button @click="deleteItem('certificats', c.id)" class="btn-icon text-red-600 bg-red-50 hover:bg-red-100" title="Supprimer">
                  <Icon icon="mdi:trash-can" class="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
        <p v-else class="text-gray-500 italic py-4 text-center">Aucun certificat enregistré.</p>
      </div>
    </section>

    <section class="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      <div
        @click="toggleSection('arrets')"
        class="flex justify-between items-center px-6 py-4 cursor-pointer hover:bg-gray-50 transition-colors select-none"
      >
        <div class="flex items-center gap-3">
          <Icon
            icon="mdi:chevron-down"
            class="w-6 h-6 text-gray-400 transition-transform duration-300"
            :class="{ '-rotate-90': !expandedSections.arrets }"
          />
          <h2 class="text-xl font-bold text-gray-800">Arrêts de travail</h2>
          <span class="text-sm bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{{ arrets.length }}</span>
        </div>
        <button @click.stop="openArretModal()" class="btn-secondary text-sm py-1.5 px-3">
          + Nouvel arrêt
        </button>
      </div>

      <div v-show="expandedSections.arrets" class="px-6 pb-6 pt-2 border-t border-gray-100 bg-gray-50/30">
        <div v-if="arrets.length" class="grid grid-cols-1 gap-4">
          <div v-for="a in arrets" :key="a.id" class="card relative overflow-hidden group hover:shadow-lg transition bg-white">
            <div class="absolute left-0 top-0 bottom-0 w-1.5" :class="a.prolongation ? 'bg-orange-500' : 'bg-indigo-500'"></div>
            <div class="flex justify-between items-start pl-4 pr-2 py-2">
              <div>
                <div class="flex items-center gap-3 mb-1">
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide border"
                    :class="a.prolongation ? 'bg-orange-50 text-orange-700 border-orange-200' : 'bg-indigo-50 text-indigo-700 border-indigo-200'">
                    {{ a.prolongation ? 'Prolongation' : 'Initiale' }}
                  </span>
                  <span class="text-sm font-medium text-gray-500">
                     {{ a.duration }} jour{{ a.duration > 1 ? 's' : '' }}
                  </span>
                </div>
                <div class="flex items-center gap-2 text-gray-900 font-semibold text-lg">
                   <span>Du {{ formatDate(a.arret_date) }}</span>
                   <Icon icon="mdi:arrow-right" class="w-4 h-4 text-gray-400" />
                   <span>Au {{ getArretEndDate(a.arret_date, a.duration) }}</span>
                </div>
                <p v-if="a.observation" class="text-gray-600 mt-2 text-sm bg-gray-100 p-2 rounded-lg border border-gray-200 inline-block">
                  <span class="font-medium text-gray-500">Motif:</span> {{ a.observation }}
                </p>
              </div>
              <div class="flex gap-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                <button @click="openPdf(`arrets/api/patients/${props.patient.slug}/arrets/${a.id}`)" class="btn-icon text-blue-600 bg-blue-50 hover:bg-blue-100" title="PDF">
                  <Icon icon="mdi:file-pdf-box" class="w-5 h-5" />
                </button>
                <button @click="openArretModal(a)" class="btn-icon text-indigo-600 bg-indigo-50 hover:bg-indigo-100" title="Modifier">
                  <Icon icon="mdi:pencil" class="w-5 h-5" />
                </button>
                <button @click="deleteItem('arrets', a.id)" class="btn-icon text-red-600 bg-red-50 hover:bg-red-100" title="Supprimer">
                  <Icon icon="mdi:trash-can" class="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
        <p v-else class="text-gray-500 italic py-4 text-center">Aucun arrêt de travail.</p>
      </div>
    </section>

    <section class="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      <div
        @click="toggleSection('stomatos')"
        class="flex justify-between items-center px-6 py-4 cursor-pointer hover:bg-gray-50 transition-colors select-none"
      >
        <div class="flex items-center gap-3">
          <Icon
            icon="mdi:chevron-down"
            class="w-6 h-6 text-gray-400 transition-transform duration-300"
            :class="{ '-rotate-90': !expandedSections.stomatos }"
          />
          <h2 class="text-xl font-bold text-gray-800">Examens stomatologiques</h2>
          <span class="text-sm bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{{ stomatos.length }}</span>
        </div>
        <button @click.stop="showStomato = true; resetForms(); stomatoForm.date = today" class="btn-secondary text-sm py-1.5 px-3">
          + Nouveau
        </button>
      </div>

      <div v-show="expandedSections.stomatos" class="px-6 pb-6 pt-2 border-t border-gray-100 bg-gray-50/30">
        <div v-if="stomatos.length" class="grid grid-cols-1 gap-4">
          <div v-for="s in stomatos" :key="s.id" class="card hover:shadow-md transition bg-white">
            <div class="flex justify-between items-start">
              <div>
                <p class="text-sm text-gray-500 mb-1 flex items-center gap-1">
                  <Icon icon="mdi:calendar" class="w-3 h-3" />
                  {{ formatDate(s.stomato_date) }}
                </p>
                <p class="font-medium text-gray-900"><span class="text-gray-500 font-normal">Diagnostic:</span> {{ s.diagnostic || s.teeth }}</p>
                <p class="text-sm text-gray-700 mt-1"><span class="text-gray-500">Traitement:</span> {{ s.atb_therapie || s.comments || 'Aucun' }}</p>
              </div>
              <button @click="deleteItem('stomatos', s.id)" class="btn-icon text-red-600 bg-red-50 hover:bg-red-100" title="Supprimer">
                <Icon icon="mdi:trash-can" class="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
        <p v-else class="text-gray-500 italic py-4 text-center">Aucun examen stomatologique.</p>
      </div>
    </section>

    <teleport to="body">

      <div v-if="showOrdo" class="modal-overlay" @click.self="showOrdo = false">
        <div class="modal-card max-w-4xl">
           <h3 class="text-lg font-bold mb-4">
             {{ ordoForm.id ? 'Modifier l\'ordonnance' : 'Nouvelle ordonnance' }}
           </h3>
          <form @submit.prevent="submitOrdonnance">
            <div class="mb-6 bg-gray-50 p-4 rounded-lg border border-gray-200">

              <div class="flex items-center justify-between mb-2">
                <label class="block text-sm font-bold text-gray-700">Date de l'ordonnance</label>
                <label class="flex items-center cursor-pointer">
                  <div class="relative">
                    <input type="checkbox" v-model="useOrdonnanceDate" class="sr-only peer">
                    <div class="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                  </div>
                  <span class="ml-3 text-xs font-medium text-gray-500">{{ useOrdonnanceDate ? 'Inclure la date' : 'Pas de date' }}</span>
                </label>
              </div>

              <div v-if="useOrdonnanceDate">
                <input type="date" v-model="ordoForm.date" class="input max-w-xs bg-white" required />
              </div>
              <div v-else class="text-sm text-gray-400 italic p-2 border border-dashed border-gray-300 rounded bg-gray-50">
                La date ne sera pas incluse sur l'ordonnance.
              </div>

            </div>
            <div class="grid grid-cols-12 gap-2 mb-2 text-xs font-semibold text-gray-500">
              <div class="col-span-5">Médicament</div>
              <div class="col-span-4">Posologie</div>
              <div class="col-span-2">QSP</div>
              <div class="col-span-1"></div>
            </div>
            <div class="max-h-[50vh] overflow-y-auto pr-2 space-y-2">
              <div v-for="(line, index) in ordoForm.medications" :key="index" class="grid grid-cols-12 gap-2 items-start">
                <div class="col-span-5"><input v-model="line.medoc" placeholder="Nom du médicament" class="input text-sm" /></div>
                <div class="col-span-4"><input v-model="line.poso" placeholder="Ex: 1cp/j" class="input text-sm" /></div>
                <div class="col-span-2"><input v-model="line.qsp" placeholder="Durée" class="input text-sm" /></div>
                <div class="col-span-1 flex justify-center">
                  <button type="button" @click="removeMedicationLine(index)" class="text-red-400 hover:text-red-600 font-bold text-lg px-2" :disabled="ordoForm.medications.length === 1" v-if="ordoForm.medications.length > 1">&times;</button>
                </div>
              </div>
            </div>
            <div class="mt-2"><button type="button" @click="addMedicationLine" v-if="ordoForm.medications.length < 15" class="text-sm text-indigo-600 hover:text-indigo-800 font-medium">+ Ajouter une ligne</button></div>
            <div class="mt-6 flex justify-end gap-3"><button type="button" @click="showOrdo = false" class="btn-secondary">Annuler</button><button type="submit" class="btn-primary">
              {{ ordoForm.id ? 'Mettre à jour' : 'Créer' }}
            </button></div>
          </form>
        </div>
      </div>

      <div v-if="showCert" class="modal-overlay" @click.self="showCert = false">
        <div class="modal-card">
          <h3 class="text-lg font-bold mb-4">Nouveau certificat</h3>
          <form @submit.prevent="createCertificat">
            <label class="text-sm text-gray-600 mb-1 block">Contenu du certificat</label>
            <textarea v-model="certForm.notes" placeholder="Ex: Je soussigné Docteur X, certifie avoir examiné..." required class="input mt-1 h-32" rows="4"></textarea>
            <div class="mt-5 flex gap-3">
              <button type="submit" class="btn-primary">Créer</button>
              <button type="button" @click="showCert = false" class="btn-secondary">Annuler</button>
            </div>
          </form>
        </div>
      </div>

      <div v-if="showArret" class="modal-overlay" @click.self="showArret = false">
        <div class="modal-card">
          <div class="flex justify-between items-center mb-6">
             <h3 class="text-lg font-bold text-gray-900">
               {{ isEditingArret ? 'Modifier l\'arrêt' : 'Nouvel arrêt de travail' }}
             </h3>
             <label class="flex items-center cursor-pointer select-none">
                <div class="relative">
                  <input type="checkbox" v-model="arretForm.prolongation" class="sr-only peer">
                  <div class="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                </div>
                <span class="ml-3 text-sm font-medium text-gray-700">
                  {{ arretForm.prolongation ? 'Prolongation' : 'Arrêt initial' }}
                </span>
              </label>
          </div>
          <form @submit.prevent="submitArret">
            <div class="bg-gray-50 p-4 rounded-xl border border-gray-100 mb-4">
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Du (Inclus)</label>
                  <input type="date" v-model="arretForm.start_date" required class="input bg-white" />
                </div>
                <div>
                  <label class="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Au (Inclus)</label>
                  <input type="date" v-model="arretForm.end_date" required class="input bg-white" />
                </div>
              </div>
              <div class="mt-3 flex justify-end">
                <div class="text-sm font-medium" :class="computedArretDuration > 0 ? 'text-indigo-600' : 'text-red-500'">
                  Durée calculée: {{ computedArretDuration }} jour{{ computedArretDuration > 1 ? 's' : '' }}
                </div>
              </div>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Motif médical</label>
              <textarea v-model="arretForm.reason" placeholder="Ex: Grippe saisonnière, repos nécessaire..." class="input" rows="3"></textarea>
            </div>
            <div class="mt-6 flex justify-end gap-3 pt-4 border-t border-gray-100">
              <button type="button" @click="showArret = false" class="btn-secondary">Annuler</button>
              <button type="submit" class="btn-primary px-8">
                {{ isEditingArret ? 'Mettre à jour' : 'Créer l\'arrêt' }}
              </button>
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

<style scoped>
@reference '../style.css';

.btn-icon {
  @apply p-2 rounded-lg transition-colors duration-200;
}

@layer utilities {
  .card {
    @apply bg-white rounded-xl shadow-sm p-4 border border-gray-100;
  }
  .btn-primary {
    @apply bg-indigo-600 text-white px-5 py-2 rounded-lg font-medium hover:bg-indigo-700 transition;
  }
  .btn-delete {
    @apply bg-red-100 text-red-700 px-4 py-1.5 rounded text-sm font-medium hover:bg-red-200 transition;
  }
  .btn-secondary {
    @apply bg-gray-200 text-gray-800 px-5 py-2 rounded-lg font-medium hover:bg-gray-300 transition;
  }
  .input {
    @apply w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500;
  }
  .modal-overlay {
    @apply fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm p-4;
  }
  .modal-card {
    @apply bg-white rounded-2xl p-8 w-full max-w-lg shadow-2xl;
  }
}
</style>


<!-- <script setup lang="ts"> -->
<!-- import { ref, computed } from 'vue' -->
<!-- import axios from 'axios' -->
<!-- import { format, differenceInDays, parseISO, addDays } from 'date-fns' -->
<!-- import type { Patient } from '../types/patient' -->
<!-- import { Icon } from '@iconify/vue' -->

<!-- const props = defineProps<{ -->
  <!-- patient: Patient -->
<!-- }>() -->

<!-- const emit = defineEmits(['refresh-patient']) -->
<!-- const refresh = () => emit('refresh-patient') -->

<!-- // --- State --- -->
<!-- const ordonnances = computed(() => props.patient?.ordonnances || []) -->
<!-- const certificats = computed(() => props.patient?.certificats || []) -->
<!-- const arrets = computed(() => props.patient?.arrets || []) -->
<!-- const stomatos = computed(() => props.patient?.stomatos || []) -->

<!-- // Collapsible Sections State -->
<!-- const expandedSections = ref({ -->
  <!-- ordonnances: true, -->
  <!-- certificats: false, -->
  <!-- arrets: false, -->
  <!-- stomatos: false -->
<!-- }) -->

<!-- const toggleSection = (section: keyof typeof expandedSections.value) => { -->
  <!-- expandedSections.value[section] = !expandedSections.value[section] -->
<!-- } -->

<!-- // Modals state -->
<!-- const showOrdo = ref(false) -->
<!-- const showCert = ref(false) -->
<!-- const showArret = ref(false) -->
<!-- const showStomato = ref(false) -->
<!-- const isEditingArret = ref(false) -->

<!-- const today = new Date().toISOString().split('T')[0] -->

<!-- // --- Forms --- -->
<!-- const useOrdonnanceDate = ref(true) // Toggle state for date -->

<!-- const ordoForm = ref({ -->
  <!-- date: today, -->
  <!-- medications: [{ medoc: '', poso: '', qsp: '' }] -->
<!-- }) -->
<!-- const certForm = ref({ notes: '' }) -->
<!-- const arretForm = ref({ -->
  <!-- id: null as number | null, -->
  <!-- start_date: today, -->
  <!-- end_date: today, -->
  <!-- reason: '', -->
  <!-- prolongation: false -->
<!-- }) -->
<!-- const stomatoForm = ref({ date: today, findings: '', treatment: '' }) -->

<!-- // --- Helpers --- -->
<!-- const formatDate = (d: string | Date | null) => { -->
  <!-- if (!d) return 'N/A' -->
  <!-- return format(new Date(d), 'dd/MM/yyyy') -->
<!-- } -->

<!-- const getArretEndDate = (startDate: string, duration: number) => { -->
  <!-- if (!startDate || !duration) return 'N/A' -->
  <!-- const end = addDays(new Date(startDate), duration - 1) -->
  <!-- return format(end, 'dd/MM/yyyy') -->
<!-- } -->

<!-- const computedArretDuration = computed(() => { -->
  <!-- const start = parseISO(arretForm.value.start_date) -->
  <!-- const end = parseISO(arretForm.value.end_date) -->
  <!-- const diff = differenceInDays(end, start) + 1 -->
  <!-- return diff > 0 ? diff : 0 -->
<!-- }) -->

<!-- const resetForms = () => { -->
  <!-- useOrdonnanceDate.value = true // Reset toggle default -->
  <!-- ordoForm.value = { date: today, medications: [{ medoc: '', poso: '', qsp: '' }] } -->
  <!-- certForm.value = { notes: '' } -->
  <!-- isEditingArret.value = false -->
  <!-- arretForm.value = { id: null, start_date: today, end_date: today, reason: '', prolongation: false } -->
  <!-- stomatoForm.value = { date: today, findings: '', treatment: '' } -->
<!-- } -->

<!-- const getApiUrl = (path: string) => { -->
  <!-- const baseURL = axios.defaults.baseURL || '' -->
  <!-- return `${baseURL.replace(/\/$/, '')}/${path.replace(/^\//, '')}` -->
<!-- } -->

<!-- const openPdf = (path: string) => { -->
  <!-- if (typeof window !== 'undefined') { -->
    <!-- window.open(getApiUrl(path), '_blank') -->
  <!-- } -->
<!-- } -->

<!-- // --- Actions --- -->
<!-- const openArretModal = (arret?: any) => { -->
  <!-- resetForms() -->
  <!-- if (arret) { -->
    <!-- isEditingArret.value = true -->
    <!-- const start = new Date(arret.arret_date) -->
    <!-- const end = addDays(start, arret.duration - 1) -->
    <!-- arretForm.value = { -->
      <!-- id: arret.id, -->
      <!-- start_date: arret.arret_date, -->
      <!-- end_date: end.toISOString().split('T')[0], -->
      <!-- reason: arret.observation || '', -->
      <!-- prolongation: arret.prolongation -->
    <!-- } -->
  <!-- } else { -->
    <!-- isEditingArret.value = false -->
    <!-- arretForm.value = { id: null, start_date: today, end_date: today, reason: '', prolongation: false } -->
  <!-- } -->
  <!-- showArret.value = true -->
<!-- } -->

<!-- const submitArret = async () => { -->
  <!-- try { -->
    <!-- const start = parseISO(arretForm.value.start_date) -->
    <!-- const end = parseISO(arretForm.value.end_date) -->
    <!-- const durationDays = differenceInDays(end, start) + 1 -->

    <!-- if (durationDays <= 0) { -->
      <!-- alert('La date de fin doit être postérieure à la date de début.') -->
      <!-- return -->
    <!-- } -->

    <!-- const payload = { -->
      <!-- arret_date: arretForm.value.start_date, -->
      <!-- duration: durationDays, -->
      <!-- observation: arretForm.value.reason, -->
      <!-- prolongation: arretForm.value.prolongation -->
    <!-- } -->

    <!-- if (isEditingArret.value && arretForm.value.id) { -->
      <!-- await axios.put(`/arrets/${arretForm.value.id}`, payload) -->
    <!-- } else { -->
      <!-- await axios.post('/arrets/', { ...payload, patient_id: props.patient.id }) -->
    <!-- } -->
    <!-- showArret.value = false -->
    <!-- resetForms() -->
    <!-- refresh() -->
  <!-- } catch (e) { -->
    <!-- console.error(e) -->
    <!-- alert('Erreur lors de la sauvegarde de l\'arrêt') -->
  <!-- } -->
<!-- } -->

<!-- const createOrdonnance = async () => { -->
  <!-- try { -->
    <!-- // Logic for optional date -->
    <!-- const selectedDate = useOrdonnanceDate.value ? ordoForm.value.date : null -->

    <!-- const payload: any = { -->
      <!-- patient_id: props.patient.id, -->
      <!-- ordonnance_date: selectedDate, // Sends null if toggle is off -->
    <!-- } -->
    <!-- ordoForm.value.medications.forEach((item, index) => { -->
      <!-- if (index < 15 && item.medoc.trim()) { -->
        <!-- const i = index + 1 -->
        <!-- payload[`medoc${i}`] = item.medoc -->
        <!-- payload[`poso${i}`] = item.poso -->
        <!-- payload[`qsp${i}`] = item.qsp -->
      <!-- } -->
    <!-- }) -->
    <!-- await axios.post('/ordonnances/', payload) -->
    <!-- showOrdo.value = false -->
    <!-- resetForms() -->
    <!-- refresh() -->
  <!-- } catch (e) { -->
    <!-- console.error(e) -->
    <!-- alert('Error creating ordonnance') -->
  <!-- } -->
<!-- } -->

<!-- const createCertificat = async () => { -->
  <!-- try { -->
    <!-- const payload = { -->
      <!-- patient_id: props.patient.id, -->
      <!-- certificat_date: today, -->
      <!-- declaration: certForm.value.notes, -->
      <!-- closing: "Certificat remis en main propre pour servir et valoir ce que de droit." -->
    <!-- } -->
    <!-- await axios.post('/certificats/', payload) -->
    <!-- showCert.value = false -->
    <!-- resetForms() -->
    <!-- refresh() -->
  <!-- } catch (e) { -->
    <!-- console.error(e) -->
    <!-- alert('Error creating certificat') -->
  <!-- } -->
<!-- } -->

<!-- const createStomato = async () => { -->
  <!-- try { -->
    <!-- const payload = { -->
      <!-- patient_id: props.patient.id, -->
      <!-- stomato_date: stomatoForm.value.date || today, -->
      <!-- diagnostic: stomatoForm.value.findings, -->
      <!-- atb_therapie: stomatoForm.value.treatment, -->
      <!-- avk_interruption: false -->
    <!-- } -->
    <!-- await axios.post('/stomatos/', payload) -->
    <!-- showStomato.value = false -->
    <!-- resetForms() -->
    <!-- refresh() -->
  <!-- } catch (e) { -->
    <!-- console.error(e) -->
    <!-- alert('Error creating Stomato record') -->
  <!-- } -->
<!-- } -->

<!-- const deleteItem = async (endpoint: string, id: number) => { -->
  <!-- if (!confirm('Supprimer cet élément ?')) return -->
  <!-- try { -->
    <!-- await axios.delete(`/${endpoint}/${id}`) -->
    <!-- refresh() -->
  <!-- } catch (e) { -->
    <!-- console.error(e) -->
    <!-- alert('Error deleting item') -->
  <!-- } -->
<!-- } -->

<!-- const addMedicationLine = () => { -->
  <!-- if (ordoForm.value.medications.length < 15) { -->
    <!-- ordoForm.value.medications.push({ medoc: '', poso: '', qsp: '' }) -->
  <!-- } -->
<!-- } -->
<!-- const removeMedicationLine = (index: number) => { -->
  <!-- if (ordoForm.value.medications.length > 1) { -->
    <!-- ordoForm.value.medications.splice(index, 1) -->
  <!-- } -->
<!-- } -->
<!-- </script> -->

<!-- <template> -->
  <!-- <div class="space-y-6 py-6"> -->

    <!-- <section class="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden"> -->
      <!-- <div -->
        <!-- @click="toggleSection('ordonnances')" -->
        <!-- class="flex justify-between items-center px-6 py-4 cursor-pointer hover:bg-gray-50 transition-colors select-none" -->
      <!-- > -->
        <!-- <div class="flex items-center gap-3"> -->
          <!-- <Icon -->
            <!-- icon="mdi:chevron-down" -->
            <!-- class="w-6 h-6 text-gray-400 transition-transform duration-300" -->
            <!-- :class="{ '-rotate-90': !expandedSections.ordonnances }" -->
          <!-- /> -->
          <!-- <h2 class="text-xl font-bold text-gray-800">Ordonnances</h2> -->
          <!-- <span class="text-sm bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{{ ordonnances.length }}</span> -->
        <!-- </div> -->
        <!-- <button @click.stop="showOrdo = true; resetForms()" class="btn-secondary text-sm py-1.5 px-3"> -->
          <!-- + Nouvelle -->
        <!-- </button> -->
      <!-- </div> -->

      <!-- <div v-show="expandedSections.ordonnances" class="px-6 pb-6 pt-2 border-t border-gray-100 bg-gray-50/30"> -->
        <!-- <div v-if="ordonnances.length" class="grid grid-cols-1 gap-4"> -->
          <!-- <div v-for="o in ordonnances" :key="o.id" class="card hover:shadow-md transition bg-white"> -->
            <!-- <div class="flex justify-between items-start"> -->
              <!-- <div> -->
                <!-- <p class="font-semibold text-lg text-gray-900">{{ o.medoc1 || 'Médicaments multiples' }} ...</p> -->
                <!-- <p class="text-xs text-gray-500 mt-1 flex items-center gap-1"> -->
                  <!-- <Icon icon="mdi:calendar" class="w-3 h-3" /> -->
                  <!-- {{ formatDate(o.ordonnance_date) }} -->
                <!-- </p> -->
              <!-- </div> -->
              <!-- <div class="flex gap-2"> -->
                <!-- <button @click="openPdf(`ordonnances/api/patients/${props.patient.slug}/ordonnances/${o.id}`)" class="btn-icon text-blue-600 bg-blue-50 hover:bg-blue-100" title="PDF"> -->
                  <!-- <Icon icon="mdi:file-pdf-box" class="w-5 h-5" /> -->
                <!-- </button> -->
                <!-- <button @click="deleteItem('ordonnances', o.id)" class="btn-icon text-red-600 bg-red-50 hover:bg-red-100" title="Supprimer"> -->
                  <!-- <Icon icon="mdi:trash-can" class="w-5 h-5" /> -->
                <!-- </button> -->
              <!-- </div> -->
            <!-- </div> -->
          <!-- </div> -->
        <!-- </div> -->
        <!-- <p v-else class="text-gray-500 italic py-4 text-center">Aucune ordonnance enregistrée.</p> -->
      <!-- </div> -->
    <!-- </section> -->

    <!-- <section class="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden"> -->
      <!-- <div -->
        <!-- @click="toggleSection('certificats')" -->
        <!-- class="flex justify-between items-center px-6 py-4 cursor-pointer hover:bg-gray-50 transition-colors select-none" -->
      <!-- > -->
        <!-- <div class="flex items-center gap-3"> -->
          <!-- <Icon -->
            <!-- icon="mdi:chevron-down" -->
            <!-- class="w-6 h-6 text-gray-400 transition-transform duration-300" -->
            <!-- :class="{ '-rotate-90': !expandedSections.certificats }" -->
          <!-- /> -->
          <!-- <h2 class="text-xl font-bold text-gray-800">Certificats médicaux</h2> -->
          <!-- <span class="text-sm bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{{ certificats.length }}</span> -->
        <!-- </div> -->
        <!-- <button @click.stop="showCert = true; resetForms()" class="btn-secondary text-sm py-1.5 px-3"> -->
          <!-- + Nouveau -->
        <!-- </button> -->
      <!-- </div> -->

      <!-- <div v-show="expandedSections.certificats" class="px-6 pb-6 pt-2 border-t border-gray-100 bg-gray-50/30"> -->
        <!-- <div v-if="certificats.length" class="grid grid-cols-1 gap-4"> -->
          <!-- <div v-for="c in certificats" :key="c.id" class="card hover:shadow-md transition bg-white"> -->
            <!-- <div class="flex justify-between items-start"> -->
              <!-- <div class="max-w-2xl"> -->
                <!-- <p class="font-semibold text-lg text-gray-900">Certificat Médical</p> -->
                <!-- <p class="text-gray-600 truncate mt-1">{{ c.declaration }}</p> -->
                <!-- <p class="text-xs text-gray-500 mt-2 flex items-center gap-1"> -->
                  <!-- <Icon icon="mdi:calendar" class="w-3 h-3" /> -->
                  <!-- Émis le {{ formatDate(c.certificat_date) }} -->
                <!-- </p> -->
              <!-- </div> -->
              <!-- <div class="flex gap-2"> -->
                <!-- <button @click="openPdf(`certificats/api/patients/${props.patient.slug}/certificats/${c.id}`)" class="btn-icon text-blue-600 bg-blue-50 hover:bg-blue-100" title="PDF"> -->
                  <!-- <Icon icon="mdi:file-pdf-box" class="w-5 h-5" /> -->
                <!-- </button> -->
                <!-- <button @click="deleteItem('certificats', c.id)" class="btn-icon text-red-600 bg-red-50 hover:bg-red-100" title="Supprimer"> -->
                  <!-- <Icon icon="mdi:trash-can" class="w-5 h-5" /> -->
                <!-- </button> -->
              <!-- </div> -->
            <!-- </div> -->
          <!-- </div> -->
        <!-- </div> -->
        <!-- <p v-else class="text-gray-500 italic py-4 text-center">Aucun certificat enregistré.</p> -->
      <!-- </div> -->
    <!-- </section> -->

    <!-- <section class="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden"> -->
      <!-- <div -->
        <!-- @click="toggleSection('arrets')" -->
        <!-- class="flex justify-between items-center px-6 py-4 cursor-pointer hover:bg-gray-50 transition-colors select-none" -->
      <!-- > -->
        <!-- <div class="flex items-center gap-3"> -->
          <!-- <Icon -->
            <!-- icon="mdi:chevron-down" -->
            <!-- class="w-6 h-6 text-gray-400 transition-transform duration-300" -->
            <!-- :class="{ '-rotate-90': !expandedSections.arrets }" -->
          <!-- /> -->
          <!-- <h2 class="text-xl font-bold text-gray-800">Arrêts de travail</h2> -->
          <!-- <span class="text-sm bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{{ arrets.length }}</span> -->
        <!-- </div> -->
        <!-- <button @click.stop="openArretModal()" class="btn-secondary text-sm py-1.5 px-3"> -->
          <!-- + Nouvel arrêt -->
        <!-- </button> -->
      <!-- </div> -->

      <!-- <div v-show="expandedSections.arrets" class="px-6 pb-6 pt-2 border-t border-gray-100 bg-gray-50/30"> -->
        <!-- <div v-if="arrets.length" class="grid grid-cols-1 gap-4"> -->
          <!-- <div v-for="a in arrets" :key="a.id" class="card relative overflow-hidden group hover:shadow-lg transition bg-white"> -->
            <!-- <div class="absolute left-0 top-0 bottom-0 w-1.5" :class="a.prolongation ? 'bg-orange-500' : 'bg-indigo-500'"></div> -->
            <!-- <div class="flex justify-between items-start pl-4 pr-2 py-2"> -->
              <!-- <div> -->
                <!-- <div class="flex items-center gap-3 mb-1"> -->
                  <!-- <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide border" -->
                    <!-- :class="a.prolongation ? 'bg-orange-50 text-orange-700 border-orange-200' : 'bg-indigo-50 text-indigo-700 border-indigo-200'"> -->
                    <!-- {{ a.prolongation ? 'Prolongation' : 'Initiale' }} -->
                  <!-- </span> -->
                  <!-- <span class="text-sm font-medium text-gray-500"> -->
                     <!-- {{ a.duration }} jour{{ a.duration > 1 ? 's' : '' }} -->
                  <!-- </span> -->
                <!-- </div> -->
                <!-- <div class="flex items-center gap-2 text-gray-900 font-semibold text-lg"> -->
                   <!-- <span>Du {{ formatDate(a.arret_date) }}</span> -->
                   <!-- <Icon icon="mdi:arrow-right" class="w-4 h-4 text-gray-400" /> -->
                   <!-- <span>Au {{ getArretEndDate(a.arret_date, a.duration) }}</span> -->
                <!-- </div> -->
                <!-- <p v-if="a.observation" class="text-gray-600 mt-2 text-sm bg-gray-100 p-2 rounded-lg border border-gray-200 inline-block"> -->
                  <!-- <span class="font-medium text-gray-500">Motif:</span> {{ a.observation }} -->
                <!-- </p> -->
              <!-- </div> -->
              <!-- <div class="flex gap-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"> -->
                <!-- <button @click="openPdf(`arrets/api/patients/${props.patient.slug}/arrets/${a.id}`)" class="btn-icon text-blue-600 bg-blue-50 hover:bg-blue-100" title="PDF"> -->
                  <!-- <Icon icon="mdi:file-pdf-box" class="w-5 h-5" /> -->
                <!-- </button> -->
                <!-- <button @click="openArretModal(a)" class="btn-icon text-indigo-600 bg-indigo-50 hover:bg-indigo-100" title="Modifier"> -->
                  <!-- <Icon icon="mdi:pencil" class="w-5 h-5" /> -->
                <!-- </button> -->
                <!-- <button @click="deleteItem('arrets', a.id)" class="btn-icon text-red-600 bg-red-50 hover:bg-red-100" title="Supprimer"> -->
                  <!-- <Icon icon="mdi:trash-can" class="w-5 h-5" /> -->
                <!-- </button> -->
              <!-- </div> -->
            <!-- </div> -->
          <!-- </div> -->
        <!-- </div> -->
        <!-- <p v-else class="text-gray-500 italic py-4 text-center">Aucun arrêt de travail.</p> -->
      <!-- </div> -->
    <!-- </section> -->

    <!-- <section class="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden"> -->
      <!-- <div -->
        <!-- @click="toggleSection('stomatos')" -->
        <!-- class="flex justify-between items-center px-6 py-4 cursor-pointer hover:bg-gray-50 transition-colors select-none" -->
      <!-- > -->
        <!-- <div class="flex items-center gap-3"> -->
          <!-- <Icon -->
            <!-- icon="mdi:chevron-down" -->
            <!-- class="w-6 h-6 text-gray-400 transition-transform duration-300" -->
            <!-- :class="{ '-rotate-90': !expandedSections.stomatos }" -->
          <!-- /> -->
          <!-- <h2 class="text-xl font-bold text-gray-800">Examens stomatologiques</h2> -->
          <!-- <span class="text-sm bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{{ stomatos.length }}</span> -->
        <!-- </div> -->
        <!-- <button @click.stop="showStomato = true; resetForms(); stomatoForm.date = today" class="btn-secondary text-sm py-1.5 px-3"> -->
          <!-- + Nouveau -->
        <!-- </button> -->
      <!-- </div> -->

      <!-- <div v-show="expandedSections.stomatos" class="px-6 pb-6 pt-2 border-t border-gray-100 bg-gray-50/30"> -->
        <!-- <div v-if="stomatos.length" class="grid grid-cols-1 gap-4"> -->
          <!-- <div v-for="s in stomatos" :key="s.id" class="card hover:shadow-md transition bg-white"> -->
            <!-- <div class="flex justify-between items-start"> -->
              <!-- <div> -->
                <!-- <p class="text-sm text-gray-500 mb-1 flex items-center gap-1"> -->
                  <!-- <Icon icon="mdi:calendar" class="w-3 h-3" /> -->
                  <!-- {{ formatDate(s.stomato_date) }} -->
                <!-- </p> -->
                <!-- <p class="font-medium text-gray-900"><span class="text-gray-500 font-normal">Diagnostic:</span> {{ s.diagnostic || s.teeth }}</p> -->
                <!-- <p class="text-sm text-gray-700 mt-1"><span class="text-gray-500">Traitement:</span> {{ s.atb_therapie || s.comments || 'Aucun' }}</p> -->
              <!-- </div> -->
              <!-- <button @click="deleteItem('stomatos', s.id)" class="btn-icon text-red-600 bg-red-50 hover:bg-red-100" title="Supprimer"> -->
                <!-- <Icon icon="mdi:trash-can" class="w-5 h-5" /> -->
              <!-- </button> -->
            <!-- </div> -->
          <!-- </div> -->
        <!-- </div> -->
        <!-- <p v-else class="text-gray-500 italic py-4 text-center">Aucun examen stomatologique.</p> -->
      <!-- </div> -->
    <!-- </section> -->

    <!-- <teleport to="body"> -->

      <!-- <div v-if="showOrdo" class="modal-overlay" @click.self="showOrdo = false"> -->
        <!-- <div class="modal-card max-w-4xl"> -->
           <!-- <h3 class="text-lg font-bold mb-4">Nouvelle ordonnance</h3> -->
          <!-- <form @submit.prevent="createOrdonnance"> -->
            <!-- <div class="mb-6 bg-gray-50 p-4 rounded-lg border border-gray-200"> -->

              <!-- <div class="flex items-center justify-between mb-2"> -->
                <!-- <label class="block text-sm font-bold text-gray-700">Date de l'ordonnance</label> -->
                <!-- <label class="flex items-center cursor-pointer"> -->
                  <!-- <div class="relative"> -->
                    <!-- <input type="checkbox" v-model="useOrdonnanceDate" class="sr-only peer"> -->
                    <!-- <div class="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div> -->
                  <!-- </div> -->
                  <!-- <span class="ml-3 text-xs font-medium text-gray-500">{{ useOrdonnanceDate ? 'Inclure la date' : 'Pas de date' }}</span> -->
                <!-- </label> -->
              <!-- </div> -->

              <!-- <div v-if="useOrdonnanceDate"> -->
                <!-- <input type="date" v-model="ordoForm.date" class="input max-w-xs bg-white" required /> -->
              <!-- </div> -->
              <!-- <div v-else class="text-sm text-gray-400 italic p-2 border border-dashed border-gray-300 rounded bg-gray-50"> -->
                <!-- La date ne sera pas incluse sur l'ordonnance. -->
              <!-- </div> -->

            <!-- </div> -->
            <!-- <div class="grid grid-cols-12 gap-2 mb-2 text-xs font-semibold text-gray-500"> -->
              <!-- <div class="col-span-5">Médicament</div> -->
              <!-- <div class="col-span-4">Posologie</div> -->
              <!-- <div class="col-span-2">QSP</div> -->
              <!-- <div class="col-span-1"></div> -->
            <!-- </div> -->
            <!-- <div class="max-h-[50vh] overflow-y-auto pr-2 space-y-2"> -->
              <!-- <div v-for="(line, index) in ordoForm.medications" :key="index" class="grid grid-cols-12 gap-2 items-start"> -->
                <!-- <div class="col-span-5"><input v-model="line.medoc" placeholder="Nom du médicament" class="input text-sm" /></div> -->
                <!-- <div class="col-span-4"><input v-model="line.poso" placeholder="Ex: 1cp/j" class="input text-sm" /></div> -->
                <!-- <div class="col-span-2"><input v-model="line.qsp" placeholder="Durée" class="input text-sm" /></div> -->
                <!-- <div class="col-span-1 flex justify-center"> -->
                  <!-- <button type="button" @click="removeMedicationLine(index)" class="text-red-400 hover:text-red-600 font-bold text-lg px-2" :disabled="ordoForm.medications.length === 1" v-if="ordoForm.medications.length > 1">&times;</button> -->
                <!-- </div> -->
              <!-- </div> -->
            <!-- </div> -->
            <!-- <div class="mt-2"><button type="button" @click="addMedicationLine" v-if="ordoForm.medications.length < 15" class="text-sm text-indigo-600 hover:text-indigo-800 font-medium">+ Ajouter une ligne</button></div> -->
            <!-- <div class="mt-6 flex justify-end gap-3"><button type="button" @click="showOrdo = false" class="btn-secondary">Annuler</button><button type="submit" class="btn-primary">Créer</button></div> -->
          <!-- </form> -->
        <!-- </div> -->
      <!-- </div> -->

      <!-- <div v-if="showCert" class="modal-overlay" @click.self="showCert = false"> -->
        <!-- <div class="modal-card"> -->
          <!-- <h3 class="text-lg font-bold mb-4">Nouveau certificat</h3> -->
          <!-- <form @submit.prevent="createCertificat"> -->
            <!-- <label class="text-sm text-gray-600 mb-1 block">Contenu du certificat</label> -->
            <!-- <textarea v-model="certForm.notes" placeholder="Ex: Je soussigné Docteur X, certifie avoir examiné..." required class="input mt-1 h-32" rows="4"></textarea> -->
            <!-- <div class="mt-5 flex gap-3"> -->
              <!-- <button type="submit" class="btn-primary">Créer</button> -->
              <!-- <button type="button" @click="showCert = false" class="btn-secondary">Annuler</button> -->
            <!-- </div> -->
          <!-- </form> -->
        <!-- </div> -->
      <!-- </div> -->

      <!-- <div v-if="showArret" class="modal-overlay" @click.self="showArret = false"> -->
        <!-- <div class="modal-card"> -->
          <!-- <div class="flex justify-between items-center mb-6"> -->
             <!-- <h3 class="text-lg font-bold text-gray-900"> -->
               <!-- {{ isEditingArret ? 'Modifier l\'arrêt' : 'Nouvel arrêt de travail' }} -->
             <!-- </h3> -->
             <!-- <label class="flex items-center cursor-pointer select-none"> -->
                <!-- <div class="relative"> -->
                  <!-- <input type="checkbox" v-model="arretForm.prolongation" class="sr-only peer"> -->
                  <!-- <div class="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div> -->
                <!-- </div> -->
                <!-- <span class="ml-3 text-sm font-medium text-gray-700"> -->
                  <!-- {{ arretForm.prolongation ? 'Prolongation' : 'Arrêt initial' }} -->
                <!-- </span> -->
              <!-- </label> -->
          <!-- </div> -->
          <!-- <form @submit.prevent="submitArret"> -->
            <!-- <div class="bg-gray-50 p-4 rounded-xl border border-gray-100 mb-4"> -->
              <!-- <div class="grid grid-cols-2 gap-4"> -->
                <!-- <div> -->
                  <!-- <label class="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Du (Inclus)</label> -->
                  <!-- <input type="date" v-model="arretForm.start_date" required class="input bg-white" /> -->
                <!-- </div> -->
                <!-- <div> -->
                  <!-- <label class="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Au (Inclus)</label> -->
                  <!-- <input type="date" v-model="arretForm.end_date" required class="input bg-white" /> -->
                <!-- </div> -->
              <!-- </div> -->
              <!-- <div class="mt-3 flex justify-end"> -->
                <!-- <div class="text-sm font-medium" :class="computedArretDuration > 0 ? 'text-indigo-600' : 'text-red-500'"> -->
                  <!-- Durée calculée: {{ computedArretDuration }} jour{{ computedArretDuration > 1 ? 's' : '' }} -->
                <!-- </div> -->
              <!-- </div> -->
            <!-- </div> -->
            <!-- <div> -->
              <!-- <label class="block text-sm font-medium text-gray-700 mb-1">Motif médical</label> -->
              <!-- <textarea v-model="arretForm.reason" placeholder="Ex: Grippe saisonnière, repos nécessaire..." class="input" rows="3"></textarea> -->
            <!-- </div> -->
            <!-- <div class="mt-6 flex justify-end gap-3 pt-4 border-t border-gray-100"> -->
              <!-- <button type="button" @click="showArret = false" class="btn-secondary">Annuler</button> -->
              <!-- <button type="submit" class="btn-primary px-8"> -->
                <!-- {{ isEditingArret ? 'Mettre à jour' : 'Créer l\'arrêt' }} -->
              <!-- </button> -->
            <!-- </div> -->
          <!-- </form> -->
        <!-- </div> -->
      <!-- </div> -->

      <!-- <div v-if="showStomato" class="modal-overlay" @click.self="showStomato = false"> -->
        <!-- <div class="modal-card"> -->
          <!-- <h3 class="text-lg font-bold mb-4">Nouvel examen stomatologique</h3> -->
          <!-- <form @submit.prevent="createStomato"> -->
            <!-- <input type="date" v-model="stomatoForm.date" class="input" /> -->
            <!-- <textarea v-model="stomatoForm.findings" placeholder="Diagnostic / Constatations" required class="input mt-3" rows="3"></textarea> -->
            <!-- <textarea v-model="stomatoForm.treatment" placeholder="Traitement / CAT" class="input mt-3" rows="3"></textarea> -->
            <!-- <div class="mt-5 flex gap-3"> -->
              <!-- <button type="submit" class="btn-primary">Enregistrer</button> -->
              <!-- <button type="button" @click="showStomato = false" class="btn-secondary">Annuler</button> -->
            <!-- </div> -->
          <!-- </form> -->
        <!-- </div> -->
      <!-- </div> -->

    <!-- </teleport> -->
  <!-- </div> -->
<!-- </template> -->

<!-- <style scoped> -->
<!-- @reference '../style.css'; -->

<!-- .btn-icon { -->
  <!-- @apply p-2 rounded-lg transition-colors duration-200; -->
<!-- } -->

<!-- @layer utilities { -->
  <!-- .card { -->
    <!-- @apply bg-white rounded-xl shadow-sm p-4 border border-gray-100; -->
  <!-- } -->
  <!-- .btn-primary { -->
    <!-- @apply bg-indigo-600 text-white px-5 py-2 rounded-lg font-medium hover:bg-indigo-700 transition; -->
  <!-- } -->
  <!-- .btn-delete { -->
    <!-- @apply bg-red-100 text-red-700 px-4 py-1.5 rounded text-sm font-medium hover:bg-red-200 transition; -->
  <!-- } -->
  <!-- .btn-secondary { -->
    <!-- @apply bg-gray-200 text-gray-800 px-5 py-2 rounded-lg font-medium hover:bg-gray-300 transition; -->
  <!-- } -->
  <!-- .input { -->
    <!-- @apply w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500; -->
  <!-- } -->
  <!-- .modal-overlay { -->
    <!-- @apply fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm p-4; -->
  <!-- } -->
  <!-- .modal-card { -->
    <!-- @apply bg-white rounded-2xl p-8 w-full max-w-lg shadow-2xl; -->
  <!-- } -->
<!-- } -->
<!-- </style> -->


<!-- <script setup lang="ts"> -->
<!-- import { ref, computed } from 'vue' -->
<!-- import axios from 'axios' -->
<!-- import { format, differenceInDays, parseISO, addDays } from 'date-fns' -->
<!-- import type { Patient } from '../types/patient' -->
<!-- import { Icon } from '@iconify/vue' -->

<!-- const props = defineProps<{ -->
  <!-- patient: Patient -->
<!-- }>() -->

<!-- const emit = defineEmits(['refresh-patient']) -->
<!-- const refresh = () => emit('refresh-patient') -->

<!-- // --- State --- -->
<!-- const ordonnances = computed(() => props.patient?.ordonnances || []) -->
<!-- const certificats = computed(() => props.patient?.certificats || []) -->
<!-- const arrets = computed(() => props.patient?.arrets || []) -->
<!-- const stomatos = computed(() => props.patient?.stomatos || []) -->

<!-- // Collapsible Sections State -->
<!-- const expandedSections = ref({ -->
  <!-- ordonnances: true, -->
  <!-- certificats: false, -->
  <!-- arrets: false, -->
  <!-- stomatos: false -->
<!-- }) -->

<!-- const toggleSection = (section: keyof typeof expandedSections.value) => { -->
  <!-- expandedSections.value[section] = !expandedSections.value[section] -->
<!-- } -->

<!-- // Modals state -->
<!-- const showOrdo = ref(false) -->
<!-- const showCert = ref(false) -->
<!-- const showArret = ref(false) -->
<!-- const showStomato = ref(false) -->
<!-- const isEditingArret = ref(false) -->

<!-- const today = new Date().toISOString().split('T')[0] -->

<!-- // --- Forms (Same as before) --- -->
<!-- const ordoForm = ref({ -->
  <!-- date: today, -->
  <!-- medications: [{ medoc: '', poso: '', qsp: '' }] -->
<!-- }) -->
<!-- const certForm = ref({ notes: '' }) -->
<!-- const arretForm = ref({ -->
  <!-- id: null as number | null, -->
  <!-- start_date: today, -->
  <!-- end_date: today, -->
  <!-- reason: '', -->
  <!-- prolongation: false -->
<!-- }) -->
<!-- const stomatoForm = ref({ date: today, findings: '', treatment: '' }) -->

<!-- // --- Helpers (Same as before) --- -->
<!-- const formatDate = (d: string | Date | null) => { -->
  <!-- if (!d) return 'N/A' -->
  <!-- return format(new Date(d), 'dd/MM/yyyy') -->
<!-- } -->

<!-- const getArretEndDate = (startDate: string, duration: number) => { -->
  <!-- if (!startDate || !duration) return 'N/A' -->
  <!-- const end = addDays(new Date(startDate), duration - 1) -->
  <!-- return format(end, 'dd/MM/yyyy') -->
<!-- } -->

<!-- const computedArretDuration = computed(() => { -->
  <!-- const start = parseISO(arretForm.value.start_date) -->
  <!-- const end = parseISO(arretForm.value.end_date) -->
  <!-- const diff = differenceInDays(end, start) + 1 -->
  <!-- return diff > 0 ? diff : 0 -->
<!-- }) -->

<!-- const resetForms = () => { -->
  <!-- ordoForm.value = { date: today, medications: [{ medoc: '', poso: '', qsp: '' }] } -->
  <!-- certForm.value = { notes: '' } -->
  <!-- isEditingArret.value = false -->
  <!-- arretForm.value = { id: null, start_date: today, end_date: today, reason: '', prolongation: false } -->
  <!-- stomatoForm.value = { date: today, findings: '', treatment: '' } -->
<!-- } -->

<!-- const getApiUrl = (path: string) => { -->
  <!-- const baseURL = axios.defaults.baseURL || '' -->
  <!-- return `${baseURL.replace(/\/$/, '')}/${path.replace(/^\//, '')}` -->
<!-- } -->

<!-- const openPdf = (path: string) => { -->
  <!-- if (typeof window !== 'undefined') { -->
    <!-- window.open(getApiUrl(path), '_blank') -->
  <!-- } -->
<!-- } -->

<!-- // --- Actions (Same as before) --- -->
<!-- const openArretModal = (arret?: any) => { -->
  <!-- resetForms() -->
  <!-- if (arret) { -->
    <!-- isEditingArret.value = true -->
    <!-- const start = new Date(arret.arret_date) -->
    <!-- const end = addDays(start, arret.duration - 1) -->
    <!-- arretForm.value = { -->
      <!-- id: arret.id, -->
      <!-- start_date: arret.arret_date, -->
      <!-- end_date: end.toISOString().split('T')[0], -->
      <!-- reason: arret.observation || '', -->
      <!-- prolongation: arret.prolongation -->
    <!-- } -->
  <!-- } else { -->
    <!-- isEditingArret.value = false -->
    <!-- arretForm.value = { id: null, start_date: today, end_date: today, reason: '', prolongation: false } -->
  <!-- } -->
  <!-- showArret.value = true -->
<!-- } -->

<!-- const submitArret = async () => { -->
  <!-- try { -->
    <!-- const start = parseISO(arretForm.value.start_date) -->
    <!-- const end = parseISO(arretForm.value.end_date) -->
    <!-- const durationDays = differenceInDays(end, start) + 1 -->

    <!-- if (durationDays <= 0) { -->
      <!-- alert('La date de fin doit être postérieure à la date de début.') -->
      <!-- return -->
    <!-- } -->

    <!-- const payload = { -->
      <!-- arret_date: arretForm.value.start_date, -->
      <!-- duration: durationDays, -->
      <!-- observation: arretForm.value.reason, -->
      <!-- prolongation: arretForm.value.prolongation -->
    <!-- } -->

    <!-- if (isEditingArret.value && arretForm.value.id) { -->
      <!-- await axios.put(`/arrets/${arretForm.value.id}`, payload) -->
    <!-- } else { -->
      <!-- await axios.post('/arrets/', { ...payload, patient_id: props.patient.id }) -->
    <!-- } -->
    <!-- showArret.value = false -->
    <!-- resetForms() -->
    <!-- refresh() -->
  <!-- } catch (e) { -->
    <!-- console.error(e) -->
    <!-- alert('Erreur lors de la sauvegarde de l\'arrêt') -->
  <!-- } -->
<!-- } -->

<!-- const createOrdonnance = async () => { -->
  <!-- try { -->
    <!-- const selectedDate = ordoForm.value.date ? ordoForm.value.date : today -->
    <!-- const payload: any = { -->
      <!-- patient_id: props.patient.id, -->
      <!-- ordonnance_date: selectedDate, -->
    <!-- } -->
    <!-- ordoForm.value.medications.forEach((item, index) => { -->
      <!-- if (index < 15 && item.medoc.trim()) { -->
        <!-- const i = index + 1 -->
        <!-- payload[`medoc${i}`] = item.medoc -->
        <!-- payload[`poso${i}`] = item.poso -->
        <!-- payload[`qsp${i}`] = item.qsp -->
      <!-- } -->
    <!-- }) -->
    <!-- await axios.post('/ordonnances/', payload) -->
    <!-- showOrdo.value = false -->
    <!-- resetForms() -->
    <!-- refresh() -->
  <!-- } catch (e) { -->
    <!-- console.error(e) -->
    <!-- alert('Error creating ordonnance') -->
  <!-- } -->
<!-- } -->

<!-- const createCertificat = async () => { -->
  <!-- try { -->
    <!-- const payload = { -->
      <!-- patient_id: props.patient.id, -->
      <!-- certificat_date: today, -->
      <!-- declaration: certForm.value.notes, -->
      <!-- closing: "Certificat remis en main propre pour servir et valoir ce que de droit." -->
    <!-- } -->
    <!-- await axios.post('/certificats/', payload) -->
    <!-- showCert.value = false -->
    <!-- resetForms() -->
    <!-- refresh() -->
  <!-- } catch (e) { -->
    <!-- console.error(e) -->
    <!-- alert('Error creating certificat') -->
  <!-- } -->
<!-- } -->

<!-- const createStomato = async () => { -->
  <!-- try { -->
    <!-- const payload = { -->
      <!-- patient_id: props.patient.id, -->
      <!-- stomato_date: stomatoForm.value.date || today, -->
      <!-- diagnostic: stomatoForm.value.findings, -->
      <!-- atb_therapie: stomatoForm.value.treatment, -->
      <!-- avk_interruption: false -->
    <!-- } -->
    <!-- await axios.post('/stomatos/', payload) -->
    <!-- showStomato.value = false -->
    <!-- resetForms() -->
    <!-- refresh() -->
  <!-- } catch (e) { -->
    <!-- console.error(e) -->
    <!-- alert('Error creating Stomato record') -->
  <!-- } -->
<!-- } -->

<!-- const deleteItem = async (endpoint: string, id: number) => { -->
  <!-- if (!confirm('Supprimer cet élément ?')) return -->
  <!-- try { -->
    <!-- await axios.delete(`/${endpoint}/${id}`) -->
    <!-- refresh() -->
  <!-- } catch (e) { -->
    <!-- console.error(e) -->
    <!-- alert('Error deleting item') -->
  <!-- } -->
<!-- } -->

<!-- const addMedicationLine = () => { -->
  <!-- if (ordoForm.value.medications.length < 15) { -->
    <!-- ordoForm.value.medications.push({ medoc: '', poso: '', qsp: '' }) -->
  <!-- } -->
<!-- } -->
<!-- const removeMedicationLine = (index: number) => { -->
  <!-- if (ordoForm.value.medications.length > 1) { -->
    <!-- ordoForm.value.medications.splice(index, 1) -->
  <!-- } -->
<!-- } -->
<!-- </script> -->

<!-- <template> -->
  <!-- <div class="space-y-6 py-6"> -->

    <!-- <section class="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden"> -->
      <!-- <div -->
        <!-- @click="toggleSection('ordonnances')" -->
        <!-- class="flex justify-between items-center px-6 py-4 cursor-pointer hover:bg-gray-50 transition-colors select-none" -->
      <!-- > -->
        <!-- <div class="flex items-center gap-3"> -->
          <!-- <Icon -->
            <!-- icon="mdi:chevron-down" -->
            <!-- class="w-6 h-6 text-gray-400 transition-transform duration-300" -->
            <!-- :class="{ '-rotate-90': !expandedSections.ordonnances }" -->
          <!-- /> -->
          <!-- <h2 class="text-xl font-bold text-gray-800">Ordonnances</h2> -->
          <!-- <span class="text-sm bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{{ ordonnances.length }}</span> -->
        <!-- </div> -->
        <!-- <button @click.stop="showOrdo = true; resetForms()" class="btn-secondary text-sm py-1.5 px-3"> -->
          <!-- + Nouvelle -->
        <!-- </button> -->
      <!-- </div> -->

      <!-- <div v-show="expandedSections.ordonnances" class="px-6 pb-6 pt-2 border-t border-gray-100 bg-gray-50/30"> -->
        <!-- <div v-if="ordonnances.length" class="grid grid-cols-1 gap-4"> -->
          <!-- <div v-for="o in ordonnances" :key="o.id" class="card hover:shadow-md transition bg-white"> -->
            <!-- <div class="flex justify-between items-start"> -->
              <!-- <div> -->
                <!-- <p class="font-semibold text-lg text-gray-900">{{ o.medoc1 || 'Médicaments multiples' }} ...</p> -->
                <!-- <p class="text-xs text-gray-500 mt-1 flex items-center gap-1"> -->
                  <!-- <Icon icon="mdi:calendar" class="w-3 h-3" /> -->
                  <!-- {{ formatDate(o.ordonnance_date) }} -->
                <!-- </p> -->
              <!-- </div> -->
              <!-- <div class="flex gap-2"> -->
                <!-- <button @click="openPdf(`ordonnances/api/patients/${props.patient.slug}/ordonnances/${o.id}`)" class="btn-icon text-blue-600 bg-blue-50 hover:bg-blue-100" title="PDF"> -->
                  <!-- <Icon icon="mdi:file-pdf-box" class="w-5 h-5" /> -->
                <!-- </button> -->
                <!-- <button @click="deleteItem('ordonnances', o.id)" class="btn-icon text-red-600 bg-red-50 hover:bg-red-100" title="Supprimer"> -->
                  <!-- <Icon icon="mdi:trash-can" class="w-5 h-5" /> -->
                <!-- </button> -->
              <!-- </div> -->
            <!-- </div> -->
          <!-- </div> -->
        <!-- </div> -->
        <!-- <p v-else class="text-gray-500 italic py-4 text-center">Aucune ordonnance enregistrée.</p> -->
      <!-- </div> -->
    <!-- </section> -->

    <!-- <section class="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden"> -->
      <!-- <div -->
        <!-- @click="toggleSection('certificats')" -->
        <!-- class="flex justify-between items-center px-6 py-4 cursor-pointer hover:bg-gray-50 transition-colors select-none" -->
      <!-- > -->
        <!-- <div class="flex items-center gap-3"> -->
          <!-- <Icon -->
            <!-- icon="mdi:chevron-down" -->
            <!-- class="w-6 h-6 text-gray-400 transition-transform duration-300" -->
            <!-- :class="{ '-rotate-90': !expandedSections.certificats }" -->
          <!-- /> -->
          <!-- <h2 class="text-xl font-bold text-gray-800">Certificats médicaux</h2> -->
          <!-- <span class="text-sm bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{{ certificats.length }}</span> -->
        <!-- </div> -->
        <!-- <button @click.stop="showCert = true; resetForms()" class="btn-secondary text-sm py-1.5 px-3"> -->
          <!-- + Nouveau -->
        <!-- </button> -->
      <!-- </div> -->

      <!-- <div v-show="expandedSections.certificats" class="px-6 pb-6 pt-2 border-t border-gray-100 bg-gray-50/30"> -->
        <!-- <div v-if="certificats.length" class="grid grid-cols-1 gap-4"> -->
          <!-- <div v-for="c in certificats" :key="c.id" class="card hover:shadow-md transition bg-white"> -->
            <!-- <div class="flex justify-between items-start"> -->
              <!-- <div class="max-w-2xl"> -->
                <!-- <p class="font-semibold text-lg text-gray-900">Certificat Médical</p> -->
                <!-- <p class="text-gray-600 truncate mt-1">{{ c.declaration }}</p> -->
                <!-- <p class="text-xs text-gray-500 mt-2 flex items-center gap-1"> -->
                  <!-- <Icon icon="mdi:calendar" class="w-3 h-3" /> -->
                  <!-- Émis le {{ formatDate(c.certificat_date) }} -->
                <!-- </p> -->
              <!-- </div> -->
              <!-- <div class="flex gap-2"> -->
                <!-- <button @click="openPdf(`certificats/api/patients/${props.patient.slug}/certificats/${c.id}`)" class="btn-icon text-blue-600 bg-blue-50 hover:bg-blue-100" title="PDF"> -->
                  <!-- <Icon icon="mdi:file-pdf-box" class="w-5 h-5" /> -->
                <!-- </button> -->
                <!-- <button @click="deleteItem('certificats', c.id)" class="btn-icon text-red-600 bg-red-50 hover:bg-red-100" title="Supprimer"> -->
                  <!-- <Icon icon="mdi:trash-can" class="w-5 h-5" /> -->
                <!-- </button> -->
              <!-- </div> -->
            <!-- </div> -->
          <!-- </div> -->
        <!-- </div> -->
        <!-- <p v-else class="text-gray-500 italic py-4 text-center">Aucun certificat enregistré.</p> -->
      <!-- </div> -->
    <!-- </section> -->

    <!-- <section class="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden"> -->
      <!-- <div -->
        <!-- @click="toggleSection('arrets')" -->
        <!-- class="flex justify-between items-center px-6 py-4 cursor-pointer hover:bg-gray-50 transition-colors select-none" -->
      <!-- > -->
        <!-- <div class="flex items-center gap-3"> -->
          <!-- <Icon -->
            <!-- icon="mdi:chevron-down" -->
            <!-- class="w-6 h-6 text-gray-400 transition-transform duration-300" -->
            <!-- :class="{ '-rotate-90': !expandedSections.arrets }" -->
          <!-- /> -->
          <!-- <h2 class="text-xl font-bold text-gray-800">Arrêts de travail</h2> -->
          <!-- <span class="text-sm bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{{ arrets.length }}</span> -->
        <!-- </div> -->
        <!-- <button @click.stop="openArretModal()" class="btn-secondary text-sm py-1.5 px-3"> -->
          <!-- + Nouvel arrêt -->
        <!-- </button> -->
      <!-- </div> -->

      <!-- <div v-show="expandedSections.arrets" class="px-6 pb-6 pt-2 border-t border-gray-100 bg-gray-50/30"> -->
        <!-- <div v-if="arrets.length" class="grid grid-cols-1 gap-4"> -->
          <!-- <div v-for="a in arrets" :key="a.id" class="card relative overflow-hidden group hover:shadow-lg transition bg-white"> -->
            <!-- <div class="absolute left-0 top-0 bottom-0 w-1.5" :class="a.prolongation ? 'bg-orange-500' : 'bg-indigo-500'"></div> -->
            <!-- <div class="flex justify-between items-start pl-4 pr-2 py-2"> -->
              <!-- <div> -->
                <!-- <div class="flex items-center gap-3 mb-1"> -->
                  <!-- <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide border" -->
                    <!-- :class="a.prolongation ? 'bg-orange-50 text-orange-700 border-orange-200' : 'bg-indigo-50 text-indigo-700 border-indigo-200'"> -->
                    <!-- {{ a.prolongation ? 'Prolongation' : 'Initiale' }} -->
                  <!-- </span> -->
                  <!-- <span class="text-sm font-medium text-gray-500"> -->
                     <!-- {{ a.duration }} jour{{ a.duration > 1 ? 's' : '' }} -->
                  <!-- </span> -->
                <!-- </div> -->
                <!-- <div class="flex items-center gap-2 text-gray-900 font-semibold text-lg"> -->
                   <!-- <span>Du {{ formatDate(a.arret_date) }}</span> -->
                   <!-- <Icon icon="mdi:arrow-right" class="w-4 h-4 text-gray-400" /> -->
                   <!-- <span>Au {{ getArretEndDate(a.arret_date, a.duration) }}</span> -->
                <!-- </div> -->
                <!-- <p v-if="a.observation" class="text-gray-600 mt-2 text-sm bg-gray-100 p-2 rounded-lg border border-gray-200 inline-block"> -->
                  <!-- <span class="font-medium text-gray-500">Motif:</span> {{ a.observation }} -->
                <!-- </p> -->
              <!-- </div> -->
              <!-- <div class="flex gap-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"> -->
                <!-- <button @click="openPdf(`arrets/api/patients/${props.patient.slug}/arrets/${a.id}`)" class="btn-icon text-blue-600 bg-blue-50 hover:bg-blue-100" title="PDF"> -->
                  <!-- <Icon icon="mdi:file-pdf-box" class="w-5 h-5" /> -->
                <!-- </button> -->
                <!-- <button @click="openArretModal(a)" class="btn-icon text-indigo-600 bg-indigo-50 hover:bg-indigo-100" title="Modifier"> -->
                  <!-- <Icon icon="mdi:pencil" class="w-5 h-5" /> -->
                <!-- </button> -->
                <!-- <button @click="deleteItem('arrets', a.id)" class="btn-icon text-red-600 bg-red-50 hover:bg-red-100" title="Supprimer"> -->
                  <!-- <Icon icon="mdi:trash-can" class="w-5 h-5" /> -->
                <!-- </button> -->
              <!-- </div> -->
            <!-- </div> -->
          <!-- </div> -->
        <!-- </div> -->
        <!-- <p v-else class="text-gray-500 italic py-4 text-center">Aucun arrêt de travail.</p> -->
      <!-- </div> -->
    <!-- </section> -->

    <!-- <section class="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden"> -->
      <!-- <div -->
        <!-- @click="toggleSection('stomatos')" -->
        <!-- class="flex justify-between items-center px-6 py-4 cursor-pointer hover:bg-gray-50 transition-colors select-none" -->
      <!-- > -->
        <!-- <div class="flex items-center gap-3"> -->
          <!-- <Icon -->
            <!-- icon="mdi:chevron-down" -->
            <!-- class="w-6 h-6 text-gray-400 transition-transform duration-300" -->
            <!-- :class="{ '-rotate-90': !expandedSections.stomatos }" -->
          <!-- /> -->
          <!-- <h2 class="text-xl font-bold text-gray-800">Examens stomatologiques</h2> -->
          <!-- <span class="text-sm bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{{ stomatos.length }}</span> -->
        <!-- </div> -->
        <!-- <button @click.stop="showStomato = true; resetForms(); stomatoForm.date = today" class="btn-secondary text-sm py-1.5 px-3"> -->
          <!-- + Nouveau -->
        <!-- </button> -->
      <!-- </div> -->

      <!-- <div v-show="expandedSections.stomatos" class="px-6 pb-6 pt-2 border-t border-gray-100 bg-gray-50/30"> -->
        <!-- <div v-if="stomatos.length" class="grid grid-cols-1 gap-4"> -->
          <!-- <div v-for="s in stomatos" :key="s.id" class="card hover:shadow-md transition bg-white"> -->
            <!-- <div class="flex justify-between items-start"> -->
              <!-- <div> -->
                <!-- <p class="text-sm text-gray-500 mb-1 flex items-center gap-1"> -->
                  <!-- <Icon icon="mdi:calendar" class="w-3 h-3" /> -->
                  <!-- {{ formatDate(s.stomato_date) }} -->
                <!-- </p> -->
                <!-- <p class="font-medium text-gray-900"><span class="text-gray-500 font-normal">Diagnostic:</span> {{ s.diagnostic || s.teeth }}</p> -->
                <!-- <p class="text-sm text-gray-700 mt-1"><span class="text-gray-500">Traitement:</span> {{ s.atb_therapie || s.comments || 'Aucun' }}</p> -->
              <!-- </div> -->
              <!-- <button @click="deleteItem('stomatos', s.id)" class="btn-icon text-red-600 bg-red-50 hover:bg-red-100" title="Supprimer"> -->
                <!-- <Icon icon="mdi:trash-can" class="w-5 h-5" /> -->
              <!-- </button> -->
            <!-- </div> -->
          <!-- </div> -->
        <!-- </div> -->
        <!-- <p v-else class="text-gray-500 italic py-4 text-center">Aucun examen stomatologique.</p> -->
      <!-- </div> -->
    <!-- </section> -->

    <!-- <teleport to="body"> -->

      <!-- <div v-if="showOrdo" class="modal-overlay" @click.self="showOrdo = false"> -->
        <!-- <div class="modal-card max-w-4xl"> -->
           <!-- <h3 class="text-lg font-bold mb-4">Nouvelle ordonnance</h3> -->
          <!-- <form @submit.prevent="createOrdonnance"> -->
            <!-- <div class="mb-6 bg-gray-50 p-4 rounded-lg border border-gray-200"> -->
              <!-- <label class="block text-sm font-bold text-gray-700 mb-2">Date de l'ordonnance</label> -->
              <!-- <input type="date" v-model="ordoForm.date" class="input max-w-xs" /> -->
            <!-- </div> -->
            <!-- <div class="grid grid-cols-12 gap-2 mb-2 text-xs font-semibold text-gray-500"> -->
              <!-- <div class="col-span-5">Médicament</div> -->
              <!-- <div class="col-span-4">Posologie</div> -->
              <!-- <div class="col-span-2">QSP</div> -->
              <!-- <div class="col-span-1"></div> -->
            <!-- </div> -->
            <!-- <div class="max-h-[50vh] overflow-y-auto pr-2 space-y-2"> -->
              <!-- <div v-for="(line, index) in ordoForm.medications" :key="index" class="grid grid-cols-12 gap-2 items-start"> -->
                <!-- <div class="col-span-5"><input v-model="line.medoc" placeholder="Nom du médicament" class="input text-sm" /></div> -->
                <!-- <div class="col-span-4"><input v-model="line.poso" placeholder="Ex: 1cp/j" class="input text-sm" /></div> -->
                <!-- <div class="col-span-2"><input v-model="line.qsp" placeholder="Durée" class="input text-sm" /></div> -->
                <!-- <div class="col-span-1 flex justify-center"> -->
                  <!-- <button type="button" @click="removeMedicationLine(index)" class="text-red-400 hover:text-red-600 font-bold text-lg px-2" :disabled="ordoForm.medications.length === 1" v-if="ordoForm.medications.length > 1">&times;</button> -->
                <!-- </div> -->
              <!-- </div> -->
            <!-- </div> -->
            <!-- <div class="mt-2"><button type="button" @click="addMedicationLine" v-if="ordoForm.medications.length < 15" class="text-sm text-indigo-600 hover:text-indigo-800 font-medium">+ Ajouter une ligne</button></div> -->
            <!-- <div class="mt-6 flex justify-end gap-3"><button type="button" @click="showOrdo = false" class="btn-secondary">Annuler</button><button type="submit" class="btn-primary">Créer</button></div> -->
          <!-- </form> -->
        <!-- </div> -->
      <!-- </div> -->

      <!-- <div v-if="showCert" class="modal-overlay" @click.self="showCert = false"> -->
        <!-- <div class="modal-card"> -->
          <!-- <h3 class="text-lg font-bold mb-4">Nouveau certificat</h3> -->
          <!-- <form @submit.prevent="createCertificat"> -->
            <!-- <label class="text-sm text-gray-600 mb-1 block">Contenu du certificat</label> -->
            <!-- <textarea v-model="certForm.notes" placeholder="Ex: Je soussigné Docteur X, certifie avoir examiné..." required class="input mt-1 h-32" rows="4"></textarea> -->
            <!-- <div class="mt-5 flex gap-3"> -->
              <!-- <button type="submit" class="btn-primary">Créer</button> -->
              <!-- <button type="button" @click="showCert = false" class="btn-secondary">Annuler</button> -->
            <!-- </div> -->
          <!-- </form> -->
        <!-- </div> -->
      <!-- </div> -->

      <!-- <div v-if="showArret" class="modal-overlay" @click.self="showArret = false"> -->
        <!-- <div class="modal-card"> -->
          <!-- <div class="flex justify-between items-center mb-6"> -->
             <!-- <h3 class="text-lg font-bold text-gray-900"> -->
               <!-- {{ isEditingArret ? 'Modifier l\'arrêt' : 'Nouvel arrêt de travail' }} -->
             <!-- </h3> -->
             <!-- <label class="flex items-center cursor-pointer select-none"> -->
                <!-- <div class="relative"> -->
                  <!-- <input type="checkbox" v-model="arretForm.prolongation" class="sr-only peer"> -->
                  <!-- <div class="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div> -->
                <!-- </div> -->
                <!-- <span class="ml-3 text-sm font-medium text-gray-700"> -->
                  <!-- {{ arretForm.prolongation ? 'Prolongation' : 'Arrêt initial' }} -->
                <!-- </span> -->
              <!-- </label> -->
          <!-- </div> -->
          <!-- <form @submit.prevent="submitArret"> -->
            <!-- <div class="bg-gray-50 p-4 rounded-xl border border-gray-100 mb-4"> -->
              <!-- <div class="grid grid-cols-2 gap-4"> -->
                <!-- <div> -->
                  <!-- <label class="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Du (Inclus)</label> -->
                  <!-- <input type="date" v-model="arretForm.start_date" required class="input bg-white" /> -->
                <!-- </div> -->
                <!-- <div> -->
                  <!-- <label class="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Au (Inclus)</label> -->
                  <!-- <input type="date" v-model="arretForm.end_date" required class="input bg-white" /> -->
                <!-- </div> -->
              <!-- </div> -->
              <!-- <div class="mt-3 flex justify-end"> -->
                <!-- <div class="text-sm font-medium" :class="computedArretDuration > 0 ? 'text-indigo-600' : 'text-red-500'"> -->
                  <!-- Durée calculée: {{ computedArretDuration }} jour{{ computedArretDuration > 1 ? 's' : '' }} -->
                <!-- </div> -->
              <!-- </div> -->
            <!-- </div> -->
            <!-- <div> -->
              <!-- <label class="block text-sm font-medium text-gray-700 mb-1">Motif médical</label> -->
              <!-- <textarea v-model="arretForm.reason" placeholder="Ex: Grippe saisonnière, repos nécessaire..." class="input" rows="3"></textarea> -->
            <!-- </div> -->
            <!-- <div class="mt-6 flex justify-end gap-3 pt-4 border-t border-gray-100"> -->
              <!-- <button type="button" @click="showArret = false" class="btn-secondary">Annuler</button> -->
              <!-- <button type="submit" class="btn-primary px-8"> -->
                <!-- {{ isEditingArret ? 'Mettre à jour' : 'Créer l\'arrêt' }} -->
              <!-- </button> -->
            <!-- </div> -->
          <!-- </form> -->
        <!-- </div> -->
      <!-- </div> -->

      <!-- <div v-if="showStomato" class="modal-overlay" @click.self="showStomato = false"> -->
        <!-- <div class="modal-card"> -->
          <!-- <h3 class="text-lg font-bold mb-4">Nouvel examen stomatologique</h3> -->
          <!-- <form @submit.prevent="createStomato"> -->
            <!-- <input type="date" v-model="stomatoForm.date" class="input" /> -->
            <!-- <textarea v-model="stomatoForm.findings" placeholder="Diagnostic / Constatations" required class="input mt-3" rows="3"></textarea> -->
            <!-- <textarea v-model="stomatoForm.treatment" placeholder="Traitement / CAT" class="input mt-3" rows="3"></textarea> -->
            <!-- <div class="mt-5 flex gap-3"> -->
              <!-- <button type="submit" class="btn-primary">Enregistrer</button> -->
              <!-- <button type="button" @click="showStomato = false" class="btn-secondary">Annuler</button> -->
            <!-- </div> -->
          <!-- </form> -->
        <!-- </div> -->
      <!-- </div> -->

    <!-- </teleport> -->
  <!-- </div> -->
<!-- </template> -->

<!-- <style scoped> -->
<!-- @reference '../style.css'; -->

<!-- .btn-icon { -->
  <!-- @apply p-2 rounded-lg transition-colors duration-200; -->
<!-- } -->

<!-- @layer utilities { -->
  <!-- .card { -->
    <!-- @apply bg-white rounded-xl shadow-sm p-4 border border-gray-100; -->
  <!-- } -->
  <!-- .btn-primary { -->
    <!-- @apply bg-indigo-600 text-white px-5 py-2 rounded-lg font-medium hover:bg-indigo-700 transition; -->
  <!-- } -->
  <!-- .btn-delete { -->
    <!-- @apply bg-red-100 text-red-700 px-4 py-1.5 rounded text-sm font-medium hover:bg-red-200 transition; -->
  <!-- } -->
  <!-- .btn-secondary { -->
    <!-- @apply bg-gray-200 text-gray-800 px-5 py-2 rounded-lg font-medium hover:bg-gray-300 transition; -->
  <!-- } -->
  <!-- .input { -->
    <!-- @apply w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500; -->
  <!-- } -->
  <!-- .modal-overlay { -->
    <!-- @apply fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm p-4; -->
  <!-- } -->
  <!-- .modal-card { -->
    <!-- @apply bg-white rounded-2xl p-8 w-full max-w-lg shadow-2xl; -->
  <!-- } -->
<!-- } -->
<!-- </style> -->



