import { useMemo, useState } from 'react';
import {
  Search,
  RefreshCw,
  Download,
  ExternalLink,
  AlertCircle,
  FileSpreadsheet,
} from 'lucide-react';
import type { ConnectedSheetInfo, SavedEnquiryRow } from '../types';
import { SHEET_HEADERS } from '../lib/googleSheets';

interface EnquiriesTableProps {
  rows: SavedEnquiryRow[];
  isLoading: boolean;
  error: string | null;
  connectedSheet: ConnectedSheetInfo | null;
  onRefresh: () => void;
}

function escapeCsvCell(value: string): string {
  const safe = value ?? '';
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function EnquiriesTable({
  rows,
  isLoading,
  error,
  connectedSheet,
  onRefresh,
}: EnquiriesTableProps) {
  const [search, setSearch] = useState('');

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.studentName.toLowerCase().includes(q) ||
        r.fatherName.toLowerCase().includes(q) ||
        r.motherName.toLowerCase().includes(q) ||
        r.enquiryForClass.toLowerCase().includes(q) ||
        r.fatherMobile.toLowerCase().includes(q) ||
        r.fatherWhatsApp.toLowerCase().includes(q)
    );
  }, [rows, search]);

  const handleDownloadCsv = () => {
    const csvRows = [
      SHEET_HEADERS.map(escapeCsvCell).join(','),
      ...rows
        .slice()
        .reverse()
        .map((r) =>
          [
            r.academicYear,
            r.submissionDate,
            r.submissionTime,
            r.studentName,
            r.gender,
            r.enquiryForClass,
            r.dateOfBirth,
            r.fatherName,
            r.fatherOccupation,
            r.fatherMobile,
            r.fatherWhatsApp,
            r.motherName,
            r.address,
            r.currentSchool,
          ]
            .map(escapeCsvCell)
            .join(',')
        ),
    ];

    const blob = new Blob(['\uFEFF' + csvRows.join('\r\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'RKBIS_Enquiries_2027-28.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-[1160px] bg-[#F5F3EE] border border-[#D4CFC4] shadow-[0_14px_40px_-16px_rgba(28,26,23,0.16)] rounded-md overflow-hidden">
      {/* Header Toolbar */}
      <div className="px-6 py-5 border-b border-[#D4CFC4] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1C1A17]">
            Saved Enquiries ({rows.length})
          </h2>
          <p className="text-xs text-[#5C574F] mt-0.5">
            Live records synced from{' '}
            <span className="font-semibold text-[#1C1A17]">
              {connectedSheet?.title || 'Google Sheets'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-[#6B655C] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student, parent, class..."
              className="pl-9 pr-3 py-2 text-sm bg-white border border-[#C5BFB3] rounded-md w-60 focus:outline-none focus:border-[#1C1A17]"
            />
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#8E877B] text-[#1C1A17] text-xs font-semibold rounded-md hover:bg-[#EAE6DC] disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={rows.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1C1A17] text-[#F5F3EE] text-xs font-semibold rounded-md hover:bg-[#33302B] disabled:opacity-40 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Excel CSV</span>
          </button>

          {connectedSheet?.spreadsheetUrl && (
            <a
              href={connectedSheet.spreadsheetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#14532D] text-[#14532D] text-xs font-semibold rounded-md hover:bg-[#14532D]/10 whitespace-nowrap"
            >
              <span>Open Sheet</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>

      {error && (
        <div className="m-6 p-4 rounded-md bg-[#FEF2F2] border border-[#991B1B]/30 text-sm text-[#7F1D1D] flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {isLoading ? (
        <div className="p-6 space-y-3">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-11 bg-[#EAE6DC] rounded animate-pulse"
            />
          ))}
        </div>
      ) : filteredRows.length === 0 ? (
        <div className="py-16 px-6 text-center text-[#5C574F]">
          <FileSpreadsheet className="w-10 h-10 mx-auto text-[#8E877B] mb-3" />
          <p className="text-base font-semibold text-[#1C1A17]">
            {rows.length === 0
              ? 'No enquiries recorded yet'
              : 'No enquiries match your search'}
          </p>
          <p className="text-xs mt-1">
            {rows.length === 0
              ? 'Submit your first enquiry form and it will appear here and in your Google Sheet.'
              : 'Try searching by a different student name, parent name, or class.'}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#D4CFC4] bg-[#EAE6DC] text-xs font-bold uppercase tracking-wider text-[#4A463F]">
                <th className="py-3 px-4 whitespace-nowrap">Date &amp; Time</th>
                <th className="py-3 px-4 whitespace-nowrap">Student Name</th>
                <th className="py-3 px-4 whitespace-nowrap">Class</th>
                <th className="py-3 px-4 whitespace-nowrap">Gender</th>
                <th className="py-3 px-4 whitespace-nowrap">Father&apos;s Name</th>
                <th className="py-3 px-4 whitespace-nowrap">Mobile / WhatsApp</th>
                <th className="py-3 px-4 whitespace-nowrap">Mother&apos;s Name</th>
                <th className="py-3 px-4 whitespace-nowrap">Current School</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DFD5] bg-[#FAF8F4]">
              {filteredRows.map((row) => (
                <tr key={row.rowIndex} className="hover:bg-[#F1EEE7] transition-colors">
                  <td className="py-3 px-4 whitespace-nowrap tabular-nums text-xs text-[#4A463F]">
                    <div>{row.submissionDate || '—'}</div>
                    <div className="text-[#6B655C]">{row.submissionTime}</div>
                  </td>
                  <td className="py-3 px-4 font-semibold text-[#1C1A17] whitespace-nowrap">
                    {row.studentName}
                    {row.dateOfBirth && (
                      <div className="text-xs font-normal text-[#5C574F] tabular-nums">
                        DOB: {row.dateOfBirth}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 font-semibold text-[#1C1A17] whitespace-nowrap">
                    {row.enquiryForClass}
                  </td>
                  <td className="py-3 px-4 text-xs text-[#4A463F] whitespace-nowrap">
                    {row.gender || '—'}
                  </td>
                  <td className="py-3 px-4 text-[#1C1A17] whitespace-nowrap">
                    <div>{row.fatherName}</div>
                    {row.fatherOccupation && (
                      <div className="text-xs text-[#5C574F]">{row.fatherOccupation}</div>
                    )}
                  </td>
                  <td className="py-3 px-4 tabular-nums text-xs text-[#1C1A17] whitespace-nowrap">
                    <div>{row.fatherMobile || '—'}</div>
                    {row.fatherWhatsApp && row.fatherWhatsApp !== row.fatherMobile && (
                      <div className="text-[#14532D]">WA: {row.fatherWhatsApp}</div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-[#1C1A17] whitespace-nowrap">
                    {row.motherName}
                  </td>
                  <td className="py-3 px-4 text-xs text-[#4A463F] max-w-[220px] truncate">
                    {row.currentSchool || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
