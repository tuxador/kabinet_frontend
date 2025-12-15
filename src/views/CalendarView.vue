<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import FullCalendar from '@fullcalendar/vue3'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import frLocale from '@fullcalendar/core/locales/fr' // <--- 1. Import French Locale
import { useAppointmentStore } from '../stores/appointment'
import AppBar from '../components/AppBar.vue'
import NewAppointmentModal from '../components/NewAppointmentModal.vue'
import { toast } from 'vue3-toastify'

const appointmentStore = useAppointmentStore()
const showModal = ref(false)
const selectedAppointment = ref<any>(null)



const calendarOptions = ref({
  plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
  initialView: 'timeGridWeek',
  locales: [frLocale],
  locale: 'fr',
  firstDay: 6,
  headerToolbar: {
    left: 'prev,next today',
    center: 'title',
    right: 'dayGridMonth,timeGridWeek,timeGridDay'
  },
  editable: true,
  selectable: true,
  selectMirror: true,
  slotMinTime: '08:00:00',
  slotMaxTime: '18:00:00',
  allDaySlot: false,
  slotDuration: '00:30:00',
  events: [] as any[],
  eventClick: handleEventClick,
  eventDrop: handleEventDrop,
  eventResize: handleEventResize,
  dayMaxEvents: true,
  height: 'auto',

  // --- UPDATED EVENT RENDER ---
  eventContent: (arg: any) => {
    const appt = arg.event.extendedProps
    // Check if we are in Month View
    const isMonth = arg.view.type === 'dayGridMonth'

    // SAFE ACCESS to patient name
    let pName = 'Patient Inconnu'
    if (appt.patient) {
      pName = `${appt.patient.first_name} ${appt.patient.last_name}`
    }

    const eventColor = arg.event.backgroundColor || '#6B7280'

    // Dynamic Text Colors: Dark for Month View (White BG), White for Week/Day View (Colored BG)
    const titleClass = isMonth ? 'text-gray-900 font-semibold' : 'text-white font-bold'
    const infoClass = isMonth ? 'text-gray-600' : 'text-white opacity-90'

    // Create HTML structure
    return {
      html: `
        <div class="flex items-center gap-1.5 p-0.5 overflow-hidden h-full">
          <div class="w-1.5 self-stretch rounded-full" style="background-color: ${eventColor}"></div>
          <div class="flex flex-col overflow-hidden">
            <span class="text-xs truncate ${titleClass} leading-tight">${pName}</span>
            <span class="text-[10px] truncate ${infoClass} leading-tight">
               ${arg.timeText} ${appt.tsa ? '• TSA' : ''} ${appt.mi ? '• MI' : ''}
            </span>
          </div>
        </div>
      `
    }
  }
})





// --- Color Logic ---
const getEventColor = (appt: any) => {
  if (appt.emergency) return '#EF4444' // Red
  if (appt.consultation) return '#3B82F6' // Blue
  if (appt.echography) return '#10B981' // Green
  if (appt.EKG) return '#06B6D4' // Cyan
  if (appt.tsa) return '#8B5CF6' // Purple
  if (appt.mi) return '#F59E0B'  // Amber
  if (appt.Holter) return '#EC4899' // Pink
  return '#6B7280' // Gray
}

const updateCalendarEvents = () => {
  calendarOptions.value.events = appointmentStore.appointments.map(appt => ({
    id: String(appt.id),
    start: appt.appointment_datetime,
    end: new Date(new Date(appt.appointment_datetime).getTime() + 30 * 60000).toISOString(),
    backgroundColor: getEventColor(appt),
    borderColor: getEventColor(appt),
    extendedProps: { ...appt }
  }))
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

// Reactivity
watch(() => appointmentStore.appointments, () => {
  updateCalendarEvents()
}, { deep: true })

// --- Handlers ---
function handleEventClick(info: any) {
  selectedAppointment.value = info.event.extendedProps
  showModal.value = true
}

async function handleEventDrop(info: any) {
  const { id } = info.event
  const { patient_id } = info.event.extendedProps

  const d = info.event.start
  const newStart = new Date(d.getTime() - (d.getTimezoneOffset() * 60000)).toISOString().slice(0, 19)

  try {
    await appointmentStore.updateAppointment(Number(id), {
      patient_id: patient_id,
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
      <div class="bg-white p-4 rounded-xl shadow-sm border border-gray-200 h-[85vh]">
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
/* NOTE: We use standard CSS with !important to ensure we override
   FullCalendar's default styles regardless of load order.
*/

/* 1. Override the DEFAULT buttons (Month, Week, Day, Prev, Next) */
:deep(.fc-button-primary) {
  background-color: white !important;
  border-color: #e5e7eb !important; /* gray-200 */
  color: #374151 !important;        /* gray-700 */
  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05) !important;
  font-weight: 500 !important;
  text-transform: capitalize !important;
  transition: all 0.2s !important;
}

/* 2. Hover State for default buttons */
:deep(.fc-button-primary:hover) {
  background-color: #f9fafb !important; /* gray-50 */
  border-color: #d1d5db !important;     /* gray-300 */
  color: #111827 !important;            /* gray-900 */
  z-index: 10 !important; /* Ensure hover border shows on top */
}

/* 3. ACTIVE/SELECTED State (The view you are currently on) */
/* We keep this Cyan to highlight the active selection */
:deep(.fc-button-primary:not(:disabled).fc-button-active),
:deep(.fc-button-primary:not(:disabled):active) {
  background-color: #0891b2 !important; /* cyan-600 */
  border-color: #0891b2 !important;
  color: white !important;
  box-shadow: none !important;
}

/* 4. Today Button - Make it distinct (Light Cyan) */
:deep(.fc-today-button) {
  background-color: #ecfeff !important; /* cyan-50 */
  border-color: #a5f3fc !important;     /* cyan-200 */
  color: #0e7490 !important;            /* cyan-700 */
  font-weight: 600 !important;
}

:deep(.fc-today-button:hover) {
  background-color: #cffafe !important; /* cyan-100 */
  border-color: #67e8f9 !important;     /* cyan-300 */
  color: #155f75 !important;            /* cyan-800 */
}

/* 5. Disabled State */
:deep(.fc-button-primary:disabled) {
  background-color: #f3f4f6 !important;
  border-color: #e5e7eb !important;
  color: #9ca3af !important;
  opacity: 0.7 !important;
}

/* 6. Fix Icons (Chevron arrows) to match text color */
:deep(.fc-button-primary .fc-icon) {
  color: inherit !important;
}

/* 7. General Toolbar Text */
:deep(.fc-toolbar-title) {
  font-size: 1.25rem !important; /* text-xl */
  font-weight: 700 !important;   /* font-bold */
  color: #1f2937 !important;     /* gray-800 */
  text-transform: capitalize !important;
}

/* 8. Column Headers (Mon 10, Tue 11...) */
:deep(.fc-col-header-cell-cushion) {
  color: #4b5563 !important; /* gray-600 */
  font-weight: 600 !important;
  text-transform: uppercase !important;
  font-size: 0.75rem !important; /* text-xs */
  letter-spacing: 0.05em !important;
  text-decoration: none !important;
  padding-top: 8px !important;
  padding-bottom: 8px !important;
}

/* 9. Soften Grid Lines */
:deep(.fc-theme-standard td),
:deep(.fc-theme-standard th),
:deep(.fc-theme-standard .fc-scrollgrid) {
  border-color: #f3f4f6 !important; /* gray-100 */
}

/* 10. Event Styling Tweaks */
:deep(.fc-event) {
  border: 0 !important;
  box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05) !important;
  border-radius: 6px !important;
}
</style>




<!-- <script setup lang="ts"> -->
<!-- import { ref, onMounted, watch } from 'vue' -->
<!-- import FullCalendar from '@fullcalendar/vue3' -->
<!-- import dayGridPlugin from '@fullcalendar/daygrid' -->
<!-- import timeGridPlugin from '@fullcalendar/timegrid' -->
<!-- import interactionPlugin from '@fullcalendar/interaction' -->
<!-- import { useAppointmentStore } from '../stores/appointment' -->
<!-- import AppBar from '../components/AppBar.vue' -->
<!-- import NewAppointmentModal from '../components/NewAppointmentModal.vue' -->
<!-- import { toast } from 'vue3-toastify' -->
<!-- import { Icon } from '@iconify/vue' -->

<!-- const appointmentStore = useAppointmentStore() -->
<!-- const showModal = ref(false) -->
<!-- const selectedAppointment = ref<any>(null) -->

<!-- // --- Calendar Configuration --- -->
<!-- const calendarOptions = ref({ -->
  <!-- plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin], -->
  <!-- initialView: 'timeGridWeek', -->
  <!-- headerToolbar: { -->
    <!-- left: 'prev,next today', -->
    <!-- center: 'title', -->
    <!-- right: 'dayGridMonth,timeGridWeek,timeGridDay' -->
  <!-- }, -->
  <!-- editable: true, -->
  <!-- selectable: true, -->
  <!-- selectMirror: true, -->
  <!-- slotMinTime: '08:00:00', -->
  <!-- slotMaxTime: '18:00:00', -->
  <!-- allDaySlot: false, -->
  <!-- slotDuration: '00:30:00', -->
  <!-- events: [], -->
  <!-- eventClick: handleEventClick, -->
  <!-- eventDrop: handleEventDrop, -->
  <!-- eventResize: handleEventResize, -->
  <!-- dayMaxEvents: true, -->
  <!-- height: 'auto', -->

  <!-- // Custom Event Render -->
  <!-- eventContent: (arg) => { -->
    <!-- const appt = arg.event.extendedProps -->

    <!-- // SAFE ACCESS to patient name -->
    <!-- let pName = 'Patient Inconnu' -->
    <!-- if (appt.patient) { -->
      <!-- pName = `${appt.patient.first_name} ${appt.patient.last_name}` -->
    <!-- } -->

    <!-- const eventColor = arg.event.backgroundColor || '#6B7280' -->

    <!-- // Create HTML structure -->
    <!-- return { -->
      <!-- html: ` -->
        <!-- <div class="flex items-center gap-1.5 p-0.5 overflow-hidden h-full"> -->
          <!-- <div class="w-1.5 self-stretch rounded-full" style="background-color: ${eventColor}"></div> -->
          <!-- <div class="flex flex-col overflow-hidden"> -->
            <!-- <span class="text-xs font-bold truncate text-white leading-tight">${pName}</span> -->
            <!-- <span class="text-[10px] opacity-90 truncate text-white leading-tight"> -->
               <!-- ${arg.timeText} ${appt.tsa ? '• TSA' : ''} ${appt.mi ? '• MI' : ''} -->
            <!-- </span> -->
          <!-- </div> -->
        <!-- </div> -->
      <!-- ` -->
    <!-- } -->
  <!-- } -->
<!-- }) -->

<!-- // --- Color Logic (Updated with TSA/MI check priority if needed) --- -->
<!-- const getEventColor = (appt: any) => { -->
  <!-- if (appt.emergency) return '#EF4444' // Red -->
  <!-- if (appt.consultation) return '#3B82F6' // Blue -->
  <!-- if (appt.echography) return '#10B981' // Green -->
  <!-- if (appt.EKG) return '#06B6D4' // Cyan -->
  <!-- if (appt.tsa) return '#8B5CF6' // Purple (TSA) -->
  <!-- if (appt.mi) return '#F59E0B'  // Amber (MI) -->
  <!-- if (appt.Holter) return '#EC4899' // Pink -->
  <!-- return '#6B7280' // Gray -->
<!-- } -->

<!-- const updateCalendarEvents = () => { -->
  <!-- calendarOptions.value.events = appointmentStore.appointments.map(appt => ({ -->
    <!-- id: String(appt.id), -->
    <!-- start: appt.appointment_datetime, -->
    <!-- end: new Date(new Date(appt.appointment_datetime).getTime() + 30 * 60000).toISOString(), -->
    <!-- backgroundColor: getEventColor(appt), -->
    <!-- borderColor: getEventColor(appt), -->
    <!-- // Pass everything to extendedProps -->
    <!-- extendedProps: { -->
      <!-- ...appt, -->
      <!-- // Flatten patient data if needed, but 'appt.patient' should exist due to backend 'joinedload' -->
    <!-- } -->
  <!-- })) -->
<!-- } -->

<!-- const fetchEvents = async () => { -->
  <!-- try { -->
    <!-- await appointmentStore.loadAppointments(1, 500) -->
    <!-- updateCalendarEvents() -->
  <!-- } catch (error) { -->
    <!-- console.error(error) -->
    <!-- toast.error('Erreur de chargement du calendrier') -->
  <!-- } -->
<!-- } -->

<!-- onMounted(fetchEvents) -->

<!-- // --- Handlers --- -->

<!-- watch(() => appointmentStore.appointments, () => { -->
  <!-- updateCalendarEvents() -->
<!-- }, { deep: true }) -->


<!-- function handleEventClick(info: any) { -->
  <!-- selectedAppointment.value = info.event.extendedProps -->
  <!-- showModal.value = true -->
<!-- } -->


<!-- async function handleEventDrop(info: any) { -->
  <!-- const { id } = info.event -->
  <!-- // Extract patient_id from the event props -->
  <!-- const { patient_id } = info.event.extendedProps -->

  <!-- // Fix timezone offset for simple ISO string (Keep your existing logic) -->
  <!-- const d = info.event.start -->
  <!-- const newStart = new Date(d.getTime() - (d.getTimezoneOffset() * 60000)).toISOString().slice(0, 19) -->

  <!-- try { -->
    <!-- // FIX: Include patient_id in the payload -->
    <!-- await appointmentStore.updateAppointment(Number(id), { -->
      <!-- patient_id: patient_id, -->
      <!-- appointment_datetime: newStart -->
    <!-- }) -->
    <!-- toast.success('Rendez-vous déplacé') -->
  <!-- } catch (error) { -->
    <!-- console.error(error) -->
    <!-- info.revert() // Moves the event back visually if API fails -->
    <!-- toast.error('Erreur lors du déplacement') -->
  <!-- } -->
<!-- } -->






<!-- async function handleEventResize(info: any) { -->
  <!-- info.revert() -->
  <!-- toast.info('Redimensionnement non géré') -->
<!-- } -->
<!-- </script> -->

<!-- <template> -->
  <!-- <div class="min-h-screen bg-gray-50 flex flex-col"> -->
    <!-- <AppBar /> -->
    <!-- <main class="flex-grow container mx-auto py-6 px-4"> -->
      <!-- <div class="bg-white p-4 rounded-xl shadow-sm border border-gray-200 h-[85vh]"> -->
        <!-- <FullCalendar :options="calendarOptions" class="h-full" /> -->
      <!-- </div> -->
    <!-- </main> -->
    <!-- <NewAppointmentModal -->
      <!-- :visible="showModal" -->
      <!-- :edit-appointment="selectedAppointment" -->
      <!-- @close="showModal = false; selectedAppointment = null" -->
      <!-- @added="fetchEvents" -->
    <!-- /> -->
  <!-- </div> -->
<!-- </template> -->

<!-- <style> -->
<!-- @reference '../style.css'; -->
<!-- /* FullCalendar overrides */ -->
<!-- .fc-event { @apply border-0 shadow-sm rounded-md ; } -->
<!-- .fc-timegrid-event { @apply min-h-[40px] ; } -->
<!-- .fc-v-event .fc-event-main { @apply p-0 ; } -->
<!-- </style> -->


