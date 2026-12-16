import { useState } from 'react';
import { Calendar, type View } from 'react-big-calendar';
import dayjs from 'dayjs';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import type { User } from '@supabase/supabase-js';
import './Reserve.css';
import { supabase } from '../lib/supabase';
import { useTranslate } from '../i18n/useTranslate';
import { useFeedbackModal } from '../hooks/useFeedbackModal';
import { useMembers } from '../hooks/useMembers';
import { useReservations } from '../hooks/useReservations';
import { cancelReservation, createReservations, sendReservationConfirmationEmail } from '../services/reservations';
import type { BookingFormValues, CalendarReservationEvent, CurrentProfile } from '../types';
import { calendarLocalizer, calendarViews, defaultBookingForm, hourOptionValues } from '../utils/constants';
import {
  getCalendarDayProps,
  getCalendarSlotProps,
  getFirstAvailableHour,
  getPersonError,
  getReservationEventProps,
  isReservationDayInPast,
  isReservationStartInPast,
} from '../utils/functions';
import ScheduleModal from '../components/booking/ScheduleModal';
import NotificationModal from '../components/booking/NotificationModal';
import CalendarToolbar from '../components/booking/CalendarToolbar';
import UserMenu from '../components/auth/UserMenu';
import InfoModal from '../components/common/InfoModal';

interface Props {
  user: User | null;
  /** `null` while signed out or while the profile loads; treated as a regular, active user. */
  profile: CurrentProfile | null;
}

const Reserve = ({ user, profile }: Props) => {
  const translate = useTranslate();
  const { tables, events, loadReservations } = useReservations();
  const { members, membersLoadFailed, loadMembers } = useMembers();
  const { feedbackModal, showFeedback, closeFeedback } = useFeedbackModal();
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [selectedView, setSelectedView] = useState<View>('month');
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [bookingForm, setBookingForm] = useState(defaultBookingForm);
  const [creatingReservation, setCreatingReservation] = useState(false);
  const [selectedReservation, setSelectedReservation] = useState<CalendarReservationEvent | null>(null);
  const [cancelingReservation, setCancelingReservation] = useState(false);

  const currentUserId = user?.id ?? null;
  const isAdmin = profile?.isAdmin ?? false;
  // Admins and event organizers may book several tables until midnight; Supabase exempts both from the overlap and 3-booking rules.
  const canBulkBook = isAdmin || (profile?.isEventOrganizer ?? false);
  const currentUserReservations = currentUserId
    ? events.filter((event) => event.userId === currentUserId && dayjs(event.end).isAfter(dayjs()))
    : [];
  const canCancelSelectedReservation = Boolean(selectedReservation && currentUserId === selectedReservation.userId);

  const calendarMessages = {
    date: translate("calendar.date"),
    time: translate("calendar.time"),
    event: translate("calendar.event"),
    allDay: translate("calendar.allDay"),
    week: translate("calendar.week"),
    work_week: translate("calendar.workWeek"),
    day: translate("calendar.day"),
    month: translate("calendar.month"),
    previous: translate("calendar.previous"),
    next: translate("calendar.next"),
    yesterday: translate("calendar.yesterday"),
    tomorrow: translate("calendar.tomorrow"),
    today: translate("calendar.today"),
    agenda: translate("calendar.agenda"),
    noEventsInRange: translate("calendar.noEventsInRange"),
    showMore: (total: number) => translate("calendar.showMore", { total }),
  };

  // Fires when the user clicks an empty day (month view) or time slot (week/day view).
  const handleSelectSlot = ({ start }: { start: Date }) => {
    if (isReservationDayInPast(start)) {
      showFeedback('warning', translate("reservation.alerts.pastNotAllowed"));
      return;
    }

    if (!user) {
      showFeedback('warning', translate("reservation.alerts.signInToCreate"));
      return;
    }

    // UX only: the `enforce_active_user` trigger rejects inserts from inactive accounts.
    if (profile && !profile.isActive) {
      showFeedback('warning', translate("reservation.alerts.accountInactive"));
      return;
    }

    const selectedHour = dayjs(start).format("HH:00");
    const hourOption = hourOptionValues.find((value) => value === selectedHour);

    if (selectedView !== 'month' && hourOption && isReservationStartInPast(start, hourOption)) {
      showFeedback('warning', translate("reservation.alerts.pastNotAllowed"));
      return;
    }

    // Month view has no time, so pick the first bookable hour; week/day views use the clicked slot.
    const initialTime = selectedView === 'month'
      ? getFirstAvailableHour(start)
      : hourOption ?? getFirstAvailableHour(start);

    if (!initialTime) {
      showFeedback('warning', translate("reservation.alerts.pastNotAllowed"));
      return;
    }

    setSelectedDate(start);
    setBookingForm({ ...defaultBookingForm, time: initialTime });
    setIsBookingModalOpen(true);
    void loadMembers();
  };

  const handleBookingFormChange = (changes: Partial<BookingFormValues>) => {
    setBookingForm((current) => ({ ...current, ...changes }));
  };

  const handleCloseBooking = () => setIsBookingModalOpen(false);

  const notifyByEmail = async (reservationId: string) => {
    const { data, error } = await sendReservationConfirmationEmail(reservationId);

    if (error) {
      const context = "context" in error ? error.context : undefined;
      const errorBody = context instanceof Response ? await context.text() : "";
      console.error(translate("reservation.logs.sendReservationEmailError"), error, errorBody || data);
      return false;
    }

    return true;
  };

  const handleCreateReservation = async () => {
    if (!bookingForm.tableIds.length) {
      showFeedback('warning', translate("reservation.alerts.selectTable"));
      return;
    }

    if (isReservationStartInPast(selectedDate, bookingForm.time)) {
      showFeedback('warning', translate("reservation.alerts.pastNotAllowed"));
      return;
    }

    if (!user) {
      showFeedback('warning', translate("reservation.alerts.notLoggedIn"));
      return;
    }

    const personError = getPersonError(bookingForm.owner, "owner") ?? getPersonError(bookingForm.partner, "partner");

    if (personError) {
      showFeedback('warning', translate(personError));
      return;
    }

    setCreatingReservation(true);

    try {
      const { data, error } = await createReservations({
        tableIds: bookingForm.tableIds,
        reservationDate: dayjs(selectedDate).format("YYYY-MM-DD"),
        startTime: `${bookingForm.time}:00`,
        playTime: bookingForm.playTime,
        owner: bookingForm.owner,
        partner: bookingForm.partner,
      });

      if (error) {
        // Server-side rules (e.g. the 3-active-reservations limit) surface here as the error message.
        console.error(translate("reservation.logs.createReservationError"), error);
        showFeedback('error', error.message || translate("reservation.alerts.createFailed"));
        await loadReservations();
        return;
      }

      setIsBookingModalOpen(false);
      await loadReservations();

      // One confirmation email per booking action, not per table.
      const firstReservationId = data[0];
      const emailSent = firstReservationId ? await notifyByEmail(firstReservationId) : false;
      const createdCount = data.length;
      const successKey = createdCount > 1 ? "reservation.alerts.createManySuccess" : "reservation.alerts.createSuccess";
      const emailFailedKey = createdCount > 1
        ? "reservation.alerts.createManySuccessEmailFailed"
        : "reservation.alerts.createSuccessEmailFailed";
      showFeedback(
        emailSent ? 'success' : 'warning',
        translate(emailSent ? successKey : emailFailedKey, { count: createdCount }),
      );
    } finally {
      setCreatingReservation(false);
    }
  };

  const handleCloseReservationDetails = () => setSelectedReservation(null);

  const handleCancelReservation = async () => {
    if (!selectedReservation) return;

    if (!user || user.id !== selectedReservation.userId) {
      showFeedback('warning', translate("reservation.alerts.cancelNotAllowed"));
      return;
    }

    setCancelingReservation(true);
    const { data, error } = await cancelReservation(selectedReservation.id, user.id);
    setCancelingReservation(false);

    // RLS silently filters rows the user can't update, so an empty result also means failure.
    if (error || !data?.length) {
      console.error(translate("reservation.logs.cancelReservationError"), error);
      showFeedback('error', translate("reservation.alerts.cancelFailed"));
      return;
    }

    showFeedback('success', translate("reservation.alerts.cancelSuccess"));
    setSelectedReservation(null);
    await loadReservations();
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setSelectedReservation(null);
  };

  return (
    <div className="reserve-page">
      <UserMenu
        isSignedIn={Boolean(user)}
        isAdmin={isAdmin}
        reservations={currentUserReservations}
        onSignOut={handleSignOut}
      />
      <div className="calendar-container">
        <Calendar
          localizer={calendarLocalizer}
          events={events}
          startAccessor="start"
          endAccessor="end"
          selectable
          date={selectedDate}
          onNavigate={setSelectedDate}
          onSelectSlot={handleSelectSlot}
          onSelectEvent={setSelectedReservation}
          dayPropGetter={getCalendarDayProps}
          slotPropGetter={getCalendarSlotProps}
          eventPropGetter={getReservationEventProps}
          views={calendarViews}
          view={selectedView}
          onView={setSelectedView}
          style={{ height: '100%' }}
          messages={calendarMessages}
          components={{ toolbar: CalendarToolbar }}
          culture="es"
        />
      </div>
      <ScheduleModal
        open={isBookingModalOpen}
        selectedDate={selectedDate}
        form={bookingForm}
        tables={tables}
        canBulkBook={canBulkBook}
        currentUserId={currentUserId}
        members={members}
        membersLoadFailed={membersLoadFailed}
        creatingReservation={creatingReservation}
        onFormChange={handleBookingFormChange}
        onClose={handleCloseBooking}
        onSubmit={handleCreateReservation}
      />
      <NotificationModal
        reservation={selectedReservation}
        canCancelReservation={canCancelSelectedReservation}
        cancelingReservation={cancelingReservation}
        onCancelReservation={handleCancelReservation}
        onClose={handleCloseReservationDetails}
      />
      <InfoModal
        open={feedbackModal.open}
        severity={feedbackModal.severity}
        title={feedbackModal.title}
        message={feedbackModal.message}
        handleClose={closeFeedback}
      />
    </div>
  );
};

export default Reserve;
