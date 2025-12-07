<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import FullCalendar from '@fullcalendar/vue3'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import { useAppointmentStore } from '../stores/appointment'
import AppBar from '../components/AppBar.vue'
import { toast } from 'vue3-toastify'

const appointmentStore = useAppointmentStore()

// Calendar Options
const calendarOptions = ref({
  plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
  initialView: 'timeGridWeek',
  headerToolbar: {
    left: 'prev,next today',
    center: 'title',
    right: 'dayGridMonth,timeGridWeek,timeGridDay'
  },
  editable: true, // Enable Drag & Drop
  selectable: true,
  slotMinTime: '08:00:00',
  slotMaxTime: '18:00:00',
  allDaySlot: false,
  events: [], // Will be populated from store
  eventClick: handleEventClick,
  eventDrop: handleEventDrop,
  eventResize: handleEventResize
})

// Helper to assign colors based on appointment type
const getEventColor = (appt: any) => {
  if (appt.emergency) return '#EF4444' // Red-500
  if (appt.consultation) return '#3B82F6' // Blue-500
  if (appt.echography) return '#10B981' // Green-500
  if (appt.EKG) return '#06B6D4' // Cyan-500
  return '#6B7280' // Gray-500 default
}

// Transform store appointments to FullCalendar events
const updateCalendarEvents = () => {
  calendarOptions.value.events = appointmentStore.appointments.map(appt => ({
    id: String(appt.id),
    title: `${appt.patient?.first_name} ${appt.patient?.last_name}`,
    start: appt.appointment_datetime,
    // Default duration 30 mins if not calculated
    end: new Date(new Date(appt.appointment_datetime).getTime() + 30 * 60000).toISOString(),
    backgroundColor: getEventColor(appt),
    borderColor: getEventColor(appt),
    extendedProps: { ...appt }
  }))
}

onMounted(async () => {
  try {
    // Load a larger batch for the calendar view
    await appointmentStore.loadAppointments(1, 500)
    updateCalendarEvents()
  } catch (error) {
    toast.error('Failed to load calendar events')
  }
})

// --- Handlers ---

function handleEventClick(info: any) {
  // You could open your Edit Modal here
  const appt = info.event.extendedProps
  toast.info(`Patient: ${appt.patient?.first_name} ${appt.patient?.last_name}`)
}

async function handleEventDrop(info: any) {
  const { id } = info.event
  const newStart = info.event.start.toISOString() // New ISO datetime

  try {
    // Call store update (ensure your store supports partial updates)
    await appointmentStore.updateAppointment(Number(id), {
      appointment_datetime: newStart
    })
    toast.success('Rendez-vous déplacé avec succès')
  } catch (error) {
    info.revert() // Snap back if update fails
    toast.error('Erreur lors du déplacement')
  }
}

async function handleEventResize(info: any) {
  // Implement if you track duration in backend
  toast.info('Redimensionnement non supporté pour le moment')
  info.revert()
}
</script>

<template>
  <div class="min-h-screen bg-gray-50 flex flex-col">
    <AppBar />

    <main class="flex-grow container mx-auto py-6 px-4">
      <div class="bg-white p-6 rounded-xl shadow-sm border border-gray-200 h-[80vh]">
        <FullCalendar :options="calendarOptions" class="h-full" />
      </div>
    </main>
  </div>
</template>

<style>
@reference '../style.css'
/* Custom FullCalendar Styles to match Tailwind Theme */
.fc-toolbar-title {
  @apply text-xl font-bold text-gray-800;
}
.fc-button-primary {
  @apply bg-indigo-600 border-indigo-600 hover:bg-indigo-700 ;
}
.fc-timegrid-slot {
  height: 3em ;
}
</style>
