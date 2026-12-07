import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Download, Search, ChevronLeft, ChevronRight, Filter, RefreshCw } from "lucide-react";
import PageLayout from "../../layout/PageLayout";
import api from "../../../services/api";
import { SkeletonTableRow } from "../../shared/Skeleton";
import DateRangePicker from "../../shared/DateRangePicker";
import {
  analysisBodyCellClass,
  analysisBodyClass,
  analysisGroupedHeaderCellClass,
  analysisHeaderCellClass,
  analysisHeaderRowClass,
  analysisSubHeaderCellClass,
  analysisSubHeaderRowClass,
  analysisTableClass,
  analysisTableHeadClass,
  analysisTableScrollClass,
  analysisTableShellClass,
  analysisRowClass,
  getStripedRowStyle,
} from "../shared/tableStyles";

const StatusBadge = ({ status }) => {
  if (!status || status === "-") return <span className="text-gray-500">-</span>;
  const s = status.toLowerCase();
  let color = "bg-gray-500/20 text-gray-400 border-gray-500/30";
  let displayStatus = status;

  if (s === "aktif" || s === "start" || s === "terbuka" || s === "on" || s === "working") {
    color = "bg-emerald-500/20 text-emerald-400 border-emerald-500/30";
    if (s === "aktif" || s === "on") displayStatus = "Working";
  } else if (s === "idle" || s === "passif" || s === "pasif" || s === "idling") {
    color = "bg-amber-500/20 text-amber-400 border-amber-500/30";
    if (s === "passif" || s === "pasif") displayStatus = "Idling";
  } else if (s === "mati" || s === "tertutup" || s === "off" || s === "parked" || s === "ya") {
    color = "bg-red-500/20 text-red-400 border-red-500/30";
    if (s === "mati" || s === "off") displayStatus = "Parked";
  } else if (s.includes("anomali")) {
    color = "bg-red-500/20 text-red-400 border-red-500/30";
  } else if (s === "normal") {
    color = "bg-emerald-500/20 text-emerald-400 border-emerald-500/30";
  }

  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-black uppercase ${color}`}>
      {displayStatus}
    </span>
  );
};

const TripStatusBadge = ({ status }) => {
  if (!status || status === "-") return <span className="text-gray-500">-</span>;

  const s = String(status).toLowerCase().trim();
  let color = "bg-gray-500/20 text-gray-400 border-gray-500/30";

  if (s.includes("on trip") || s === "ontrip" || s === "on_trip") {
    color = "bg-sky-500/20 text-sky-300 border-sky-400/35";
  } else if (s.includes("end trip") || s === "endtrip" || s === "end_trip") {
    color = "bg-[#74CD25]/20 text-[#9DE85B] border-[#74CD25]/40";
  }

  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-black uppercase tracking-wide ${color}`}>
      {status}
    </span>
  );
};

const extractClockTime = (value) => {
  if (value == null) return "";

  const normalized = String(value).trim();
  if (!normalized) return "";

  const isoMatch = normalized.match(/T(\d{2}:\d{2}:\d{2})/);
  if (isoMatch) return isoMatch[1];

  const plainTimeMatch = normalized.match(/\b(\d{2}:\d{2}:\d{2})\b/);
  if (plainTimeMatch) return plainTimeMatch[1];

  return normalized;
};

const formatDateTime = (value) => {
  if (value == null) return "-";

  const normalized = String(value).trim();
  if (!normalized || normalized === "-") return "-";

  const isoMatch = normalized.match(/^(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}:\d{2}:\d{2})/);
  if (isoMatch) {
    const [, year, month, day, time] = isoMatch;
    return `${day}/${month}/${year} ${time}`;
  }

  return normalized;
};

const formatTimeRange = (value) => {
  if (value == null) return "-";

  const normalized = String(value).trim();
  if (!normalized || normalized === "-") return "-";

  const parts = normalized.split(/\s+-\s+/);
  if (parts.length === 2) {
    return `${extractClockTime(parts[0])} - ${extractClockTime(parts[1])}`;
  }

  return extractClockTime(normalized);
};

export default function History() {
  const [dataLog, setDataLog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterAlat, setFilterAlat] = useState("all");
  const [filterMuatan, setFilterMuatan] = useState("all");
  const [filterOperator, setFilterOperator] = useState("all");
  const [filterEquipmentStatus, setFilterEquipmentStatus] = useState("all");
  const [filterDateRange, setFilterDateRange] = useState({ start: "", end: "" });
  const [currentPage, setCurrentPage] = useState(1);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const itemsPerPage = 10;

  const fetchData = useCallback(async (showSpinner = false) => {
    try {
      if (showSpinner) setLoading(true);
      setIsRefreshing(true);
      const res = await api.get("/datalog");
      if (res.data?.ok) {
        setDataLog(res.data.data);
      }
    } catch (error) {
      console.error("Error fetching datalog:", error);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData(true);
    const interval = setInterval(() => {
      fetchData(false);
    }, 5000);
    return () => clearInterval(interval);
  }, [fetchData]);



  const toSearchText = (value) => String(value ?? "").toLowerCase();
  const toFilterText = (value) => String(value ?? "").trim();

  const filterOptions = useMemo(() => {
    const getUnique = (arr) =>
      Array.from(new Set(arr.map((v) => toFilterText(v)).filter(Boolean))).sort((a, b) =>
        a.localeCompare(b, "id", { sensitivity: "base" })
      );

    return {
      alat: getUnique(dataLog.map((row) => row.idAlat)),
      muatan: getUnique(dataLog.map((row) => row.jenisMuatan)),
      operator: getUnique(dataLog.map((row) => row.namaOperator)),
      statusEquipment: ["Working", "Idling", "Parked"],
    };
  }, [dataLog]);

  const filteredData = useMemo(() => {
    const lower = search.toLowerCase();
    return dataLog.filter(
      (row) =>
        (search
          ? (
              toSearchText(row.idAlat).includes(lower) ||
              toSearchText(row.noPol).includes(lower) ||
              toSearchText(row.namaOperator).includes(lower) ||
              toSearchText(row.jenisAlat).includes(lower) ||
              toSearchText(row.jenisMuatan).includes(lower) ||
              toSearchText(row.trip).includes(lower)
            )
          : true) &&
        (filterAlat === "all" ? true : toFilterText(row.idAlat) === filterAlat) &&
        (filterMuatan === "all" ? true : toFilterText(row.jenisMuatan) === filterMuatan) &&
        (filterOperator === "all" ? true : toFilterText(row.namaOperator) === filterOperator) &&
        (filterEquipmentStatus === "all" ? true : 
          (filterEquipmentStatus === "Working" ? (toFilterText(row.statusAlat).toLowerCase() === "aktif" || toFilterText(row.statusAlat).toLowerCase() === "working") :
           filterEquipmentStatus === "Idling" ? (toFilterText(row.statusAlat).toLowerCase() === "idle" || toFilterText(row.statusAlat).toLowerCase() === "idling") :
           filterEquipmentStatus === "Parked" ? (toFilterText(row.statusAlat).toLowerCase() === "mati" || toFilterText(row.statusAlat).toLowerCase() === "parked") : true)
        ) &&
        (!filterDateRange.start ? true : new Date(toFilterText(row.waktu).split(' ')[0]).getTime() >= new Date(filterDateRange.start).getTime()) &&
        (!filterDateRange.end ? true : new Date(toFilterText(row.waktu).split(' ')[0]).getTime() <= new Date(filterDateRange.end).getTime())
    );
  }, [dataLog, search, filterAlat, filterMuatan, filterOperator, filterEquipmentStatus, filterDateRange]);

  const totalPages = Math.max(1, Math.ceil(filteredData.length / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedData = filteredData.slice(startIndex, startIndex + itemsPerPage);
  const visibleStart = filteredData.length === 0 ? 0 : startIndex + 1;
  const visibleEnd = Math.min(startIndex + itemsPerPage, filteredData.length);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, filterAlat, filterMuatan, filterOperator, filterEquipmentStatus, filterDateRange]);

  const handleExport = async () => {
    const XLSX = await import("xlsx");
    const excelData = filteredData.map((row, i) => ({
      NO: i + 1,
      WAKTU: formatDateTime(row.waktu),
      ID_ALAT: row.idAlat,
      NO_POL: row.noPol,
      "JENIS ALAT": row.jenisAlat,
      "MEREK ALAT": row.merekAlat,
      TRIP: row.trip,
      LATITUDE: row.latitude,
      LONGITUDE: row.longitude,
      "KECEPATAN KENDARAAN (KM/JAM)": row.kecepatan,
      "JENIS MUATAN": row.jenisMuatan,
      "VOLUME FUEL": row.volumeFuel,
      "KONSUMSI FUEL": row.konsumsiFuel,
      "ANOMALI STATUS FUEL": row.anomaliStatusFuel,
      "FUEL MASUK": row.fuelMasuk,
      "STATUS ALAT": row.statusAlat,
      START: extractClockTime(row.start),
      "RENTANG WAKTU AKTIF": formatTimeRange(row.rentangWaktuAktif),
      "DURASI AKTIF": row.durasiAktif,
      "RENTANG WAKTU PASSIF": formatTimeRange(row.rentangWaktuPassif),
      "DURASI PASSIF": row.durasiPassif,
      MATI: extractClockTime(row.mati),
      "NAMA OPERATOR": row.namaOperator,
      "ID OPERATOR": row.idOperator,
      "STATUS TRIP": row.statusTrip,
    }));

    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(excelData);
    XLSX.utils.book_append_sheet(workbook, worksheet, "Data Log");
    XLSX.writeFile(workbook, `DataLog_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  return (
    <PageLayout noScroll={true} className="flex flex-col gap-4 p-4 lg:p-6">

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl border border-white/5 bg-[#343538] shadow-2xl">
        <div className="shrink-0 border-b border-white/5 px-4 py-4 lg:px-5">
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-[auto_minmax(320px,1fr)_auto] xl:items-center">
            <div className="rounded-xl border border-white/10 bg-[#2d2e32] px-3 py-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.13em] text-gray-500">Data Tersaring</p>
              <p className="text-sm font-black text-white">{filteredData.length} baris</p>
            </div>

            <div className="space-y-2">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                <input
                  type="text"
                  placeholder="Cari alat, nopol, operator, muatan..."
                  className="w-full rounded-xl border border-white/10 bg-[#2d2e32] py-2.5 pl-11 pr-4 text-sm text-white transition-all focus:border-[#74CD25] focus:outline-none"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-5">
                <select
                  value={filterAlat}
                  onChange={(e) => setFilterAlat(e.target.value)}
                  className="rounded-lg border border-white/10 bg-[#2d2e32] px-3 py-2 text-xs font-semibold text-white focus:border-[#74CD25] focus:outline-none"
                >
                  <option value="all">Semua Alat</option>
                  {filterOptions.alat.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
                <select
                  value={filterMuatan}
                  onChange={(e) => setFilterMuatan(e.target.value)}
                  className="rounded-lg border border-white/10 bg-[#2d2e32] px-3 py-2 text-xs font-semibold text-white focus:border-[#74CD25] focus:outline-none"
                >
                  <option value="all">Semua Muatan</option>
                  {filterOptions.muatan.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
                <select
                  value={filterOperator}
                  onChange={(e) => setFilterOperator(e.target.value)}
                  className="rounded-lg border border-white/10 bg-[#2d2e32] px-3 py-2 text-xs font-semibold text-white focus:border-[#74CD25] focus:outline-none"
                >
                  <option value="all">Semua Operator</option>
                  {filterOptions.operator.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
                <select
                  value={filterEquipmentStatus}
                  onChange={(e) => setFilterEquipmentStatus(e.target.value)}
                  className="rounded-lg border border-white/10 bg-[#2d2e32] px-3 py-2 text-xs font-semibold text-white focus:border-[#74CD25] focus:outline-none"
                >
                  <option value="all">Semua Status Equipment</option>
                  {filterOptions.statusEquipment.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
                <div className="w-full">
                  <DateRangePicker 
                    value={filterDateRange}
                    onChange={setFilterDateRange}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => fetchData(true)}
                disabled={isRefreshing}
                className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#4a4b4d] px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-[#5a5b5d] disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-pulse" : ""}`} />
                Refresh
              </button>
              <button
                onClick={handleExport}
                className="inline-flex items-center gap-2 rounded-xl bg-[#74CD25] px-5 py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:bg-[#68b920]"
              >
                <Download className="h-4 w-4" />
                Export
              </button>
            </div>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col px-4 py-4 lg:px-5">
          <div className={`${analysisTableShellClass} flex min-h-0 flex-1 flex-col`}>
            <div className={`${analysisTableScrollClass} flex-1`}>
              <table
                className={`${analysisTableClass} table-auto text-sm`}
                style={{ minWidth: "2820px", borderCollapse: "separate", borderSpacing: 0 }}
              >
                <thead className={analysisTableHeadClass}>
                  <tr className={analysisHeaderRowClass}>
                    <th rowSpan="2" className={`${analysisHeaderCellClass} w-14 whitespace-nowrap text-center`}>NO</th>
                    <th rowSpan="2" className={`${analysisHeaderCellClass} min-w-[170px] whitespace-nowrap text-left`}>WAKTU</th>
                    <th rowSpan="2" className={`${analysisHeaderCellClass} min-w-[90px] whitespace-nowrap text-left`}>ID_ALAT</th>
                    <th rowSpan="2" className={`${analysisHeaderCellClass} min-w-[110px] whitespace-nowrap text-left`}>NO_POL</th>
                    <th rowSpan="2" className={`${analysisHeaderCellClass} min-w-[120px] whitespace-nowrap text-left`}>JENIS ALAT</th>
                    <th rowSpan="2" className={`${analysisHeaderCellClass} min-w-[120px] whitespace-nowrap text-left`}>MEREK ALAT</th>
                    <th rowSpan="2" className={`${analysisHeaderCellClass} min-w-[70px] whitespace-nowrap text-left`}>TRIP</th>
                    <th colSpan="3" className={analysisGroupedHeaderCellClass}>DATA GPS</th>
                    <th rowSpan="2" className={`${analysisHeaderCellClass} min-w-[130px] whitespace-nowrap text-left`}>JENIS MUATAN</th>
                    <th colSpan="4" className={analysisGroupedHeaderCellClass}>DATA SENSOR FUEL</th>
                    <th rowSpan="2" className={`${analysisHeaderCellClass} min-w-[120px] whitespace-nowrap text-center`}>STATUS ALAT</th>
                    <th colSpan="6" className={analysisGroupedHeaderCellClass}>DETAIL STATUS ALAT</th>
                    <th rowSpan="2" className={`${analysisHeaderCellClass} min-w-[160px] whitespace-nowrap text-left`}>NAMA OPERATOR</th>
                    <th rowSpan="2" className={`${analysisHeaderCellClass} min-w-[150px] whitespace-nowrap text-left`}>ID OPERATOR</th>
                    <th rowSpan="2" className={`${analysisHeaderCellClass} min-w-[120px] whitespace-nowrap text-center`}>STATUS TRIP</th>
                  </tr>
                  <tr className={analysisSubHeaderRowClass}>
                    <th className={`${analysisSubHeaderCellClass} min-w-[130px] whitespace-nowrap text-center`}>LATITUDE</th>
                    <th className={`${analysisSubHeaderCellClass} min-w-[130px] whitespace-nowrap text-center`}>LONGITUDE</th>
                    <th className={`${analysisSubHeaderCellClass} min-w-[130px] whitespace-nowrap text-center`}>KECEPATAN KENDARAAN (KM/JAM)</th>
                    <th className={`${analysisSubHeaderCellClass} min-w-[90px] whitespace-nowrap text-center`}>VOLUME FUEL</th>
                    <th className={`${analysisSubHeaderCellClass} min-w-[90px] whitespace-nowrap text-center`}>KONSUMSI FUEL</th>
                    <th className={`${analysisSubHeaderCellClass} min-w-[130px] whitespace-nowrap text-center`}>ANOMALI STATUS FUEL</th>
                    <th className={`${analysisSubHeaderCellClass} min-w-[90px] whitespace-nowrap text-center`}>FUEL MASUK</th>
                    <th className={`${analysisSubHeaderCellClass} min-w-[120px] whitespace-nowrap text-center`}>START</th>
                    <th className={`${analysisSubHeaderCellClass} min-w-[130px] whitespace-nowrap text-center`}>RENTANG WAKTU AKTIF</th>
                    <th className={`${analysisSubHeaderCellClass} min-w-[95px] whitespace-nowrap text-center`}>DURASI AKTIF</th>
                    <th className={`${analysisSubHeaderCellClass} min-w-[130px] whitespace-nowrap text-center`}>RENTANG WAKTU PASSIF</th>
                    <th className={`${analysisSubHeaderCellClass} min-w-[95px] whitespace-nowrap text-center`}>DURASI PASSIF</th>
                    <th className={`${analysisSubHeaderCellClass} min-w-[120px] whitespace-nowrap text-center`}>MATI</th>
                  </tr>
                </thead>
                <tbody className={analysisBodyClass}>
                  {loading ? (
                    Array.from({ length: 10 }).map((_, i) => (
                      <tr key={i} className="group border-b border-white/5 bg-[#25282d]/50 hover:bg-[#2c3238]/80 transition-all">
                        <td colSpan={25} className="p-0">
                          <SkeletonTableRow columns={25} />
                        </td>
                      </tr>
                    ))
                  ) : paginatedData.length > 0 ? (
                    paginatedData.map((row, idx) => (
                      <tr
                        key={row.id || `${row.idAlat || "alat"}-${row.waktu || idx}-${idx}`}
                        className={analysisRowClass}
                        style={getStripedRowStyle(idx)}
                      >
                        <td className={`${analysisBodyCellClass} text-center`}>{startIndex + idx + 1}</td>
                        <td className={`${analysisBodyCellClass} font-mono`}>{formatDateTime(row.waktu)}</td>
                        <td className={`${analysisBodyCellClass} font-medium text-white`}>{row.idAlat || "-"}</td>
                        <td className={analysisBodyCellClass}>{row.noPol || "-"}</td>
                        <td className={analysisBodyCellClass}>{row.jenisAlat || "-"}</td>
                        <td className={analysisBodyCellClass}>{row.merekAlat || "-"}</td>
                        <td className={`${analysisBodyCellClass} font-medium text-white`}>{row.trip || "-"}</td>
                        <td className={`${analysisBodyCellClass} font-mono`}>{row.latitude || "-"}</td>
                        <td className={`${analysisBodyCellClass} font-mono`}>{row.longitude || "-"}</td>
                        <td className={`${analysisBodyCellClass} text-center`}>{row.kecepatan || "-"}</td>
                        <td className={`${analysisBodyCellClass} font-medium text-white`}>{row.jenisMuatan || "-"}</td>
                        <td className={`${analysisBodyCellClass} text-center font-mono`}>{row.volumeFuel || "-"}</td>
                        <td className={`${analysisBodyCellClass} text-center font-mono`}>{row.konsumsiFuel || "-"}</td>
                        <td className={`${analysisBodyCellClass} text-center`}><StatusBadge status={row.anomaliStatusFuel} /></td>
                        <td className={`${analysisBodyCellClass} text-center font-mono`}>{row.fuelMasuk || "-"}</td>
                        <td className={`${analysisBodyCellClass} text-center`}><StatusBadge status={row.statusAlat} /></td>
                        <td className={`${analysisBodyCellClass} font-mono`}>{extractClockTime(row.start) || "-"}</td>
                        <td className={`${analysisBodyCellClass} font-mono`}>{formatTimeRange(row.rentangWaktuAktif)}</td>
                        <td className={analysisBodyCellClass}>{row.durasiAktif || "-"}</td>
                        <td className={`${analysisBodyCellClass} font-mono`}>{formatTimeRange(row.rentangWaktuPassif)}</td>
                        <td className={analysisBodyCellClass}>{row.durasiPassif || "-"}</td>
                        <td className={`${analysisBodyCellClass} font-mono`}>{extractClockTime(row.mati) || "-"}</td>
                        <td className={`${analysisBodyCellClass} text-white`}>{row.namaOperator || "-"}</td>
                        <td className={analysisBodyCellClass}>{row.idOperator || "-"}</td>
                        <td className={`${analysisBodyCellClass} text-center`}><TripStatusBadge status={row.statusTrip} /></td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="25" className="px-4 py-12 text-center">
                        <div className="flex flex-col items-center gap-2">
                          <Filter className="h-12 w-12 text-gray-600" />
                          <p className="text-lg text-gray-400">Tidak ada data ditemukan</p>
                          <p className="text-sm text-gray-500">Coba ubah kata kunci pencarian</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {totalPages > 1 && (
          <div className="shrink-0 border-t border-white/5 px-4 py-3.5 lg:px-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">
                Menampilkan <span className="font-semibold text-white">{visibleStart}</span> - <span className="font-semibold text-white">{visibleEnd}</span> dari <span className="font-semibold text-white">{filteredData.length}</span> data
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="rounded-lg border border-[#4a4b4d] bg-[#2d2e32] p-2 text-white hover:bg-[#3d3e42] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum = currentPage > 3 ? currentPage - 2 + i : i + 1;
                    if (totalPages > 5 && currentPage > totalPages - 2) pageNum = totalPages - 4 + i;
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setCurrentPage(pageNum)}
                        className={`h-9 w-9 rounded-lg text-sm font-medium ${
                          currentPage === pageNum
                            ? "bg-[#74CD25] text-white"
                            : "border border-[#4a4b4d] bg-[#2d2e32] text-gray-400 hover:bg-[#3d3e42] hover:text-white"
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>
                <button
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="rounded-lg border border-[#4a4b4d] bg-[#2d2e32] p-2 text-white hover:bg-[#3d3e42] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </PageLayout>
  );
}
