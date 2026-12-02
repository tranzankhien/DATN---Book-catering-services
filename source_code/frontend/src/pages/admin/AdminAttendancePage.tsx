import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  Clock,
  XCircle,
  Lock,
  Loader2,
  CalendarCheck,
  UserCheck,
  Building2,
  FileSpreadsheet,
  X,
  Search,
  Percent,
} from 'lucide-react';
import { employeeService } from '../../services/employeeService';
import type {
  CompanyAttendanceSummaryDto,
  AttendanceMonthlySummaryDto,
  AttendanceStatus,
  RecordAttendancePayload,
  PayrollPeriodDto,
} from '../../services/types';
import { useToast } from '../../hooks/useToast';
import { extractErrorMessage } from '../../services/apiClient';
import { Pagination, usePagination } from '../../components/common/Pagination';

export const AdminAttendancePage: React.FC = () => {
  const { showToast } = useToast();

  const nowVn = useMemo(() => {
    return new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }));
  }, []);
  const todayYear = nowVn.getFullYear();
  const todayMonth = nowVn.getMonth() + 1;
  const todayDay = nowVn.getDate();

  const [year, setYear] = useState<number>(todayYear);
  const [month, setMonth] = useState<number>(todayMonth);

  const isCurrentOrFutureMonth = year > todayYear || (year === todayYear && month >= todayMonth);

  const isFutureDay = (day: number): boolean => {
    if (year > todayYear) return true;
    if (year === todayYear && month > todayMonth) return true;
    if (year === todayYear && month === todayMonth && day > todayDay) return true;
    return false;
  };

  const [loading, setLoading] = useState<boolean>(true);
  const [summaryData, setSummaryData] = useState<CompanyAttendanceSummaryDto | null>(null);
  const [periodInfo, setPeriodInfo] = useState<PayrollPeriodDto | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [bulkMarkingToday, setBulkMarkingToday] = useState<boolean>(false);

  const filteredEmployees = useMemo(() => {
    const list = summaryData?.employeeSummaries || [];
    const q = searchTerm.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (e) =>
        e.employeeName.toLowerCase().includes(q) ||
        e.employeeCode.toLowerCase().includes(q) ||
        (e.position || '').toLowerCase().includes(q)
    );
  }, [summaryData, searchTerm]);

  const {
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    paginatedItems: paginatedEmployees,
    totalItems,
  } = usePagination(filteredEmployees, 10);

  useEffect(() => {
    setCurrentPage(1);
  }, [year, month, searchTerm, setCurrentPage]);

  // Quick edit modal for a single cell
  const [selectedCell, setSelectedCell] = useState<{
    employeeId: number;
    employeeName: string;
    employeeCode: string;
    day: number;
    currentStatus?: AttendanceStatus;
    currentNote?: string;
  } | null>(null);
  const [editStatus, setEditStatus] = useState<AttendanceStatus>('PRESENT');
  const [editNote, setEditNote] = useState<string>('');
  const [savingCell, setSavingCell] = useState<boolean>(false);

  const daysInMonth = useMemo(() => {
    return new Date(year, month, 0).getDate();
  }, [year, month]);

  const daysArray = useMemo(() => {
    return Array.from({ length: daysInMonth }, (_, i) => i + 1);
  }, [daysInMonth]);

  const isPeriodLocked = useMemo(() => {
    return periodInfo?.status === 'FINALIZED' || periodInfo?.status === 'CLOSED';
  }, [periodInfo]);

  const isViewingCurrentMonth = year === todayYear && month === todayMonth;

  const elapsedDaysInSelectedMonth = useMemo(() => {
    if (year > todayYear || (year === todayYear && month > todayMonth)) return 0;
    if (isViewingCurrentMonth) return Math.max(1, todayDay);
    return daysInMonth;
  }, [year, month, todayYear, todayMonth, todayDay, isViewingCurrentMonth, daysInMonth]);

  const companyAttendanceRate = useMemo(() => {
    const totalEmp = summaryData?.totalEmployees ?? 0;
    const totalUnits = summaryData?.totalCompanyWorkUnits ?? 0;
    if (!totalEmp || !elapsedDaysInSelectedMonth) return 0;
    const pct = (totalUnits / (totalEmp * elapsedDaysInSelectedMonth)) * 100;
    return Math.min(100, Math.max(0, Math.round(pct * 10) / 10));
  }, [summaryData, elapsedDaysInSelectedMonth]);

  const handleBulkMarkToday = async () => {
    if (!isViewingCurrentMonth || isPeriodLocked || !summaryData?.employeeSummaries?.length) return;
    const missing = summaryData.employeeSummaries.filter((emp) => {
      const st = emp.dailyRecords?.[todayDay]?.attendanceStatus || emp.dailyStatusMap?.[todayDay];
      return !st;
    });
    if (missing.length === 0) {
      showToast('Tất cả nhân sự đã được chấm công hôm nay.', 'info');
      return;
    }
    const dateStr = `${todayYear}-${String(todayMonth).padStart(2, '0')}-${String(todayDay).padStart(2, '0')}`;
    try {
      setBulkMarkingToday(true);
      await Promise.all(
        missing.map((emp) =>
          employeeService.recordAttendance(emp.employeeId, dateStr, {
            attendanceStatus: 'PRESENT',
            note: 'Chấm đủ công hàng loạt',
          })
        )
      );
      showToast(`Đã chấm đủ công hôm nay cho ${missing.length} nhân sự.`, 'success');
      fetchData();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể chấm công hàng loạt'), 'error');
    } finally {
      setBulkMarkingToday(false);
    }
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      // Fetch attendance summary
      const summary = await employeeService.getAttendanceSummary(year, month);
      setSummaryData(summary);

      // Check if period is finalized or closed
      try {
        const periods = await employeeService.getPayrollPeriods();
        const cur = periods.find((p) => p.year === year && p.month === month);
        setPeriodInfo(cur || null);
      } catch {
        setPeriodInfo(null);
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể tải dữ liệu chấm công'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [year, month]);

  const handlePrevMonth = () => {
    if (month === 1) {
      setYear((y) => y - 1);
      setMonth(12);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (isCurrentOrFutureMonth) {
      showToast('Không thể chuyển sang tháng trong tương lai.', 'info');
      return;
    }
    if (month === 12) {
      setYear((y) => y + 1);
      setMonth(1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const openCellEdit = (
    employee: AttendanceMonthlySummaryDto,
    day: number
  ) => {
    if (isFutureDay(day)) {
      showToast('Chưa đến ngày làm việc này, không thể chấm công trước tương lai.', 'info');
      return;
    }
    if (isPeriodLocked) {
      showToast('Kỳ lương của tháng này đã chốt sổ. Không thể sửa chấm công.', 'info');
      return;
    }
    const currentStatus = employee.dailyRecords?.[day]?.attendanceStatus || employee.dailyStatusMap?.[day];
    const currentNote = employee.dailyRecords?.[day]?.note || employee.dailyNoteMap?.[day] || '';

    setSelectedCell({
      employeeId: employee.employeeId,
      employeeName: employee.employeeName,
      employeeCode: employee.employeeCode,
      day,
      currentStatus,
      currentNote,
    });
    setEditStatus(currentStatus || 'PRESENT');
    setEditNote(currentNote);
  };

  const handleSaveCell = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCell) return;

    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(selectedCell.day).padStart(2, '0')}`;
    const payload: RecordAttendancePayload = {
      attendanceStatus: editStatus,
      note: editNote.trim() || null,
    };

    try {
      setSavingCell(true);
      await employeeService.recordAttendance(selectedCell.employeeId, dateStr, payload);
      showToast(
        `Đã ghi nhận công ngày ${selectedCell.day}/${month} cho ${selectedCell.employeeName}`,
        'success'
      );
      setSelectedCell(null);
      fetchData();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể cập nhật chấm công'), 'error');
    } finally {
      setSavingCell(false);
    }
  };

  const getStatusBadge = (status?: AttendanceStatus) => {
    if (!status) {
      return (
        <span className="text-stone-300 font-mono text-xs select-none hover:text-stone-500">
          -
        </span>
      );
    }
    switch (status) {
      case 'PRESENT':
        return (
          <span
            title="Đủ ngày (1.0 công)"
            className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 font-bold text-[11px] shadow-2xs hover:scale-110 transition-transform"
          >
            P
          </span>
        );
      case 'HALF_DAY':
        return (
          <span
            title="Nửa ngày (0.5 công)"
            className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-amber-100 text-amber-800 font-bold text-[11px] shadow-2xs hover:scale-110 transition-transform"
          >
            H
          </span>
        );
      case 'ABSENT':
        return (
          <span
            title="Vắng mặt (0.0 công)"
            className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-rose-100 text-rose-800 font-bold text-[11px] shadow-2xs hover:scale-110 transition-transform"
          >
            A
          </span>
        );
    }
  };

  return (
    <div className="w-full max-w-[1720px] mx-auto space-y-6 animate-fade-up-1">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900 flex items-center gap-2.5">
            <CalendarCheck className="h-7 w-7 text-amber-700" />
            Bảng chấm công hàng ngày
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Ghi nhận ngày công làm việc thực tế cho toàn bộ nhân sự (Đủ công 1.0, Nửa ngày 0.5, Nghỉ 0.0).
          </p>
        </div>

        {/* Month Selector */}
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrevMonth}
            className="p-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 transition-colors shadow-2xs cursor-pointer"
            title="Tháng trước"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-2 px-4 py-2 bg-white border border-stone-200 rounded-xl shadow-2xs font-bold text-stone-900 text-sm">
            <CalendarDays className="h-4 w-4 text-amber-700" />
            <span>
              Tháng {String(month).padStart(2, '0')} / {year}
            </span>
          </div>

          <button
            onClick={handleNextMonth}
            disabled={isCurrentOrFutureMonth}
            className="p-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 transition-colors shadow-2xs cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white"
            title={isCurrentOrFutureMonth ? 'Không thể xem tháng trong tương lai' : 'Tháng sau'}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Lock Alert if Finalized or Closed */}
      {isPeriodLocked && (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-900 shadow-2xs animate-fade-up-1">
          <Lock className="h-5 w-5 text-amber-800 shrink-0" />
          <div className="text-xs">
            <p className="font-bold text-sm">Kỳ tính lương Tháng {month}/{year} đã chốt sổ ({periodInfo?.status})</p>
            <p className="text-amber-800/80 mt-0.5">
              Dữ liệu chấm công của tháng này đã được khóa bất biến nhằm đảm bảo tính toàn vẹn số liệu tính lương.
            </p>
          </div>
        </div>
      )}

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4.5 border border-stone-200/80 shadow-2xs flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold text-xl shrink-0">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">Nhân sự chấm công</p>
            <p className="text-2xl font-extrabold text-stone-900 mt-0.5 tabular-nums">
              {summaryData?.totalEmployees ?? 0} <span className="text-xs font-normal text-stone-500">người</span>
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4.5 border border-stone-200/80 shadow-2xs flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-xl shrink-0">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">Tổng công thực tế</p>
            <p className="text-2xl font-extrabold text-emerald-700 mt-0.5 tabular-nums">
              {summaryData?.totalCompanyWorkUnits ?? 0} <span className="text-xs font-normal text-stone-500">công</span>
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4.5 border border-stone-200/80 shadow-2xs flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center font-bold text-xl shrink-0">
            <Percent className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">Tỷ lệ chuyên cần</p>
            <p className="text-2xl font-extrabold text-sky-700 mt-0.5 tabular-nums">
              {companyAttendanceRate}% <span className="text-xs font-normal text-stone-500">/ {elapsedDaysInSelectedMonth} ngày</span>
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4.5 border border-stone-200/80 shadow-2xs flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-xl bg-stone-100 text-stone-700 flex items-center justify-center font-bold text-xl shrink-0">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">Quy ước ký hiệu</p>
            <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px] font-semibold">
              <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 whitespace-nowrap">P = 1.0</span>
              <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 whitespace-nowrap">H = 0.5</span>
              <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 whitespace-nowrap">A = 0.0</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter & Bulk Action Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white rounded-2xl border border-stone-200/80 p-3.5 shadow-2xs">
        <div className="relative flex-1 max-w-sm">
          <Search className="h-4 w-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm theo tên, mã NV (vd: EMP-014) hoặc chức vụ..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-600/20 focus:border-amber-600"
          />
        </div>

        {isViewingCurrentMonth && !isPeriodLocked && (
          <button
            type="button"
            onClick={handleBulkMarkToday}
            disabled={bulkMarkingToday || loading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            {bulkMarkingToday ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserCheck className="h-4 w-4" />}
            Chấm đủ công hôm nay ({todayDay}/{todayMonth})
          </button>
        )}
      </div>

      {/* Attendance Matrix Grid */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center text-stone-500">
            <Loader2 className="h-8 w-8 animate-spin text-amber-700 mb-3" />
            <p className="text-sm font-medium">Đang tải bảng chấm công tháng {month}/{year}...</p>
          </div>
        ) : !summaryData || summaryData.employeeSummaries.length === 0 ? (
          <div className="py-20 text-center text-stone-500">
            <CalendarDays className="h-12 w-12 mx-auto text-stone-300 mb-3" />
            <p className="text-base font-semibold text-stone-700">Chưa có dữ liệu nhân viên nào trong tháng này</p>
            <p className="text-xs text-stone-400 mt-1">Vui lòng thêm nhân viên đang làm việc trong mục Hồ sơ nhân sự.</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-stone-50/90 text-stone-600 uppercase text-[10px] font-bold border-b border-stone-200 sticky top-0">
                <tr>
                  <th className="py-3 px-3 min-w-44 sticky left-0 bg-stone-50/95 z-10 shadow-r-xs">
                    Nhân viên & Chức vụ
                  </th>
                  {daysArray.map((day) => {
                    const dateObj = new Date(year, month - 1, day);
                    const isWeekend = dateObj.getDay() === 0; // Sunday
                    const isSat = dateObj.getDay() === 6;
                    const isToday =
                      day === todayDay && month === todayMonth && year === todayYear;
                    const futureDay = isFutureDay(day);
                    return (
                      <th
                        key={day}
                        className={`py-2 px-0.5 text-center min-w-6.5 border-l border-stone-100 ${
                          isToday
                            ? 'bg-amber-100 text-amber-900 font-extrabold'
                            : futureDay
                            ? 'bg-stone-100/70 text-stone-400'
                            : isWeekend
                            ? 'bg-rose-50/70 text-rose-700'
                            : isSat
                            ? 'bg-stone-100/50 text-stone-700'
                            : ''
                        }`}
                      >
                        <div>{day}</div>
                        <div className="text-[9px] font-normal lowercase">
                          {isWeekend ? 'CN' : `T${dateObj.getDay() + 1}`}
                        </div>
                      </th>
                    );
                  })}
                  <th className="py-3 px-3 text-right min-w-24 sticky right-0 z-10 bg-amber-50/95 text-amber-900 border-l border-amber-200 shadow-l-xs whitespace-nowrap">
                    Tổng công
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-stone-100">
                {paginatedEmployees.map((emp) => {
                  const empPct = elapsedDaysInSelectedMonth
                    ? Math.min(100, Math.round((emp.totalWorkUnits / elapsedDaysInSelectedMonth) * 100))
                    : 0;
                  return (
                  <tr key={emp.employeeId} className="hover:bg-amber-50/20 transition-colors">
                    <td className="py-2.5 px-3 sticky left-0 bg-white z-10 shadow-r-xs">
                      <div className="font-bold text-stone-900 truncate max-w-40">{emp.employeeName}</div>
                      <div className="flex items-center gap-1.5 text-[10px] text-stone-500 mt-0.5">
                        <span className="font-mono bg-stone-100 px-1.5 py-0.5 rounded whitespace-nowrap shrink-0">{emp.employeeCode}</span>
                        <span>•</span>
                        <span className="truncate max-w-24">{emp.position}</span>
                      </div>
                    </td>

                    {daysArray.map((day) => {
                      const status = emp.dailyRecords?.[day]?.attendanceStatus || emp.dailyStatusMap?.[day];
                      const isToday =
                        day === todayDay && month === todayMonth && year === todayYear;
                      const futureDay = isFutureDay(day);
                      return (
                        <td
                          key={day}
                          onClick={() => openCellEdit(emp, day)}
                          title={futureDay ? 'Chưa đến ngày làm việc' : undefined}
                          className={`py-1.5 px-0.5 text-center border-l border-stone-100 transition-colors ${
                            futureDay
                              ? 'bg-stone-100/70 text-stone-300 cursor-not-allowed'
                              : isToday
                              ? 'bg-amber-50/40 cursor-pointer hover:bg-amber-100/40'
                              : 'cursor-pointer hover:bg-amber-100/40'
                          }`}
                        >
                          {futureDay ? <span className="text-stone-300 text-[10px] select-none">•</span> : getStatusBadge(status)}
                        </td>
                      );
                    })}

                    <td className="py-2.5 px-3 text-right font-extrabold text-stone-900 sticky right-0 z-10 bg-amber-50/95 border-l border-amber-200 shadow-l-xs whitespace-nowrap">
                      <span className="inline-block px-2 py-0.5 rounded-lg bg-amber-100/90 text-amber-900 tabular-nums">
                        {emp.totalWorkUnits}
                      </span>
                      <span className="ml-1.5 text-[10px] font-semibold text-stone-500 tabular-nums">
                        ({empPct}%)
                      </span>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

            {summaryData.employeeSummaries.length > 0 && (
              <div className="p-4 border-t border-stone-100">
                <Pagination
                  currentPage={currentPage}
                  totalItems={totalItems}
                  pageSize={pageSize}
                  onPageChange={setCurrentPage}
                  onPageSizeChange={setPageSize}
                  pageSizeOptions={[10, 20, 50]}
                  itemLabel="nhân viên chấm công"
                />
              </div>
            )}
          </>
        )}
      </div>

      {/* Edit Single Day Cell Modal */}
      {selectedCell &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-stone-950/60 backdrop-blur-xs animate-fade-in">
            <div className="relative bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-stone-200/90 animate-fade-up-1 my-auto">
              <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                <div>
                  <h3 className="font-bold text-stone-900">
                    Chấm công ngày <span className="tabular-nums">{selectedCell.day}/{month}/{year}</span>
                  </h3>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {selectedCell.employeeName} ({selectedCell.employeeCode})
                  </p>
                </div>
                <button
                  onClick={() => setSelectedCell(null)}
                  className="p-1 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSaveCell} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-2">Trạng thái công</label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setEditStatus('PRESENT')}
                      className={`py-2 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex flex-col items-center gap-1 ${
                        editStatus === 'PRESENT'
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                          : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                      }`}
                    >
                      <span>Đủ ngày</span>
                      <span className="text-[10px] opacity-90 font-normal tabular-nums">1.0 công</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditStatus('HALF_DAY')}
                      className={`py-2 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex flex-col items-center gap-1 ${
                        editStatus === 'HALF_DAY'
                          ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                          : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                      }`}
                    >
                      <span>Nửa ngày</span>
                      <span className="text-[10px] opacity-90 font-normal tabular-nums">0.5 công</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditStatus('ABSENT')}
                      className={`py-2 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex flex-col items-center gap-1 ${
                        editStatus === 'ABSENT'
                          ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                          : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                      }`}
                    >
                      <span>Vắng mặt</span>
                      <span className="text-[10px] opacity-90 font-normal tabular-nums">0.0 công</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Ghi chú (Tùy chọn)</label>
                  <input
                    type="text"
                    value={editNote}
                    onChange={(e) => setEditNote(e.target.value)}
                    placeholder="Lý do đi trễ, xin nghỉ, làm thêm ca..."
                    className="w-full px-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-600/30 focus:border-amber-600"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-100">
                  <button
                    type="button"
                    onClick={() => setSelectedCell(null)}
                    className="px-3.5 py-1.5 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-xl transition-colors cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={savingCell}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-amber-700 hover:bg-amber-800 rounded-xl transition-colors shadow-xs cursor-pointer disabled:opacity-60"
                  >
                    {savingCell && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Lưu chấm công
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
