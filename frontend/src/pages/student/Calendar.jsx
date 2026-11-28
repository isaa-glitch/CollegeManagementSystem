import React, { useState, useEffect } from 'react';
import { studentApi } from '../../api/studentApi';
import Loader from '../../components/Loader';
import StatusBadge from '../../components/StatusBadge';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';
import '../../styles/student.css';

export default function StudentCalendar() {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [calendarData, setCalendarData] = useState(null);
  const [selectedDayInfo, setSelectedDayInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCalendar();
  }, [year, month]);

  const loadCalendar = async () => {
    setLoading(true);
    try {
      const res = await studentApi.getCalendar({ year, month });
      if (res.success) {
        setCalendarData(res.data);
        setSelectedDayInfo(null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePrevMonth = () => {
    if (month === 1) {
      setMonth(12);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (month === 12) {
      setMonth(1);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  // Calendar grid calculation
  const daysInMonth = new Date(year, month, 0).getDate();
  const firstDayWeekday = new Date(year, month - 1, 1).getDay(); // 0 is Sun

  const daysMap = calendarData?.days || {};

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Monthly Attendance Calendar</h1>
          <p className="page-subtitle">Visual month-at-a-glance breakdown of your classroom attendance</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
        {/* Calendar Matrix */}
        <div className="calendar-container">
          <div className="calendar-header">
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0f172a' }}>
              {monthNames[month - 1]} {year}
            </h2>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-secondary btn-sm" onClick={handlePrevMonth}>
                <ChevronLeft size={16} />
              </button>
              <button className="btn btn-secondary btn-sm" onClick={handleNextMonth}>
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          {loading ? (
            <Loader message="Loading month matrix..." />
          ) : (
            <>
              {/* Day headers */}
              <div className="calendar-grid" style={{ marginBottom: '0.5rem' }}>
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d} className="calendar-weekday">
                    {d}
                  </div>
                ))}
              </div>

              {/* Day Cells */}
              <div className="calendar-grid">
                {/* Empty cells before month start */}
                {Array.from({ length: firstDayWeekday }).map((_, i) => (
                  <div key={`empty-${i}`} style={{ minHeight: '72px' }} />
                ))}

                {/* Days of month */}
                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const dayNum = i + 1;
                  const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                  const info = daysMap[dateStr];

                  let cellClass = 'calendar-day-cell';
                  if (info) {
                    if (info.day_status === 'Present') cellClass += ' cell-present';
                    else if (info.day_status === 'Absent') cellClass += ' cell-absent';
                    else cellClass += ' cell-partial';
                  }

                  const isSelected = selectedDayInfo?.date === dateStr;

                  return (
                    <div
                      key={dayNum}
                      className={cellClass}
                      onClick={() => info && setSelectedDayInfo(info)}
                      style={{
                        cursor: info ? 'pointer' : 'default',
                        boxShadow: isSelected ? '0 0 0 2px var(--primary)' : 'none'
                      }}
                    >
                      <div className="calendar-day-num">{dayNum}</div>
                      {info && (
                        <div className="calendar-day-pill">
                          {info.present}/{info.total} Attended
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Legend */}
              <div style={{ display: 'flex', gap: '1.25rem', marginTop: '1.5rem', fontSize: '0.825rem', justifyContent: 'center' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span style={{ width: '12px', height: '12px', borderRadius: '3px', background: '#10b981' }} />
                  <span>100% Present</span>
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span style={{ width: '12px', height: '12px', borderRadius: '3px', background: '#f59e0b' }} />
                  <span>Partial Attendance</span>
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span style={{ width: '12px', height: '12px', borderRadius: '3px', background: '#ef4444' }} />
                  <span>All Absent</span>
                </span>
              </div>
            </>
          )}
        </div>

        {/* Selected Day Details */}
        <div>
          {selectedDayInfo ? (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Lectures on {selectedDayInfo.date}</h3>
                <StatusBadge status={selectedDayInfo.day_status} />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {selectedDayInfo.lectures.map((lec, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0.75rem 1rem',
                      background: '#f8fafc',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border)'
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, color: '#0f172a' }}>
                        Period {lec.period}: {lec.subject_name}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {lec.subject_code}
                      </div>
                    </div>
                    <StatusBadge status={lec.status} />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="card empty-state">
              <CalendarIcon size={36} />
              <h3>Select a marked date to see periods</h3>
              <p>Click on any highlighted day in the calendar to view period-by-period attendance.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

