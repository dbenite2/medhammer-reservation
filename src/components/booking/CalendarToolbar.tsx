import type { ToolbarProps } from "react-big-calendar";
import type { CalendarReservationEvent } from "../../types";
import { useTranslate } from "../../i18n/useTranslate";
import { calendarViews } from "../../utils/constants";

const CalendarToolbar = ({ label, onNavigate, onView, view }: ToolbarProps<CalendarReservationEvent>) => {
  const translate = useTranslate();

  return (
    <div className="calendar-toolbar">
      <div className="calendar-toolbar-title-row">
        <button type="button" className="calendar-nav-button" onClick={() => onNavigate('PREV')}>
          {translate("calendar.previous")}
        </button>
        <h2 className="calendar-toolbar-title">{label}</h2>
        <button type="button" className="calendar-nav-button" onClick={() => onNavigate('NEXT')}>
          {translate("calendar.next")}
        </button>
      </div>
      <div className="calendar-toolbar-controls">
        <button type="button" className="calendar-today-button" onClick={() => onNavigate('TODAY')}>
          {translate("calendar.today")}
        </button>
        <div className="calendar-view-toggle">
          {calendarViews.map((calendarView) => (
            <button
              key={calendarView}
              type="button"
              className={view === calendarView ? "calendar-view-button is-active" : "calendar-view-button"}
              onClick={() => onView(calendarView)}
            >
              {translate(`calendar.${calendarView}`)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CalendarToolbar;
