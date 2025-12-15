<script setup lang="ts">
import { ref, computed } from 'vue'
import axios from 'axios'
import { format, differenceInDays, parseISO, addDays } from 'date-fns'
import type { Patient } from '../types/patient'
import { toast } from 'vue3-toastify';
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

const expandedSections = ref({
  ordonnances: true,
  certificats: false,
  arrets: false,
  stomatos: true
})

const toggleSection = (section: keyof typeof expandedSections.value) => {
  expandedSections.value[section] = !expandedSections.value[section]
}

// Modals
const showOrdo = ref(false)
const showCert = ref(false)
const showArret = ref(false)
const showStomato = ref(false)
const isEditingArret = ref(false)

const today = new Date().toISOString().split('T')[0]

// --- FORMS ---

// Ordonnance
const useOrdonnanceDate = ref(true)
const ordoForm = ref({
  id: null as number | null,
  date: today,
  medications: [{ medoc: '', poso: '', qsp: '' }]
})

// Certificat
const certForm = ref({
  id: null as number | null,
  date: today,
  type: 'MEDICAL',
  correspondant: '',
  declaration: '',
  necessite: '',
  closing: 'Certificat remis en main propre pour servir et valoir ce que de droit.'
})

// Arret
const arretForm = ref({
  id: null as number | null,
  start_date: today,
  end_date: today,
  reason: '',
  type: 'ARRET'
})

// Stomato (UPDATED with DOA)
const stomatoForm = ref({
  id: null as number | null,
  date: today,
  dentist: '',
  dentist_adress: '',
  salutation: 'CONFRERE',
  diagnostic: '',
  atb_therapie: 'Amoxicilline 2g 1h avant le geste',
  infectious_risk: 'FAIBLE',
  thrombotic_risk: 'FAIBLE',
  syncopal_risk: 'FAIBLE',
  plavix: false,
  aspirine: false,
  avk_interruption: false,
  inr_cible: 2.5,
  lovenox: 4000,
  atb: false,
  // New Fields
  doa: false,
  doa_drug: ''
})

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

const getApiUrl = (path: string) => {
  const baseURL = axios.defaults.baseURL || ''
  return `${baseURL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`
}


const openPdf = async (path: string) => {
  try {
    // 1. Fetch the PDF data as a Blob using Axios (includes Auth Token)
    const response = await axios.get(getApiUrl(path), {
      responseType: 'blob'
    })

    // 2. Create a Blob URL
    const file = new Blob([response.data], { type: 'application/pdf' })
    const fileURL = URL.createObjectURL(file)

    // 3. Open the Blob URL in a new tab
    window.open(fileURL, '_blank')
  } catch (error) {
    console.error('Error downloading PDF:', error)
    toast.error("Impossible d'ouvrir le PDF (Non autorisé)")
  }
}



const deleteItem = async (endpoint: string, id: number) => {
  if (!confirm('Supprimer cet élément ?')) return
  try {
    await axios.delete(`/${endpoint}/${id}`)
    refresh()
    toast.success('Élément supprimé.')
  } catch (e) {
    console.error(e)
    toast.error('Erreur lors de la suppression.')
  }
}

// --- UI Helpers ---
const getCertificatLabel = (type: string) => {
  switch (type) {
    case 'SPORT': return 'Sport'
    case 'APTITUDE':
    case 'APTE': return 'Aptitude'
    case 'CHRONIQUE': return 'Maladie Chronique'
    case 'POSTE': return 'Aménagement Poste'
    default: return 'Médical'
  }
}

const getCertificatColor = (type: string) => {
  switch (type) {
    case 'SPORT': return 'bg-green-100 text-green-700 border-green-200'
    case 'APTE':
    case 'APTITUDE': return 'bg-blue-100 text-blue-700 border-blue-200'
    case 'CHRONIQUE': return 'bg-purple-100 text-purple-700 border-purple-200'
    case 'POSTE': return 'bg-orange-100 text-orange-700 border-orange-200'
    default: return 'bg-gray-100 text-gray-700 border-gray-200'
  }
}

// --- RESET FUNCTIONS ---
const resetOrdoForm = () => {
  useOrdonnanceDate.value = true
  ordoForm.value = { id: null, date: today, medications: [{ medoc: '', poso: '', qsp: '' }] }
}

const resetCertForm = () => {
  certForm.value = {
    id: null,
    date: today,
    type: 'MEDICAL',
    correspondant: '',
    declaration: '',
    necessite: '',
    closing: 'Certificat remis en main propre pour servir et valoir ce que de droit.'
  }
}

const resetStomatoForm = () => {
  stomatoForm.value = {
    id: null,
    date: today,
    dentist: '',
    dentist_adress: '',
    salutation: 'CONFRERE',
    diagnostic: '',
    atb_therapie: 'Amoxicilline 2g 1h avant le geste',
    infectious_risk: 'FAIBLE',
    thrombotic_risk: 'FAIBLE',
    syncopal_risk: 'FAIBLE',
    plavix: false,
    aspirine: false,
    avk_interruption: false,
    inr_cible: 2.5,
    lovenox: 4000,
    atb: false,
    doa: false,
    doa_drug: ''
  }
}

// --- CERTIFICAT ACTIONS ---
const openEditCertificat = (cert: any) => {
  resetCertForm()
  certForm.value = {
    id: cert.id,
    date: cert.certificat_date || today,
    type: cert.type || 'MEDICAL',
    correspondant: cert.correspondant || '',
    declaration: cert.declaration || '',
    necessite: cert.necessite || '',
    closing: cert.closing || 'Certificat remis en main propre pour servir et valoir ce que de droit.'
  }
  showCert.value = true
}

const submitCertificat = async () => {
  try {
    const payload = {
      patient_id: props.patient.id,
      certificat_date: certForm.value.date,
      type: certForm.value.type,
      correspondant: certForm.value.correspondant,
      declaration: certForm.value.declaration,
      necessite: certForm.value.necessite,
      closing: certForm.value.closing
    }

    if (certForm.value.id) {
      await axios.put(`/certificats/${certForm.value.id}`, payload)
    } else {
      await axios.post('/certificats/', payload)
    }

    showCert.value = false
    refresh()
    toast.success('Certificat enregistré !')
  } catch (e) {
    console.error(e)
    toast.error("Erreur lors de l'enregistrement.")
  }
}

// --- ORDONNANCE ACTIONS ---
const openEditOrdonnance = (ordo: any) => {
  resetOrdoForm()
  ordoForm.value.id = ordo.id
  if (ordo.ordonnance_date) {
    ordoForm.value.date = ordo.ordonnance_date
    useOrdonnanceDate.value = true
  } else {
    ordoForm.value.date = today
    useOrdonnanceDate.value = false
  }

  const meds = []
  for (let i = 1; i <= 15; i++) {
    const m = ordo[`medoc${i}`]
    if (m) {
      meds.push({ medoc: m, poso: ordo[`poso${i}`] || '', qsp: ordo[`qsp${i}`] || '' })
    }
  }
  ordoForm.value.medications = meds.length > 0 ? meds : [{ medoc: '', poso: '', qsp: '' }]
  showOrdo.value = true
}

const submitOrdonnance = async () => {
  try {
    const selectedDate = useOrdonnanceDate.value ? ordoForm.value.date : null
    const payload: any = {
      patient_id: props.patient.id,
      ordonnance_date: selectedDate,
    }
    for(let i=1; i<=15; i++) {
      payload[`medoc${i}`] = null
      payload[`poso${i}`] = null
      payload[`qsp${i}`] = null
    }
    ordoForm.value.medications.forEach((item, index) => {
      if (index < 15 && item.medoc.trim()) {
        const i = index + 1
        payload[`medoc${i}`] = item.medoc
        payload[`poso${i}`] = item.poso
        payload[`qsp${i}`] = item.qsp
      }
    })

    if (ordoForm.value.id) {
      await axios.put(`/ordonnances/${ordoForm.value.id}`, payload)
    } else {
      await axios.post('/ordonnances/', payload)
    }
    showOrdo.value = false
    refresh()
    toast.success('Ordonnance enregistrée !')
  } catch (e) {
    console.error(e)
    toast.error("Erreur lors de l'enregistrement.")
  }
}

// --- ARRET ACTIONS ---
const openArretModal = (arret?: any) => {
  if (arret) {
    isEditingArret.value = true
    const start = new Date(arret.arret_date)
    const end = addDays(start, arret.duration - 1)
    arretForm.value = {
      id: arret.id,
      start_date: arret.arret_date,
      end_date: end.toISOString().split('T')[0],
      reason: arret.observation || '',
      type: arret.type || 'ARRET'
    }
  } else {
    isEditingArret.value = false
    arretForm.value = {
      id: null,
      start_date: today,
      end_date: today,
      reason: '',
      type: 'ARRET'
    }
  }
  showArret.value = true
}

const submitArret = async () => {
  try {
    const start = parseISO(arretForm.value.start_date)
    const end = parseISO(arretForm.value.end_date)
    const durationDays = differenceInDays(end, start) + 1

    if (durationDays <= 0) {
      toast.warn('La date de fin doit être postérieure à la date de début.')
      return
    }

    const payload = {
      arret_date: arretForm.value.start_date,
      duration: durationDays,
      observation: arretForm.value.reason,
      type: arretForm.value.type
    }

    if (isEditingArret.value && arretForm.value.id) {
      await axios.put(`/arrets/${arretForm.value.id}`, payload)
    } else {
      await axios.post('/arrets/', { ...payload, patient_id: props.patient.id })
    }
    showArret.value = false
    refresh()
    toast.success('Arrêt ajouté avec succès')
  } catch (e) {
    console.error(e)
    toast.error('Erreur lors de la sauvegarde de l\'arrêt')
  }
}

// --- STOMATO ACTIONS (UPDATED) ---

const openEditStomato = (stomato: any) => {
  resetStomatoForm()
  stomatoForm.value = {
    id: stomato.id,
    date: stomato.stomato_date,
    dentist: stomato.dentist || '',
    dentist_adress: stomato.dentist_adress || '',
    salutation: stomato.salutation || 'CONFRERE',
    diagnostic: stomato.diagnostic || '',
    atb_therapie: stomato.atb_therapie || '',
    infectious_risk: stomato.infectious_risk || 'FAIBLE',
    thrombotic_risk: stomato.thrombotic_risk || 'FAIBLE',
    syncopal_risk: stomato.syncopal_risk || 'FAIBLE',
    plavix: stomato.plavix || false,
    aspirine: stomato.aspirine || false,
    avk_interruption: stomato.avk_interruption || false,
    inr_cible: stomato.inr_cible || 2.5,
    lovenox: stomato.lovenox || 4000,
    atb: stomato.atb || false,
    doa: stomato.doa || false,
    doa_drug: stomato.doa_drug || ''
  }
  showStomato.value = true
}

const submitStomato = async () => {
  try {
    const payload = {
      patient_id: props.patient.id,
      stomato_date: stomatoForm.value.date,
      diagnostic: stomatoForm.value.diagnostic,
      dentist: stomatoForm.value.dentist,
      dentist_adress: stomatoForm.value.dentist_adress,
      salutation: stomatoForm.value.salutation,
      atb_therapie: stomatoForm.value.atb_therapie,

      infectious_risk: stomatoForm.value.infectious_risk,
      thrombotic_risk: stomatoForm.value.thrombotic_risk,
      syncopal_risk: stomatoForm.value.syncopal_risk,

      plavix: stomatoForm.value.plavix,
      aspirine: stomatoForm.value.aspirine,
      avk_interruption: stomatoForm.value.avk_interruption,
      inr_cible: stomatoForm.value.inr_cible,
      lovenox: stomatoForm.value.lovenox,
      atb: stomatoForm.value.atb,
      doa: stomatoForm.value.doa,
      doa_drug: stomatoForm.value.doa_drug
    }

    if (stomatoForm.value.id) {
      await axios.put(`/stomatos/${stomatoForm.value.id}`, payload)
    } else {
      await axios.post('/stomatos/', payload)
    }

    showStomato.value = false
    refresh()
    toast.success('Demande de stomato ajoutée avec succès')
  } catch (e) {
    console.error(e)
    toast.warn('Error saving Stomato record')
  }
}

const addMedicationLine = () => {
  if (ordoForm.value.medications.length < 15) ordoForm.value.medications.push({ medoc: '', poso: '', qsp: '' })
}
const removeMedicationLine = (index: number) => {
  if (ordoForm.value.medications.length > 1) ordoForm.value.medications.splice(index, 1)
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
          <Icon icon="mdi:chevron-down" class="w-6 h-6 text-gray-400" :class="{ '-rotate-90': !expandedSections.ordonnances }" />
          <h2 class="text-xl font-bold text-gray-800">Ordonnances</h2>
          <span class="text-sm bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{{ ordonnances.length }}</span>
        </div>
        <button @click.stop="showOrdo = true; resetOrdoForm()" class="btn-secondary text-sm py-1.5 px-3">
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
          <Icon icon="mdi:chevron-down" class="w-6 h-6 text-gray-400" :class="{ '-rotate-90': !expandedSections.certificats }" />
          <h2 class="text-xl font-bold text-gray-800">Certificats médicaux</h2>
          <span class="text-sm bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{{ certificats.length }}</span>
        </div>
        <button @click.stop="showCert = true; resetCertForm()" class="btn-secondary text-sm py-1.5 px-3">
          + Nouveau
        </button>
      </div>

      <div v-show="expandedSections.certificats" class="px-6 pb-6 pt-2 border-t border-gray-100 bg-gray-50/30">
        <div v-if="certificats.length" class="grid grid-cols-1 gap-4">
          <div v-for="c in certificats" :key="c.id" class="card hover:shadow-md transition bg-white">
            <div class="flex justify-between items-start">
              <div class="max-w-2xl">
                <div class="flex items-center gap-2 mb-2">
                  <span class="text-[10px] font-bold uppercase px-2 py-0.5 rounded border" :class="getCertificatColor(c.type)">
                    {{ getCertificatLabel(c.type) }}
                  </span>
                  <p class="text-xs text-gray-500 flex items-center gap-1">
                    <Icon icon="mdi:calendar" class="w-3 h-3" />
                    {{ formatDate(c.certificat_date) }}
                  </p>
                </div>
                <div class="text-sm text-gray-700">
                  <p v-if="c.type === 'APTE' || c.type === 'APTITUDE'" class="font-medium text-green-700">
                    <Icon icon="mdi:check-circle" class="inline w-4 h-4 mr-1"/>
                    Déclaré Apte.
                    <span v-if="c.correspondant" class="text-gray-500 font-normal text-xs block mt-1">Au: {{ c.correspondant }}</span>
                  </p>
                  <p v-else-if="c.type === 'SPORT'" class="font-medium text-green-700">
                    <Icon icon="mdi:run" class="inline w-4 h-4 mr-1"/>
                    Non contre-indication au sport.
                  </p>
                  <p v-else>
                    {{ c.declaration || 'Aucune déclaration.' }}
                  </p>
                </div>
                <p v-if="c.necessite" class="text-xs text-orange-600 font-medium mt-2 bg-orange-50 p-1.5 rounded inline-block">
                  Nécessite: {{ c.necessite }}
                </p>
              </div>
              <div class="flex gap-2">
                <button @click="openPdf(`certificats/api/patients/${props.patient.slug}/certificats/${c.id}`)" class="btn-icon text-blue-600 bg-blue-50 hover:bg-blue-100" title="PDF">
                  <Icon icon="mdi:file-pdf-box" class="w-5 h-5" />
                </button>
                <button @click="openEditCertificat(c)" class="btn-icon text-indigo-600 bg-indigo-50 hover:bg-indigo-100" title="Modifier">
                  <Icon icon="mdi:pencil" class="w-5 h-5" />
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
          <Icon icon="mdi:chevron-down" class="w-6 h-6 text-gray-400" :class="{ '-rotate-90': !expandedSections.arrets }" />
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
            <div class="absolute left-0 top-0 bottom-0 w-1.5"
              :class="a.type === 'PROLONGATION' ? 'bg-orange-500' : (a.type === 'REPRISE' ? 'bg-green-500' : 'bg-indigo-500')">
            </div>
            <div class="flex justify-between items-start pl-4 pr-2 py-2">
              <div>
                <div class="flex items-center gap-3 mb-1">
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide border"
                    :class="a.type === 'PROLONGATION' ? 'bg-orange-50 text-orange-700 border-orange-200' :
                            (a.type === 'REPRISE' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-indigo-50 text-indigo-700 border-indigo-200')">
                    {{ a.type }}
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
          <Icon icon="mdi:chevron-down" class="w-6 h-6 text-gray-400" :class="{ '-rotate-90': !expandedSections.stomatos }" />
          <h2 class="text-xl font-bold text-gray-800">Examens stomatologiques</h2>
          <span class="text-sm bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{{ stomatos.length }}</span>
        </div>
        <button @click.stop="showStomato = true; resetStomatoForm()" class="btn-secondary text-sm py-1.5 px-3">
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
                <p class="font-medium text-gray-900"><span class="text-gray-500 font-normal">Diagnostic:</span> {{ s.diagnostic }}</p>
                <div class="mt-2 flex flex-wrap gap-2 text-xs">
                  <span v-if="s.plavix" class="bg-pink-100 text-pink-700 px-2 py-0.5 rounded font-medium">Plavix</span>
                  <span v-if="s.aspirine" class="bg-blue-100 text-blue-700 px-2 py-0.5 rounded font-medium">Aspirine</span>
                  <span v-if="s.avk_interruption" class="bg-purple-100 text-purple-700 px-2 py-0.5 rounded font-medium">Arrêt AVK</span>
                  <span v-if="s.doa" class="bg-teal-100 text-teal-700 px-2 py-0.5 rounded font-medium">Sous AOD ({{ s.doa_drug }})</span>
                  <span v-if="s.atb" class="bg-green-100 text-green-700 px-2 py-0.5 rounded font-medium">ATB Prophy.</span>
                  <span class="bg-gray-100 text-gray-700 px-2 py-0.5 rounded border border-gray-200">Infectieux: {{ s.infectious_risk }}</span>
                </div>
              </div>
              <div class="flex gap-2">
                 <button @click="openPdf(`stomatos/api/patients/${props.patient.slug}/stomatos/${s.id}`)" class="btn-icon text-blue-600 bg-blue-50 hover:bg-blue-100" title="PDF">
                  <Icon icon="mdi:file-pdf-box" class="w-5 h-5" />
                </button>
                <button @click="openEditStomato(s)" class="btn-icon text-indigo-600 bg-indigo-50 hover:bg-indigo-100" title="Modifier">
                  <Icon icon="mdi:pencil" class="w-5 h-5" />
                </button>
                <button @click="deleteItem('stomatos', s.id)" class="btn-icon text-red-600 bg-red-50 hover:bg-red-100" title="Supprimer">
                  <Icon icon="mdi:trash-can" class="w-5 h-5" />
                </button>
              </div>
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
          <h3 class="text-lg font-bold mb-4">
            {{ certForm.id ? 'Modifier le certificat' : 'Nouveau certificat' }}
          </h3>
          <form @submit.prevent="submitCertificat">
            <div class="mb-4">
              <label class="label">Date</label>
              <input type="date" v-model="certForm.date" class="input" required />
            </div>
            <div class="mb-4">
              <label class="label">Type de Certificat</label>
              <select v-model="certForm.type" class="input">
                <option value="MEDICAL">Médical (Standard)</option>
                <option value="APTITUDE">Aptitude</option>
                <option value="APTE">Apte</option>
                <option value="SPORT">Sport</option>
                <option value="CHRONIQUE">Maladie Chronique</option>
                <option value="POSTE">Aménagement de Poste</option>
              </select>
            </div>
            <div class="mb-4" v-if="certForm.type === 'APTE' || certForm.type === 'APTITUDE'">
              <label class="label">Destinataire (Correspondant)</label>
              <input type="text" v-model="certForm.correspondant" class="input" placeholder="Ex: Médecin du travail..." />
            </div>
            <div class="mb-4">
              <label class="label">Constatations / Déclaration</label>
              <textarea v-model="certForm.declaration" placeholder="Ex: Je soussigné... certifie que..." class="input" rows="3"></textarea>
            </div>
            <div class="mb-4">
              <label class="label">Nécessité (Repos, soins...)</label>
              <textarea v-model="certForm.necessite" placeholder="Ex: un repos de 15 jours..." class="input" rows="2"></textarea>
            </div>
            <div class="mb-4">
              <label class="label">Formule de fin</label>
              <input type="text" v-model="certForm.closing" class="input" />
            </div>
            <div class="mt-5 flex justify-end gap-3">
              <button type="button" @click="showCert = false" class="btn-secondary">Annuler</button>
              <button type="submit" class="btn-primary">
                {{ certForm.id ? 'Mettre à jour' : 'Créer' }}
              </button>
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
             <div class="w-40">
                <select v-model="arretForm.type" class="input text-sm font-medium text-gray-700 border-gray-200">
                  <option value="ARRET">Arrêt Initial</option>
                  <option value="PROLONGATION">Prolongation</option>
                  <option value="REPRISE">Reprise</option>
                </select>
             </div>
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
        <div class="modal-card max-w-4xl max-h-[90vh] overflow-y-auto">
          <div class="flex justify-between items-center mb-6 pb-4 border-b">
            <h3 class="text-xl font-bold text-gray-800">
              {{ stomatoForm.id ? 'Modifier Soins Dentaires' : 'Nouvelle Demande de Soins' }}
            </h3>
            <button @click="showStomato = false"><Icon icon="mdi:close" class="w-6 h-6 text-gray-400 hover:text-gray-600"/></button>
          </div>

          <form @submit.prevent="submitStomato" class="space-y-6 px-1">

            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="label">Date</label>
                <input type="date" v-model="stomatoForm.date" class="input" required />
              </div>
              <div>
                <label class="label">Salutation</label>
                <select v-model="stomatoForm.salutation" class="input">
                  <option value="CONFRERE">Cher Confrère</option>
                  <option value="CONSOEUR">Chère Consœur</option>
                  <option value="AMI">Cher Ami</option>
                  <option value="MAITRE">Cher Maître</option>
                </select>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="label">Dentiste (Nom)</label>
                <input type="text" v-model="stomatoForm.dentist" class="input" placeholder="Dr X..." />
              </div>
              <div>
                <label class="label">Adresse Dentiste</label>
                <input type="text" v-model="stomatoForm.dentist_adress" class="input" placeholder="Cabinet..." />
              </div>
            </div>

            <div>
               <label class="label">Diagnostic Cardiovasculaire</label>
               <input type="text" v-model="stomatoForm.diagnostic" placeholder="Ex: HTA, Valvulopathie..." class="input" />
            </div>

            <div class="bg-gray-50 p-4 rounded-lg border border-gray-200">
               <h4 class="text-sm font-bold text-gray-700 uppercase mb-3 flex items-center gap-2">Evaluation des Risques</h4>
               <div class="grid grid-cols-3 gap-4 mb-4">
                  <div>
                    <label class="label text-xs">Infectieux</label>
                    <select v-model="stomatoForm.infectious_risk" class="input text-sm p-2">
                        <option value="FAIBLE">Faible</option>
                        <option value="MODERE">Modéré</option>
                        <option value="IMPORTANT">Important</option>
                    </select>
                  </div>
                  <div>
                    <label class="label text-xs">Thrombotique</label>
                    <select v-model="stomatoForm.thrombotic_risk" class="input text-sm p-2">
                        <option value="FAIBLE">Faible</option>
                        <option value="MODERE">Modéré</option>
                        <option value="IMPORTANT">Important</option>
                    </select>
                  </div>
                  <div>
                    <label class="label text-xs">Syncopal</label>
                    <select v-model="stomatoForm.syncopal_risk" class="input text-sm p-2">
                        <option value="FAIBLE">Faible</option>
                        <option value="MODERE">Modéré</option>
                        <option value="IMPORTANT">Important</option>
                    </select>
                  </div>
               </div>

               <div class="grid grid-cols-2 gap-4">
                  <div class="space-y-2">
                     <label class="flex items-center gap-2 cursor-pointer select-none">
                        <input type="checkbox" v-model="stomatoForm.plavix" class="rounded text-indigo-600" />
                        <span class="text-sm text-gray-700">Sous Plavix</span>
                     </label>
                     <label class="flex items-center gap-2 cursor-pointer select-none">
                        <input type="checkbox" v-model="stomatoForm.aspirine" class="rounded text-indigo-600" />
                        <span class="text-sm text-gray-700">Sous Aspirine</span>
                     </label>
                     <div class="flex items-center gap-2">
                        <label class="flex items-center gap-2 cursor-pointer select-none">
                            <input type="checkbox" v-model="stomatoForm.doa" class="rounded text-teal-600 focus:ring-teal-500" />
                            <span class="text-sm font-medium text-teal-700">Sous AOD</span>
                        </label>
                        <input
                            v-if="stomatoForm.doa"
                            type="text"
                            v-model="stomatoForm.doa_drug"
                            placeholder="Nom (ex: Xarelto)"
                            class="input py-1 px-2 text-sm max-w-[150px]"
                        />
                     </div>
                  </div>
                  <div class="space-y-2">
                     <label class="flex items-center gap-2 cursor-pointer select-none">
                        <input type="checkbox" v-model="stomatoForm.avk_interruption" class="rounded text-red-600" />
                        <span class="text-sm font-medium text-red-700">Arrêt AVK Nécessaire</span>
                     </label>
                     <label class="flex items-center gap-2 cursor-pointer select-none">
                        <input type="checkbox" v-model="stomatoForm.atb" class="rounded text-green-600" />
                        <span class="text-sm font-medium text-green-700">Antibioprophylaxie Requise</span>
                     </label>
                  </div>
               </div>
            </div>

            <div class="grid grid-cols-2 gap-4">
              <div v-if="stomatoForm.avk_interruption || stomatoForm.thrombotic_risk !== 'FAIBLE'">
                <label class="label">Relais Lovenox (UI)</label>
                <input type="number" v-model.number="stomatoForm.lovenox" class="input" step="2000" />
                <label class="label mt-2">INR Cible</label>
                <input type="number" v-model.number="stomatoForm.inr_cible" class="input" step="0.5" />
              </div>
              <div class="col-span-2">
                 <label class="label">Protocole Antibiotique</label>
                 <textarea v-model="stomatoForm.atb_therapie" placeholder="Ex: Amoxicilline 2g 1h avant..." class="input" rows="2"></textarea>
              </div>
            </div>

            <div class="mt-6 flex justify-end gap-3 pt-4 border-t">
              <button type="button" @click="showStomato = false" class="btn-secondary">Annuler</button>
              <button type="submit" class="btn-primary">
                {{ stomatoForm.id ? 'Mettre à jour' : 'Créer' }}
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
.input { @apply w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500; }
.btn-primary { @apply bg-indigo-600 text-white px-5 py-2.5 rounded-lg font-medium hover:bg-indigo-700 transition; }
.btn-secondary { @apply bg-gray-200 text-gray-800 px-5 py-2.5 rounded-lg font-medium hover:bg-gray-300 transition; }
.btn-icon { @apply p-2 rounded-lg transition-colors duration-200; }
.modal-overlay { @apply fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm p-4; }
.modal-card { @apply bg-white rounded-2xl p-8 w-full max-w-lg shadow-2xl; }
.card { @apply bg-white rounded-xl shadow-sm p-4 border border-gray-100; }
</style>

<!-- <script setup lang="ts"> -->
<!-- import { ref, computed } from 'vue' -->
<!-- import axios from 'axios' -->
<!-- import { format, differenceInDays, parseISO, addDays } from 'date-fns' -->
<!-- import type { Patient } from '../types/patient' -->
<!-- import { toast } from 'vue3-toastify'; -->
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

<!-- const expandedSections = ref({ -->
  <!-- ordonnances: true, -->
  <!-- certificats: false, -->
  <!-- arrets: false, -->
  <!-- stomatos: true // Open by default for visibility -->
<!-- }) -->

<!-- const toggleSection = (section: keyof typeof expandedSections.value) => { -->
  <!-- expandedSections.value[section] = !expandedSections.value[section] -->
<!-- } -->

<!-- // Modals -->
<!-- const showOrdo = ref(false) -->
<!-- const showCert = ref(false) -->
<!-- const showArret = ref(false) -->
<!-- const showStomato = ref(false) -->
<!-- const isEditingArret = ref(false) -->

<!-- const today = new Date().toISOString().split('T')[0] -->

<!-- // --- FORMS --- -->

<!-- // Ordonnance -->
<!-- const useOrdonnanceDate = ref(true) -->
<!-- const ordoForm = ref({ -->
  <!-- id: null as number | null, -->
  <!-- date: today, -->
  <!-- medications: [{ medoc: '', poso: '', qsp: '' }] -->
<!-- }) -->

<!-- // Certificat -->
<!-- const certForm = ref({ -->
  <!-- id: null as number | null, -->
  <!-- date: today, -->
  <!-- type: 'MEDICAL', -->
  <!-- correspondant: '', -->
  <!-- declaration: '', -->
  <!-- necessite: '', -->
  <!-- closing: 'Certificat remis en main propre pour servir et valoir ce que de droit.' -->
<!-- }) -->

<!-- // Arret -->
<!-- const arretForm = ref({ -->
  <!-- id: null as number | null, -->
  <!-- start_date: today, -->
  <!-- end_date: today, -->
  <!-- reason: '', -->
  <!-- type: 'ARRET' -->
<!-- }) -->

<!-- // Stomato (UPDATED) -->
<!-- const stomatoForm = ref({ -->
  <!-- id: null as number | null, -->
  <!-- date: today, -->
  <!-- dentist: '', -->
  <!-- dentist_adress: '', -->
  <!-- salutation: 'CONFRERE', -->
  <!-- diagnostic: '', -->
  <!-- atb_therapie: 'Amoxicilline 2g 1h avant le geste', -->
  <!-- infectious_risk: 'FAIBLE', -->
  <!-- thrombotic_risk: 'FAIBLE', -->
  <!-- syncopal_risk: 'FAIBLE', -->
  <!-- plavix: false, -->
  <!-- aspirine: false, -->
  <!-- avk_interruption: false, -->
  <!-- inr_cible: 2.5, -->
  <!-- lovenox: 4000, -->
  <!-- atb: false -->
<!-- }) -->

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

<!-- const getApiUrl = (path: string) => { -->
  <!-- const baseURL = axios.defaults.baseURL || '' -->
  <!-- return `${baseURL.replace(/\/$/, '')}/${path.replace(/^\//, '')}` -->
<!-- } -->

<!-- const openPdf = (path: string) => { -->
  <!-- if (typeof window !== 'undefined') { -->
    <!-- window.open(getApiUrl(path), '_blank') -->
  <!-- } -->
<!-- } -->

<!-- const deleteItem = async (endpoint: string, id: number) => { -->
  <!-- if (!confirm('Supprimer cet élément ?')) return -->
  <!-- try { -->
    <!-- await axios.delete(`/${endpoint}/${id}`) -->
    <!-- refresh() -->
    <!-- toast.success('Élément supprimé.') -->
  <!-- } catch (e) { -->
    <!-- console.error(e) -->
    <!-- toast.error('Erreur lors de la suppression.') -->
  <!-- } -->
<!-- } -->



<!-- // --- UI Helpers --- -->
<!-- const getCertificatLabel = (type: string) => { -->
  <!-- switch (type) { -->
    <!-- case 'SPORT': return 'Sport' -->
    <!-- case 'APTITUDE': -->
    <!-- case 'APTE': return 'Aptitude' -->
    <!-- case 'CHRONIQUE': return 'Maladie Chronique' -->
    <!-- case 'POSTE': return 'Aménagement Poste' -->
    <!-- default: return 'Médical' -->
  <!-- } -->
<!-- } -->

<!-- const getCertificatColor = (type: string) => { -->
  <!-- switch (type) { -->
    <!-- case 'SPORT': return 'bg-green-100 text-green-700 border-green-200' -->
    <!-- case 'APTE': -->
    <!-- case 'APTITUDE': return 'bg-blue-100 text-blue-700 border-blue-200' -->
    <!-- case 'CHRONIQUE': return 'bg-purple-100 text-purple-700 border-purple-200' -->
    <!-- case 'POSTE': return 'bg-orange-100 text-orange-700 border-orange-200' -->
    <!-- default: return 'bg-gray-100 text-gray-700 border-gray-200' -->
  <!-- } -->
<!-- } -->

<!-- // --- RESET FUNCTIONS --- -->
<!-- const resetOrdoForm = () => { -->
  <!-- useOrdonnanceDate.value = true -->
  <!-- ordoForm.value = { id: null, date: today, medications: [{ medoc: '', poso: '', qsp: '' }] } -->
<!-- } -->

<!-- const resetCertForm = () => { -->
  <!-- certForm.value = { -->
    <!-- id: null, -->
    <!-- date: today, -->
    <!-- type: 'MEDICAL', -->
    <!-- correspondant: '', -->
    <!-- declaration: '', -->
    <!-- necessite: '', -->
    <!-- closing: 'Certificat remis en main propre pour servir et valoir ce que de droit.' -->
  <!-- } -->
<!-- } -->

<!-- const resetStomatoForm = () => { -->
  <!-- stomatoForm.value = { -->
    <!-- id: null, -->
    <!-- date: today, -->
    <!-- dentist: '', -->
    <!-- dentist_adress: '', -->
    <!-- salutation: 'CONFRERE', -->
    <!-- diagnostic: '', -->
    <!-- atb_therapie: 'Amoxicilline 2g 1h avant le geste', -->
    <!-- infectious_risk: 'FAIBLE', -->
    <!-- thrombotic_risk: 'FAIBLE', -->
    <!-- syncopal_risk: 'FAIBLE', -->
    <!-- plavix: false, -->
    <!-- aspirine: false, -->
    <!-- avk_interruption: false, -->
    <!-- inr_cible: 2.5, -->
    <!-- lovenox: 4000, -->
    <!-- atb: false -->
  <!-- } -->
<!-- } -->

<!-- // --- CERTIFICAT ACTIONS --- -->

<!-- const openEditCertificat = (cert: any) => { -->
  <!-- resetCertForm() -->
  <!-- certForm.value = { -->
    <!-- id: cert.id, -->
    <!-- date: cert.certificat_date || today, -->
    <!-- type: cert.type || 'MEDICAL', -->
    <!-- correspondant: cert.correspondant || '', -->
    <!-- declaration: cert.declaration || '', -->
    <!-- necessite: cert.necessite || '', -->
    <!-- closing: cert.closing || 'Certificat remis en main propre pour servir et valoir ce que de droit.' -->
  <!-- } -->
  <!-- showCert.value = true -->
<!-- } -->

<!-- const submitCertificat = async () => { -->
  <!-- try { -->
    <!-- const payload = { -->
      <!-- patient_id: props.patient.id, -->
      <!-- certificat_date: certForm.value.date, -->
      <!-- type: certForm.value.type, -->
      <!-- correspondant: certForm.value.correspondant, -->
      <!-- declaration: certForm.value.declaration, -->
      <!-- necessite: certForm.value.necessite, -->
      <!-- closing: certForm.value.closing -->
    <!-- } -->

    <!-- if (certForm.value.id) { -->
      <!-- await axios.put(`/certificats/${certForm.value.id}`, payload) -->
    <!-- } else { -->
      <!-- await axios.post('/certificats/', payload) -->
    <!-- } -->

    <!-- showCert.value = false -->
    <!-- refresh() -->
    <!-- toast.success('Certificat enregistré !') -->
  <!-- } catch (e) { -->
    <!-- console.error(e) -->
    <!-- toast.error("Erreur lors de l'enregistrement.") -->
  <!-- } -->

<!-- } -->

<!-- // --- ORDONNANCE ACTIONS --- -->
<!-- const openEditOrdonnance = (ordo: any) => { -->
  <!-- resetOrdoForm() -->
  <!-- ordoForm.value.id = ordo.id -->
  <!-- if (ordo.ordonnance_date) { -->
    <!-- ordoForm.value.date = ordo.ordonnance_date -->
    <!-- useOrdonnanceDate.value = true -->
  <!-- } else { -->
    <!-- ordoForm.value.date = today -->
    <!-- useOrdonnanceDate.value = false -->
  <!-- } -->

  <!-- const meds = [] -->
  <!-- for (let i = 1; i <= 15; i++) { -->
    <!-- const m = ordo[`medoc${i}`] -->
    <!-- if (m) { -->
      <!-- meds.push({ medoc: m, poso: ordo[`poso${i}`] || '', qsp: ordo[`qsp${i}`] || '' }) -->
    <!-- } -->
  <!-- } -->
  <!-- ordoForm.value.medications = meds.length > 0 ? meds : [{ medoc: '', poso: '', qsp: '' }] -->
  <!-- showOrdo.value = true -->
<!-- } -->

<!-- const submitOrdonnance = async () => { -->
  <!-- try { -->
    <!-- const selectedDate = useOrdonnanceDate.value ? ordoForm.value.date : null -->
    <!-- const payload: any = { -->
      <!-- patient_id: props.patient.id, -->
      <!-- ordonnance_date: selectedDate, -->
    <!-- } -->
    <!-- for(let i=1; i<=15; i++) { -->
      <!-- payload[`medoc${i}`] = null -->
      <!-- payload[`poso${i}`] = null -->
      <!-- payload[`qsp${i}`] = null -->
    <!-- } -->
    <!-- ordoForm.value.medications.forEach((item, index) => { -->
      <!-- if (index < 15 && item.medoc.trim()) { -->
        <!-- const i = index + 1 -->
        <!-- payload[`medoc${i}`] = item.medoc -->
        <!-- payload[`poso${i}`] = item.poso -->
        <!-- payload[`qsp${i}`] = item.qsp -->
      <!-- } -->
    <!-- }) -->

    <!-- if (ordoForm.value.id) { -->
      <!-- await axios.put(`/ordonnances/${ordoForm.value.id}`, payload) -->
    <!-- } else { -->
      <!-- await axios.post('/ordonnances/', payload) -->
    <!-- } -->
    <!-- showOrdo.value = false -->
    <!-- refresh() -->
    <!-- toast.success('Ordonnance enregistrée !') -->
  <!-- } catch (e) { -->
    <!-- console.error(e) -->
    <!-- toast.error("Erreur lors de l'enregistrement.") -->
  <!-- } -->



<!-- } -->

<!-- // --- ARRET ACTIONS --- -->
<!-- const openArretModal = (arret?: any) => { -->
  <!-- if (arret) { -->
    <!-- isEditingArret.value = true -->
    <!-- const start = new Date(arret.arret_date) -->
    <!-- const end = addDays(start, arret.duration - 1) -->
    <!-- arretForm.value = { -->
      <!-- id: arret.id, -->
      <!-- start_date: arret.arret_date, -->
      <!-- end_date: end.toISOString().split('T')[0], -->
      <!-- reason: arret.observation || '', -->
      <!-- type: arret.type || 'ARRET' -->
    <!-- } -->
  <!-- } else { -->
    <!-- isEditingArret.value = false -->
    <!-- arretForm.value = { -->
      <!-- id: null, -->
      <!-- start_date: today, -->
      <!-- end_date: today, -->
      <!-- reason: '', -->
      <!-- type: 'ARRET' -->
    <!-- } -->
  <!-- } -->
  <!-- showArret.value = true -->
<!-- } -->

<!-- const submitArret = async () => { -->
  <!-- try { -->
    <!-- const start = parseISO(arretForm.value.start_date) -->
    <!-- const end = parseISO(arretForm.value.end_date) -->
    <!-- const durationDays = differenceInDays(end, start) + 1 -->

    <!-- if (durationDays <= 0) { -->
      <!-- toast.warn('La date de fin doit être postérieure à la date de début.') -->
      <!-- return -->
    <!-- } -->

    <!-- const payload = { -->
      <!-- arret_date: arretForm.value.start_date, -->
      <!-- duration: durationDays, -->
      <!-- observation: arretForm.value.reason, -->
      <!-- type: arretForm.value.type -->
    <!-- } -->

    <!-- if (isEditingArret.value && arretForm.value.id) { -->
      <!-- await axios.put(`/arrets/${arretForm.value.id}`, payload) -->
    <!-- } else { -->
      <!-- await axios.post('/arrets/', { ...payload, patient_id: props.patient.id }) -->
    <!-- } -->
    <!-- showArret.value = false -->
    <!-- refresh() -->
    <!-- toast.success('Arrêt ajouté avec succès') -->
  <!-- } catch (e) { -->
    <!-- console.error(e) -->
    <!-- toast.error('Erreur lors de la sauvegarde de l\'arrêt') -->
  <!-- } -->
<!-- } -->

<!-- // --- STOMATO ACTIONS (UPDATED) --- -->

<!-- const openEditStomato = (stomato: any) => { -->
  <!-- resetStomatoForm() -->
  <!-- stomatoForm.value = { -->
    <!-- id: stomato.id, -->
    <!-- date: stomato.stomato_date, -->
    <!-- dentist: stomato.dentist || '', -->
    <!-- dentist_adress: stomato.dentist_adress || '', -->
    <!-- salutation: stomato.salutation || 'CONFRERE', -->
    <!-- diagnostic: stomato.diagnostic || '', -->
    <!-- atb_therapie: stomato.atb_therapie || '', -->
    <!-- infectious_risk: stomato.infectious_risk || 'FAIBLE', -->
    <!-- thrombotic_risk: stomato.thrombotic_risk || 'FAIBLE', -->
    <!-- syncopal_risk: stomato.syncopal_risk || 'FAIBLE', -->
    <!-- plavix: stomato.plavix || false, -->
    <!-- aspirine: stomato.aspirine || false, -->
    <!-- avk_interruption: stomato.avk_interruption || false, -->
    <!-- inr_cible: stomato.inr_cible || 2.5, -->
    <!-- lovenox: stomato.lovenox || 4000, -->
    <!-- atb: stomato.atb || false -->
  <!-- } -->
  <!-- showStomato.value = true -->
<!-- } -->

<!-- const submitStomato = async () => { -->
  <!-- try { -->
    <!-- const payload = { -->
      <!-- patient_id: props.patient.id, -->
      <!-- stomato_date: stomatoForm.value.date, -->
      <!-- diagnostic: stomatoForm.value.diagnostic, -->
      <!-- dentist: stomatoForm.value.dentist, -->
      <!-- dentist_adress: stomatoForm.value.dentist_adress, -->
      <!-- salutation: stomatoForm.value.salutation, -->
      <!-- atb_therapie: stomatoForm.value.atb_therapie, -->

      <!-- infectious_risk: stomatoForm.value.infectious_risk, -->
      <!-- thrombotic_risk: stomatoForm.value.thrombotic_risk, -->
      <!-- syncopal_risk: stomatoForm.value.syncopal_risk, -->

      <!-- plavix: stomatoForm.value.plavix, -->
      <!-- aspirine: stomatoForm.value.aspirine, -->
      <!-- avk_interruption: stomatoForm.value.avk_interruption, -->
      <!-- inr_cible: stomatoForm.value.inr_cible, -->
      <!-- lovenox: stomatoForm.value.lovenox, -->
      <!-- atb: stomatoForm.value.atb -->
    <!-- } -->

    <!-- if (stomatoForm.value.id) { -->
      <!-- await axios.put(`/stomatos/${stomatoForm.value.id}`, payload) -->
    <!-- } else { -->
      <!-- await axios.post('/stomatos/', payload) -->
    <!-- } -->

    <!-- showStomato.value = false -->
    <!-- refresh() -->
    <!-- toast.success('Demande de stomato  ajoutéé avec succès') -->
  <!-- } catch (e) { -->
    <!-- console.error(e) -->
    <!-- toast.warn('Error saving Stomato record') -->
  <!-- } -->
<!-- } -->

<!-- const addMedicationLine = () => { -->
  <!-- if (ordoForm.value.medications.length < 15) ordoForm.value.medications.push({ medoc: '', poso: '', qsp: '' }) -->
<!-- } -->
<!-- const removeMedicationLine = (index: number) => { -->
  <!-- if (ordoForm.value.medications.length > 1) ordoForm.value.medications.splice(index, 1) -->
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
          <!-- <Icon icon="mdi:chevron-down" class="w-6 h-6 text-gray-400" :class="{ '-rotate-90': !expandedSections.ordonnances }" /> -->
          <!-- <h2 class="text-xl font-bold text-gray-800">Ordonnances</h2> -->
          <!-- <span class="text-sm bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{{ ordonnances.length }}</span> -->
        <!-- </div> -->
        <!-- <button @click.stop="showOrdo = true; resetOrdoForm()" class="btn-secondary text-sm py-1.5 px-3"> -->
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
                <!-- <button @click="openEditOrdonnance(o)" class="btn-icon text-indigo-600 bg-indigo-50 hover:bg-indigo-100" title="Modifier"> -->
                  <!-- <Icon icon="mdi:pencil" class="w-5 h-5" /> -->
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
          <!-- <Icon icon="mdi:chevron-down" class="w-6 h-6 text-gray-400" :class="{ '-rotate-90': !expandedSections.certificats }" /> -->
          <!-- <h2 class="text-xl font-bold text-gray-800">Certificats médicaux</h2> -->
          <!-- <span class="text-sm bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{{ certificats.length }}</span> -->
        <!-- </div> -->
        <!-- <button @click.stop="showCert = true; resetCertForm()" class="btn-secondary text-sm py-1.5 px-3"> -->
          <!-- + Nouveau -->
        <!-- </button> -->
      <!-- </div> -->

      <!-- <div v-show="expandedSections.certificats" class="px-6 pb-6 pt-2 border-t border-gray-100 bg-gray-50/30"> -->
        <!-- <div v-if="certificats.length" class="grid grid-cols-1 gap-4"> -->
          <!-- <div v-for="c in certificats" :key="c.id" class="card hover:shadow-md transition bg-white"> -->
            <!-- <div class="flex justify-between items-start"> -->
              <!-- <div class="max-w-2xl"> -->
                <!-- <div class="flex items-center gap-2 mb-2"> -->
                  <!-- <span class="text-[10px] font-bold uppercase px-2 py-0.5 rounded border" :class="getCertificatColor(c.type)"> -->
                    <!-- {{ getCertificatLabel(c.type) }} -->
                  <!-- </span> -->
                  <!-- <p class="text-xs text-gray-500 flex items-center gap-1"> -->
                    <!-- <Icon icon="mdi:calendar" class="w-3 h-3" /> -->
                    <!-- {{ formatDate(c.certificat_date) }} -->
                  <!-- </p> -->
                <!-- </div> -->
                <!-- <div class="text-sm text-gray-700"> -->
                  <!-- <p v-if="c.type === 'APTE' || c.type === 'APTITUDE'" class="font-medium text-green-700"> -->
                    <!-- <Icon icon="mdi:check-circle" class="inline w-4 h-4 mr-1"/> -->
                    <!-- Déclaré Apte. -->
                    <!-- <span v-if="c.correspondant" class="text-gray-500 font-normal text-xs block mt-1">Au: {{ c.correspondant }}</span> -->
                  <!-- </p> -->
                  <!-- <p v-else-if="c.type === 'SPORT'" class="font-medium text-green-700"> -->
                    <!-- <Icon icon="mdi:run" class="inline w-4 h-4 mr-1"/> -->
                    <!-- Non contre-indication au sport. -->
                  <!-- </p> -->
                  <!-- <p v-else> -->
                    <!-- {{ c.declaration || 'Aucune déclaration.' }} -->
                  <!-- </p> -->
                <!-- </div> -->
                <!-- <p v-if="c.necessite" class="text-xs text-orange-600 font-medium mt-2 bg-orange-50 p-1.5 rounded inline-block"> -->
                  <!-- Nécessite: {{ c.necessite }} -->
                <!-- </p> -->
              <!-- </div> -->
              <!-- <div class="flex gap-2"> -->
                <!-- <button @click="openPdf(`certificats/api/patients/${props.patient.slug}/certificats/${c.id}`)" class="btn-icon text-blue-600 bg-blue-50 hover:bg-blue-100" title="PDF"> -->
                  <!-- <Icon icon="mdi:file-pdf-box" class="w-5 h-5" /> -->
                <!-- </button> -->
                <!-- <button @click="openEditCertificat(c)" class="btn-icon text-indigo-600 bg-indigo-50 hover:bg-indigo-100" title="Modifier"> -->
                  <!-- <Icon icon="mdi:pencil" class="w-5 h-5" /> -->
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
          <!-- <Icon icon="mdi:chevron-down" class="w-6 h-6 text-gray-400" :class="{ '-rotate-90': !expandedSections.arrets }" /> -->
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
            <!-- <div class="absolute left-0 top-0 bottom-0 w-1.5" -->
              <!-- :class="a.type === 'PROLONGATION' ? 'bg-orange-500' : (a.type === 'REPRISE' ? 'bg-green-500' : 'bg-indigo-500')"> -->
            <!-- </div> -->
            <!-- <div class="flex justify-between items-start pl-4 pr-2 py-2"> -->
              <!-- <div> -->
                <!-- <div class="flex items-center gap-3 mb-1"> -->
                  <!-- <span class="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide border" -->
                    <!-- :class="a.type === 'PROLONGATION' ? 'bg-orange-50 text-orange-700 border-orange-200' : -->
                            <!-- (a.type === 'REPRISE' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-indigo-50 text-indigo-700 border-indigo-200')"> -->
                    <!-- {{ a.type }} -->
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
          <!-- <Icon icon="mdi:chevron-down" class="w-6 h-6 text-gray-400" :class="{ '-rotate-90': !expandedSections.stomatos }" /> -->
          <!-- <h2 class="text-xl font-bold text-gray-800">Examens stomatologiques</h2> -->
          <!-- <span class="text-sm bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{{ stomatos.length }}</span> -->
        <!-- </div> -->
        <!-- <button @click.stop="showStomato = true; resetStomatoForm()" class="btn-secondary text-sm py-1.5 px-3"> -->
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
                <!-- <p class="font-medium text-gray-900"><span class="text-gray-500 font-normal">Diagnostic:</span> {{ s.diagnostic }}</p> -->
                <!-- <div class="mt-2 flex flex-wrap gap-2 text-xs"> -->
                  <!-- <span v-if="s.plavix" class="bg-pink-100 text-pink-700 px-2 py-0.5 rounded font-medium">Plavix</span> -->
                  <!-- <span v-if="s.aspirine" class="bg-blue-100 text-blue-700 px-2 py-0.5 rounded font-medium">Aspirine</span> -->
                  <!-- <span v-if="s.avk_interruption" class="bg-purple-100 text-purple-700 px-2 py-0.5 rounded font-medium">Arrêt AVK</span> -->
                  <!-- <span v-if="s.atb" class="bg-green-100 text-green-700 px-2 py-0.5 rounded font-medium">ATB Prophy.</span> -->
                  <!-- <span class="bg-gray-100 text-gray-700 px-2 py-0.5 rounded border border-gray-200">Infectieux: {{ s.infectious_risk }}</span> -->
                <!-- </div> -->
              <!-- </div> -->
              <!-- <div class="flex gap-2"> -->
                 <!-- <button @click="openPdf(`stomatos/api/patients/${props.patient.slug}/stomatos/${s.id}`)" class="btn-icon text-blue-600 bg-blue-50 hover:bg-blue-100" title="PDF"> -->
                  <!-- <Icon icon="mdi:file-pdf-box" class="w-5 h-5" /> -->
                <!-- </button> -->
                <!-- <button @click="openEditStomato(s)" class="btn-icon text-indigo-600 bg-indigo-50 hover:bg-indigo-100" title="Modifier"> -->
                  <!-- <Icon icon="mdi:pencil" class="w-5 h-5" /> -->
                <!-- </button> -->
                <!-- <button @click="deleteItem('stomatos', s.id)" class="btn-icon text-red-600 bg-red-50 hover:bg-red-100" title="Supprimer"> -->
                  <!-- <Icon icon="mdi:trash-can" class="w-5 h-5" /> -->
                <!-- </button> -->
              <!-- </div> -->
            <!-- </div> -->
          <!-- </div> -->
        <!-- </div> -->
        <!-- <p v-else class="text-gray-500 italic py-4 text-center">Aucun examen stomatologique.</p> -->
      <!-- </div> -->
    <!-- </section> -->

    <!-- <teleport to="body"> -->

      <!-- <div v-if="showOrdo" class="modal-overlay" @click.self="showOrdo = false"> -->
        <!-- <div class="modal-card max-w-4xl"> -->
           <!-- <h3 class="text-lg font-bold mb-4"> -->
             <!-- {{ ordoForm.id ? 'Modifier l\'ordonnance' : 'Nouvelle ordonnance' }} -->
           <!-- </h3> -->
          <!-- <form @submit.prevent="submitOrdonnance"> -->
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
            <!-- <div class="mt-6 flex justify-end gap-3"><button type="button" @click="showOrdo = false" class="btn-secondary">Annuler</button><button type="submit" class="btn-primary"> -->
              <!-- {{ ordoForm.id ? 'Mettre à jour' : 'Créer' }} -->
            <!-- </button></div> -->
          <!-- </form> -->
        <!-- </div> -->
      <!-- </div> -->

      <!-- <div v-if="showCert" class="modal-overlay" @click.self="showCert = false"> -->
        <!-- <div class="modal-card"> -->
          <!-- <h3 class="text-lg font-bold mb-4"> -->
            <!-- {{ certForm.id ? 'Modifier le certificat' : 'Nouveau certificat' }} -->
          <!-- </h3> -->
          <!-- <form @submit.prevent="submitCertificat"> -->

            <!-- <div class="mb-4"> -->
              <!-- <label class="label">Date</label> -->
              <!-- <input type="date" v-model="certForm.date" class="input" required /> -->
            <!-- </div> -->
            <!-- <div class="mb-4"> -->
              <!-- <label class="label">Type de Certificat</label> -->
              <!-- <select v-model="certForm.type" class="input"> -->
                <!-- <option value="MEDICAL">Médical (Standard)</option> -->
                <!-- <option value="APTITUDE">Aptitude</option> -->
                <!-- <option value="APTE">Apte</option> -->
                <!-- <option value="SPORT">Sport</option> -->
                <!-- <option value="CHRONIQUE">Maladie Chronique</option> -->
                <!-- <option value="POSTE">Aménagement de Poste</option> -->
              <!-- </select> -->
            <!-- </div> -->
            <!-- <div class="mb-4" v-if="certForm.type === 'APTE' || certForm.type === 'APTITUDE'"> -->
              <!-- <label class="label">Destinataire (Correspondant)</label> -->
              <!-- <input type="text" v-model="certForm.correspondant" class="input" placeholder="Ex: Médecin du travail..." /> -->
            <!-- </div> -->
            <!-- <div class="mb-4"> -->
              <!-- <label class="label">Constatations / Déclaration</label> -->
              <!-- <textarea v-model="certForm.declaration" placeholder="Ex: Je soussigné... certifie que..." class="input" rows="3"></textarea> -->
            <!-- </div> -->
            <!-- <div class="mb-4"> -->
              <!-- <label class="label">Nécessité (Repos, soins...)</label> -->
              <!-- <textarea v-model="certForm.necessite" placeholder="Ex: un repos de 15 jours..." class="input" rows="2"></textarea> -->
            <!-- </div> -->
            <!-- <div class="mb-4"> -->
              <!-- <label class="label">Formule de fin</label> -->
              <!-- <input type="text" v-model="certForm.closing" class="input" /> -->
            <!-- </div> -->
            <!-- <div class="mt-5 flex justify-end gap-3"> -->
              <!-- <button type="button" @click="showCert = false" class="btn-secondary">Annuler</button> -->
              <!-- <button type="submit" class="btn-primary"> -->
                <!-- {{ certForm.id ? 'Mettre à jour' : 'Créer' }} -->
              <!-- </button> -->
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
             <!-- <div class="w-40"> -->
                <!-- <select v-model="arretForm.type" class="input text-sm font-medium text-gray-700 border-gray-200"> -->
                  <!-- <option value="ARRET">Arrêt Initial</option> -->
                  <!-- <option value="PROLONGATION">Prolongation</option> -->
                  <!-- <option value="REPRISE">Reprise</option> -->
                <!-- </select> -->
             <!-- </div> -->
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
        <!-- <div class="modal-card max-w-4xl max-h-[90vh] overflow-y-auto"> -->
          <!-- <div class="flex justify-between items-center mb-6 pb-4 border-b"> -->
            <!-- <h3 class="text-xl font-bold text-gray-800"> -->
              <!-- {{ stomatoForm.id ? 'Modifier Soins Dentaires' : 'Nouvelle Demande de Soins' }} -->
            <!-- </h3> -->
            <!-- <button @click="showStomato = false"><Icon icon="mdi:close" class="w-6 h-6 text-gray-400 hover:text-gray-600"/></button> -->
          <!-- </div> -->

          <!-- <form @submit.prevent="submitStomato" class="space-y-6 px-1"> -->

            <!-- <div class="grid grid-cols-2 gap-4"> -->
              <!-- <div> -->
                <!-- <label class="label">Date</label> -->
                <!-- <input type="date" v-model="stomatoForm.date" class="input" required /> -->
              <!-- </div> -->
              <!-- <div> -->
                <!-- <label class="label">Salutation</label> -->
                <!-- <select v-model="stomatoForm.salutation" class="input"> -->
                  <!-- <option value="CONFRERE">Cher Confrère</option> -->
                  <!-- <option value="CONSOEUR">Chère Consœur</option> -->
                  <!-- <option value="AMI">Cher Ami</option> -->
                  <!-- <option value="MAITRE">Cher Maître</option> -->
                <!-- </select> -->
              <!-- </div> -->
            <!-- </div> -->

            <!-- <div class="grid grid-cols-2 gap-4"> -->
              <!-- <div> -->
                <!-- <label class="label">Dentiste (Nom)</label> -->
                <!-- <input type="text" v-model="stomatoForm.dentist" class="input" placeholder="Dr X..." /> -->
              <!-- </div> -->
              <!-- <div> -->
                <!-- <label class="label">Adresse Dentiste</label> -->
                <!-- <input type="text" v-model="stomatoForm.dentist_adress" class="input" placeholder="Cabinet..." /> -->
              <!-- </div> -->
            <!-- </div> -->

            <!-- <div> -->
               <!-- <label class="label">Diagnostic Cardiovasculaire</label> -->
               <!-- <input type="text" v-model="stomatoForm.diagnostic" placeholder="Ex: HTA, Valvulopathie..." class="input" /> -->
            <!-- </div> -->

            <!-- <div class="bg-gray-50 p-4 rounded-lg border border-gray-200"> -->
               <!-- <h4 class="text-sm font-bold text-gray-700 uppercase mb-3 flex items-center gap-2">Evaluation des Risques</h4> -->
               <!-- <div class="grid grid-cols-3 gap-4 mb-4"> -->
                  <!-- <div> -->
                    <!-- <label class="label text-xs">Infectieux</label> -->
                    <!-- <select v-model="stomatoForm.infectious_risk" class="input text-sm p-2"> -->
                        <!-- <option value="FAIBLE">Faible</option> -->
                        <!-- <option value="MODERE">Modéré</option> -->
                        <!-- <option value="IMPORTANT">Important</option> -->
                    <!-- </select> -->
                  <!-- </div> -->
                  <!-- <div> -->
                    <!-- <label class="label text-xs">Thrombotique</label> -->
                    <!-- <select v-model="stomatoForm.thrombotic_risk" class="input text-sm p-2"> -->
                        <!-- <option value="FAIBLE">Faible</option> -->
                        <!-- <option value="MODERE">Modéré</option> -->
                        <!-- <option value="IMPORTANT">Important</option> -->
                    <!-- </select> -->
                  <!-- </div> -->
                  <!-- <div> -->
                    <!-- <label class="label text-xs">Syncopal</label> -->
                    <!-- <select v-model="stomatoForm.syncopal_risk" class="input text-sm p-2"> -->
                        <!-- <option value="FAIBLE">Faible</option> -->
                        <!-- <option value="MODERE">Modéré</option> -->
                        <!-- <option value="IMPORTANT">Important</option> -->
                    <!-- </select> -->
                  <!-- </div> -->
               <!-- </div> -->

               <!-- <div class="grid grid-cols-2 gap-4"> -->
                  <!-- <div class="space-y-2"> -->
                     <!-- <label class="flex items-center gap-2 cursor-pointer select-none"> -->
                        <!-- <input type="checkbox" v-model="stomatoForm.plavix" class="rounded text-indigo-600" /> -->
                        <!-- <span class="text-sm text-gray-700">Sous Plavix</span> -->
                     <!-- </label> -->
                     <!-- <label class="flex items-center gap-2 cursor-pointer select-none"> -->
                        <!-- <input type="checkbox" v-model="stomatoForm.aspirine" class="rounded text-indigo-600" /> -->
                        <!-- <span class="text-sm text-gray-700">Sous Aspirine</span> -->
                     <!-- </label> -->
                  <!-- </div> -->
                  <!-- <div class="space-y-2"> -->
                     <!-- <label class="flex items-center gap-2 cursor-pointer select-none"> -->
                        <!-- <input type="checkbox" v-model="stomatoForm.avk_interruption" class="rounded text-red-600" /> -->
                        <!-- <span class="text-sm font-medium text-red-700">Arrêt AVK Nécessaire</span> -->
                     <!-- </label> -->
                     <!-- <label class="flex items-center gap-2 cursor-pointer select-none"> -->
                        <!-- <input type="checkbox" v-model="stomatoForm.atb" class="rounded text-green-600" /> -->
                        <!-- <span class="text-sm font-medium text-green-700">Antibioprophylaxie Requise</span> -->
                     <!-- </label> -->
                  <!-- </div> -->
               <!-- </div> -->
            <!-- </div> -->

            <!-- <div class="grid grid-cols-2 gap-4"> -->
              <!-- <div v-if="stomatoForm.avk_interruption || stomatoForm.thrombotic_risk !== 'FAIBLE'"> -->
                <!-- <label class="label">Relais Lovenox (UI)</label> -->
                <!-- <input type="number" v-model.number="stomatoForm.lovenox" class="input" step="2000" /> -->
                <!-- <label class="label mt-2">INR Cible</label> -->
                <!-- <input type="number" v-model.number="stomatoForm.inr_cible" class="input" step="0.5" /> -->
              <!-- </div> -->
              <!-- <div class="col-span-2"> -->
                 <!-- <label class="label">Protocole Antibiotique</label> -->
                 <!-- <textarea v-model="stomatoForm.atb_therapie" placeholder="Ex: Amoxicilline 2g 1h avant..." class="input" rows="2"></textarea> -->
              <!-- </div> -->
            <!-- </div> -->

            <!-- <div class="mt-6 flex justify-end gap-3 pt-4 border-t"> -->
              <!-- <button type="button" @click="showStomato = false" class="btn-secondary">Annuler</button> -->
              <!-- <button type="submit" class="btn-primary"> -->
                <!-- {{ stomatoForm.id ? 'Mettre à jour' : 'Créer' }} -->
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

<!-- .label { @apply block text-sm font-medium text-gray-700 mb-1; } -->
<!-- .input { @apply w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500; } -->
<!-- .btn-primary { @apply bg-indigo-600 text-white px-5 py-2.5 rounded-lg font-medium hover:bg-indigo-700 transition; } -->
<!-- .btn-secondary { @apply bg-gray-200 text-gray-800 px-5 py-2.5 rounded-lg font-medium hover:bg-gray-300 transition; } -->
<!-- .btn-icon { @apply p-2 rounded-lg transition-colors duration-200; } -->
<!-- .modal-overlay { @apply fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm p-4; } -->
<!-- .modal-card { @apply bg-white rounded-2xl p-8 w-full max-w-lg shadow-2xl; } -->
<!-- .card { @apply bg-white rounded-xl shadow-sm p-4 border border-gray-100; } -->
<!-- </style> -->

