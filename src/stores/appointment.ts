import { ref } from 'vue'
import { defineStore } from 'pinia'
import axios from 'axios'
import type { Appointment } from '../types/appointment'

export const useAppointmentStore = defineStore('appointment', () => {
  const appointments = ref<Appointment[]>([])
  const total = ref(0)
  const loading = ref(false)
  const selectedAppointment = ref<Appointment | null>(null)

  // Load appointments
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
      if (patient_id) params.patient_id = patient_id
      const response = await axios.get('/appointments', { params })
      appointments.value = response.data.appointments
      total.value = response.data.total
    } catch (error) {
      console.error('Failed to load appointments:', error)
      throw error
    } finally {
      loading.value = false
    }
  }

  // Add new appointment
  // UPDATED: Now handles both 'EKG' (from PatientSchedules) and 'ecg' (from generic modals)
  async function addAppointment(appointmentData: any): Promise<void> {
    try {
      const response = await axios.post('/appointments', {
        patient_id: appointmentData.patient_id,
        appointment_datetime: appointmentData.appointment_datetime,
        emergency: appointmentData.emergency,
        consultation: appointmentData.consultation,
        // Check both possible keys
        EKG: appointmentData.EKG ?? appointmentData.ecg,
        echography: appointmentData.echography ?? appointmentData.echo,
        ABPM: appointmentData.ABPM ?? appointmentData.abpm,
        Holter: appointmentData.Holter ?? appointmentData.holter ?? false,
        stress_test: appointmentData.stress_test ?? appointmentData.stressTest,
        tsa: appointmentData.tsa ?? appointmentData.tsa,
        mi: appointmentData.mi ??  appointmentData.mi,
        paid: appointmentData.paid || 0
      })
      appointments.value.push(response.data)
      total.value += 1
    } catch (error) {
      console.error('Failed to add appointment:', error)
      throw error
    }
  }

  // Update appointment
  // UPDATED: Removed destructive mapping. Now sends the payload as-is if keys match DB.
  async function updateAppointment(id: number, updates: any): Promise<void> {
    try {
      // Prepare payload: Use DB keys if present, fallback to alias keys if not
      const payload = {
        ...updates,
        EKG: updates.EKG ?? updates.ecg,
        echography: updates.echography ?? updates.echo,
        ABPM: updates.ABPM ?? updates.abpm,
        stress_test: updates.stress_test ?? updates.stressTest,
        Holter: updates.Holter ?? updates.holter,
        tsa: updates.tsa,
        mi: updates.mi,
      }

      const response = await axios.put(`/appointments/${id}`, payload)

      const index = appointments.value.findIndex(a => a.id === id)
      if (index !== -1) {
        appointments.value[index] = { ...appointments.value[index], ...response.data }
      }
    } catch (error) {
      console.error('Failed to update appointment:', error)
      throw error
    }
  }

  async function deleteAppointment(id: number): Promise<void> {
    try {
      await axios.delete(`/appointments/${id}`)
      appointments.value = appointments.value.filter(a => a.id !== id)
      total.value -= 1
    } catch (error) {
      console.error('Failed to delete appointment:', error)
      throw error
    }
  }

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
    total,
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
