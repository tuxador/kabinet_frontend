import { ref } from 'vue'
import { defineStore } from 'pinia'
import axios from 'axios'
import type { Appointment } from '../types/appointment'  // Assume Appointment type in src/types/appointment.ts matching backend

export const useAppointmentStore = defineStore('appointment', () => {
  const appointments = ref<Appointment[]>([])
  const total = ref(0)  // Added: Track total count from backend
  const loading = ref(false)
  const selectedAppointment = ref<Appointment | null>(null)

  // Load appointments with pagination, sort, search, optional patient filter
  async function loadAppointments(
    page = 1,
    page_size = 10,
    sort_by = 'appointment_datetime',
    sort_dir = 'asc',
    search = '',
    patient_id?: string
  ): Promise<void> {
    loading.value = true
    try {
      const params: any = { page, page_size, sort_by, sort_dir }
      if (search) params.search = search
      if (patient_id) params.patient_id = patient_id  // Filter by patient
      const response = await axios.get('/appointments', { params })
      appointments.value = response.data.appointments  // Backend: { appointments: [...], total: N }
      total.value = response.data.total  // Added: Set total from backend response
    } catch (error) {
      console.error('Failed to load appointments:', error)
      throw error
    } finally {
      loading.value = false
    }
  }

  // Add new appointment
  async function addAppointment(appointmentData: Omit<Appointment, 'id' | 'patientName' | 'created_at' | 'updated_at'>): Promise<void> {
    try {
      const response = await axios.post('/appointments', {
        patient_id: appointmentData.patient_id,
        appointment_datetime: appointmentData.appointment_datetime,  // ISO datetime
        emergency: appointmentData.emergency,
        consultation: appointmentData.consultation,
        EKG: appointmentData.ecg,
        echography: appointmentData.echo,
        ABPM: appointmentData.abpm,
        Holter: appointmentData.holter || false,  // If not in frontend, default false
        stress_test: appointmentData.stressTest,
        paid: appointmentData.paid || 0
      })
      appointments.value.push(response.data)
      total.value += 1  // Increment total after add (adjust if backend paginates differently)
    } catch (error) {
      console.error('Failed to add appointment:', error)
      throw error
    }
  }

  // Update appointment
  async function updateAppointment(id: number, updates: Partial<Appointment>): Promise<void> {
    try {
      const response = await axios.put(`/appointments/${id}`, {
        ...updates,
        EKG: updates.ecg,
        echography: updates.echo,
        ABPM: updates.abpm,
        stress_test: updates.stressTest
      })
      const index = appointments.value.findIndex(a => a.id === id)
      if (index !== -1) {
        appointments.value[index] = { ...appointments.value[index], ...response.data }
      }
    } catch (error) {
      console.error('Failed to update appointment:', error)
      throw error
    }
  }

  // Delete appointment
  async function deleteAppointment(id: number): Promise<void> {
    try {
      await axios.delete(`/appointments/${id}`)
      appointments.value = appointments.value.filter(a => a.id !== id)
      total.value -= 1  // Decrement total after delete
    } catch (error) {
      console.error('Failed to delete appointment:', error)
      throw error
    }
  }

  // Get single appointment
  async function getAppointment(id: number): Promise<Appointment | null> {
    try {
      const response = await axios.get(`/appointments/${id}`)
      return response.data
    } catch (error) {
      console.error('Failed to get appointment:', error)
      return null
    }
  }

  function setSelected(appointment: Appointment | null): void {
    selectedAppointment.value = appointment
  }

  return {
    appointments,
    total,  // Added: Expose total
    loading,
    selectedAppointment,
    loadAppointments,
    addAppointment,
    updateAppointment,
    deleteAppointment,
    getAppointment,
    setSelected
  }
})
