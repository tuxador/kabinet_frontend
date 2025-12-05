import { ref } from 'vue'
import { defineStore } from 'pinia'
import axios from 'axios'
import type { Patient } from '../types/patient'

export const usePatientStore = defineStore('patient', () => {
  const patients = ref<Patient[]>([])
  const total = ref(0) // <--- ADD THIS
  const loading = ref(false)

async function loadPatients(
    page = 1,
    page_size = 10,
    sort_by = 'last_name', // Changed from 'name'
    sort_dir = 'asc',
    search = ''
  ): Promise<void> {

    loading.value = true
    try {
      const params: any = { page, page_size, sort_by, sort_dir }
      if (search) params.search = search

      const response = await axios.get('/patients', { params })

      // Update both patients and total
      patients.value = response.data.patients
      total.value = response.data.total // <--- ADD THIS

    } catch (error) {
      console.error('Failed to load patients:', error)
      throw error
    } finally {
      loading.value = false
    }
  }

  // ... keep addPatient, updatePatient, etc. unchanged ...

async function loadWilayas() {
  try {
    const response = await axios.get('/wilayas')
    return response.data.wilayas  // Make sure your backend returns { wilayas: [...] }
  } catch (error) {
    console.error('Failed to load wilayas:', error)
    return []
  }
}

async function loadTags() {
  try {
    const response = await axios.get('/tags')
    return response.data.tags || response.data  // fallback if not nested
  } catch (error) {
    console.error('Failed to load tags:', error)
    return []
  }
}


// async function loadWilayas() {
//   const response = await axios.get('/wilayas')
//   return response.data.wilayas
// }

// async function loadTags() {
//   const response = await axios.get('/tags')
//   return response.data.tags
// }


// stores/patient.ts - Updated addPatient
async function addPatient(patientData: Omit<Patient, 'id' | 'slug' | 'created_at' | 'updated_at'>): Promise<void> {
  // Added: Validate & log input
  if (!patientData.first_name || !patientData.last_name) {
    console.error('Invalid patientData - missing required fields:', patientData)
    throw new Error('Missing required fields: first_name and last_name')
  }
  console.log('Adding patient with data:', patientData)  // DEBUG: Check console for full payload

  try {
    const response = await axios.post('/patients', {
      first_name: patientData.first_name,
      last_name: patientData.last_name,
      birth: patientData.birth,
      birth_place: patientData.birth_place,
      gender: patientData.gender,
      adresse: patientData.adresse,
      wilaya_id: patientData.wilaya_id,
      phone1: patientData.phone1,
      phone2: patientData.phone2,
      profession: patientData.profession,
      assurance: patientData.assurance,
      correspondant: patientData.correspondant,
      first_consultation: patientData.first_consultation,
      hypertension: patientData.hypertension,
      diabete: patientData.diabete,
      dyslipidemia: patientData.dyslipidemia,
      smoker: patientData.smoker,
      weight: patientData.weight,
      length: patientData.length,
      body_area: patientData.body_area,
      obesity: patientData.obesity,
      sedentarity: patientData.sedentarity,
      heredity: patientData.heredity,
      history: patientData.history,
      surgery_history: patientData.surgery_history,
      allergy: patientData.allergy,
      ordonnances: [],
      certificates: []
    })
    patients.value.push(response.data)
  } catch (error) {
    console.error('Failed to add patient:', error)
    // Re-throw for UI handling
    throw error
  }
}





  // Update patient
  async function updatePatient(id: string, updates: Partial<Patient>): Promise<void> {
    try {
      const response = await axios.put(`/patients/${id}`, updates)
      const index = patients.value.findIndex(p => p.id === id)
      if (index !== -1) {
        patients.value[index] = { ...patients.value[index], ...response.data }
      }
    } catch (error) {
      console.error('Failed to update patient:', error)
      throw error
    }
  }

  // Delete patient
  async function deletePatient(id: string): Promise<void> {
    try {
      await axios.delete(`/patients/${id}`)
      patients.value = patients.value.filter(p => p.id !== id)
    } catch (error) {
      console.error('Failed to delete patient:', error)
      throw error
    }
  }

  // Get single patient
  async function getPatient(id: string): Promise<Patient | null> {
    try {
      // const response = await axios.get(`/patients/${id}`)
      const response = await axios.get(`/patients/${id}/detailed`)
      return response.data
    } catch (error) {
      console.error('Failed to get patient:', error)
      return null
    }
  }

  // Update history (add/edit/delete)
  async function updatePatientHistory(patientId: string, action: 'add' | 'edit' | 'delete', historyItem: any): Promise<void> {
    try {
      const method = action === 'delete' ? 'delete' : action
      const url = `/patients/${patientId}/history/${method}`
      if (action === 'delete') {
        await axios.delete(url, { data: historyItem })
      } else {
        const response = await axios.patch(url, historyItem)
        // Reload or update local (reload for simplicity)
        await loadPatients()  // Re-fetch to reflect changes
      }
    } catch (error) {
      console.error('Failed to update history:', error)
      throw error
    }
  }

  return {
    patients,
    total, // <--- EXPORT THIS
    loading,
    loadPatients,
    addPatient,
    updatePatient,
    deletePatient,
    getPatient,
    loadWilayas,
    loadTags
  }
})

