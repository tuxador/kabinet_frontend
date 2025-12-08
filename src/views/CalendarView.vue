<script setup lang="ts">
import { ref, onMounted } from 'vue'
import FullCalendar from '@fullcalendar/vue3'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import { useAppointmentStore } from '../stores/appointment'
import AppBar from '../components/AppBar.vue'
import NewAppointmentModal from '../components/NewAppointmentModal.vue'
import { toast } from 'vue3-toastify'

const appointmentStore = useAppointmentStore()

// State
const showModal = ref(false)
const selectedAppointment = ref<any>(null) // To hold the appointment being edited

// Calendar Options
const calendarOptions = ref({
  plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
  initialView: 'timeGridWeek',
  headerToolbar: {
    left: 'prev,next today',
    center: 'title',
    right: 'dayGridMonth,timeGridWeek,timeGridDay'
  },
  editable: true,
  selectable: true,
  slotMinTime: '08:00:00',
  slotMaxTime: '18:00:00',
  allDaySlot: false,
  events: [],
  eventClick: handleEventClick,
  eventDrop: handleEventDrop,
  eventResize: handleEventResize
})

// Colors
const getEventColor = (appt: any) => {
  if (appt.emergency) return '#EF4444'
  if (appt.consultation) return '#3B82F6'
  if (appt.echography) return '#10B981'
  if (appt.EKG) return '#06B6D4'
  return '#6B7280'
}

const updateCalendarEvents = () => {
  calendarOptions.value.events = appointmentStore.appointments.map(appt => {
    // Check if patient exists safely
    const pName = appt.patient
      ? `${appt.patient.first_name} ${appt.patient.last_name}`
      : 'Patient Inconnu'

    return {
      id: String(appt.id),
      title: pName,
      start: appt.appointment_datetime,
      end: new Date(new Date(appt.appointment_datetime).getTime() + 30 * 60000).toISOString(),
      backgroundColor: getEventColor(appt),
      borderColor: getEventColor(appt),
      extendedProps: { ...appt } // Pass full object for editing
    }
  })
}

const fetchEvents = async () => {
  try {
    await appointmentStore.loadAppointments(1, 500)
    updateCalendarEvents()
  } catch (error) {
    console.error(error)
    toast.error('Erreur de chargement du calendrier')
  }
}

onMounted(fetchEvents)

// --- Handlers ---

// Click to Edit
function handleEventClick(info: any) {
  // 1. Get the full appointment object stored in extendedProps
  const appt = info.event.extendedProps

  // 2. Format it for the modal (optional mapping depending on your modal's expected format)
  // We pass the raw object; the modal will need to handle "edit mode" logic (see step 4)
  selectedAppointment.value = appt
  showModal.value = true
}

// Drag and Drop
async function handleEventDrop(info: any) {
  const { id } = info.event
  // Fix timezone offset for ISO string
  const d = info.event.start
  const newStart = new Date(d.getTime() - (d.getTimezoneOffset() * 60000)).toISOString().slice(0, 19)

  try {
    await appointmentStore.updateAppointment(Number(id), {
      appointment_datetime: newStart
    })
    toast.success('Rendez-vous déplacé')
  } catch (error) {
    info.revert()
    toast.error('Erreur lors du déplacement')
  }
}

async function handleEventResize(info: any) {
  info.revert()
  toast.info('Redimensionnement non géré')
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

    <NewAppointmentModal
      :visible="showModal"
      :edit-appointment="selectedAppointment"
      @close="showModal = false; selectedAppointment = null"
      @added="fetchEvents"
    />
  </div>
</template>

<style>
@reference '../style.css';
.fc-toolbar-title { @apply text-xl font-bold text-gray-800; }
.fc-button-primary { @apply bg-cyan-600 border-cyan-600 hover:bg-cyan-700 ; }
.fc-timegrid-slot { height: 3em ; }
</style>
