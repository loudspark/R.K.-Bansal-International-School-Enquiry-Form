import React, { useEffect, useState } from 'react';
import {
  MapPin,
  Phone,
  Globe,
  Check,
  AlertCircle,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { SchoolCrest } from './SchoolCrest';
import type {
  EnquiryFormValues,
  EnquirySubmissionPayload,
} from '../types';

interface EnquiryFormPaperProps {
  hasConnectedSheet: boolean;
  isSubmitting: boolean;
  submitError: string | null;
  needsReconnect: boolean;
  onReconnect: () => void;
  onSubmit: (payload: EnquirySubmissionPayload) => Promise<boolean>;
}

const INITIAL_VALUES: EnquiryFormValues = {
  academicYear: '2027-28',
  studentName: '',
  gender: '',
  enquiryForClass: '',
  dateOfBirth: '',
  fatherName: '',
  fatherOccupation: '',
  fatherMobile: '',
  fatherWhatsApp: '',
  motherName: '',
  address: '',
  currentSchool: '',
};

const CLASS_SUGGESTIONS = [
  'PLAY GROUP',
  'NURSERY',
  'LKG',
  'UKG',
  'CLASS I',
  'CLASS II',
  'CLASS III',
  'CLASS IV',
  'CLASS V',
  'CLASS VI',
  'CLASS VII',
  'CLASS VIII',
  'CLASS IX',
  'CLASS X',
  'CLASS XI',
  'CLASS XII',
];

function formatDateAndTime(date: Date): { dateStr: string; timeStr: string } {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();

  const hours24 = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const ampm = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = String(hours24 % 12 || 12).padStart(2, '0');

  return {
    dateStr: `${day}/${month}/${year}`,
    timeStr: `${hours12}:${minutes} ${ampm}`,
  };
}

function formatDobForSheet(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function EnquiryFormPaper({
  hasConnectedSheet,
  isSubmitting,
  submitError,
  needsReconnect,
  onReconnect,
  onSubmit,
}: EnquiryFormPaperProps) {
  const [values, setValues] = useState<EnquiryFormValues>(INITIAL_VALUES);
  const [now, setNow] = useState<Date>(() => new Date());
  const [errors, setErrors] = useState<Partial<Record<keyof EnquiryFormValues, string>>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 15000);
    return () => window.clearInterval(timer);
  }, []);

  const { dateStr, timeStr } = formatDateAndTime(now);

  const handleUppercaseChange =
    (field: keyof EnquiryFormValues) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const nextVal = e.target.value.toUpperCase();
      setValues((prev) => ({ ...prev, [field]: nextVal }));
      if (errors[field]) {
        setErrors((prev) => ({ ...prev, [field]: undefined }));
      }
    };

  const handlePhoneChange =
    (field: 'fatherMobile' | 'fatherWhatsApp') =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const cleaned = e.target.value.replace(/[^\d+\-\s]/g, '').slice(0, 16);
      setValues((prev) => ({ ...prev, [field]: cleaned }));
      if (errors[field]) {
        setErrors((prev) => ({ ...prev, [field]: undefined }));
      }
    };

  const validate = (): boolean => {
    const nextErrors: Partial<Record<keyof EnquiryFormValues, string>> = {};

    if (!values.studentName.trim()) {
      nextErrors.studentName = 'Student Name is required';
    }
    if (!values.enquiryForClass.trim()) {
      nextErrors.enquiryForClass = 'Enquiry for class is required';
    }
    if (!values.fatherName.trim()) {
      nextErrors.fatherName = "Father's/Guardian's Name is required";
    }
    if (!values.motherName.trim()) {
      nextErrors.motherName = "Mother's/Guardian's Name is required";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const submitMoment = new Date();
    const { dateStr: exactDate, timeStr: exactTime } = formatDateAndTime(submitMoment);

    const payload: EnquirySubmissionPayload = {
      ...values,
      academicYear: '2027-28',
      studentName: values.studentName.trim().toUpperCase(),
      enquiryForClass: values.enquiryForClass.trim().toUpperCase(),
      dateOfBirth: formatDobForSheet(values.dateOfBirth),
      fatherName: values.fatherName.trim().toUpperCase(),
      fatherOccupation: values.fatherOccupation.trim().toUpperCase(),
      fatherMobile: values.fatherMobile.trim(),
      fatherWhatsApp: values.fatherWhatsApp.trim(),
      motherName: values.motherName.trim().toUpperCase(),
      address: values.address.replace(/\s*\n\s*/g, ', ').trim().toUpperCase(),
      currentSchool: values.currentSchool.trim().toUpperCase(),
      submissionDate: exactDate,
      submissionTime: exactTime,
    };

    const ok = await onSubmit(payload);
    if (ok) {
      setIsSubmitted(true);
    }
  };

  const handleReset = () => {
    setValues(INITIAL_VALUES);
    setErrors({});
    setIsSubmitted(false);
    setNow(new Date());
  };

  if (isSubmitted) {
    return (
      <div className="print-sheet mx-auto max-w-[920px] bg-[#F5F3EE] border border-[#D4CFC4] shadow-[0_14px_40px_-16px_rgba(28,26,23,0.18)] px-6 sm:px-14 py-12 sm:py-16">
        <div className="flex flex-col items-center text-center max-w-xl mx-auto">
          <SchoolCrest className="w-20 h-[88px] mb-5" />

          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#5C574F]">
            R.K. Bansal International School
          </p>

          <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1C1A17] text-balance">
            Welcome to R.K. Bansal International School
          </h2>

          <p className="font-serif italic font-semibold text-2xl text-[#2A2825] mt-1">
            An Ocean of Knowledge
          </p>

          <div className="w-20 border-t-[2px] border-[#1C1A17] my-6" />

          <p className="text-[15px] sm:text-base text-[#36332E] leading-relaxed">
            Thank you for submitting your admission enquiry. We warmly welcome your
            family and look forward to guiding your child&apos;s journey of learning
            and growth with us for the 2027-28 academic year. Our admissions team will
            get in touch with you shortly.
          </p>

          <div className="mt-8">
            <button
              type="button"
              onClick={handleReset}
              className="px-7 py-3 bg-[#1C1A17] text-[#F5F3EE] text-sm font-bold tracking-wide uppercase rounded-md hover:bg-[#33302B] transition-colors whitespace-nowrap cursor-pointer"
            >
              Fill Another Enquiry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleFormSubmit}
      noValidate
      className="print-sheet mx-auto max-w-[920px] bg-[#F5F3EE] border border-[#D4CFC4] shadow-[0_14px_40px_-16px_rgba(28,26,23,0.18)] px-5 sm:px-10 md:px-12 py-7 sm:py-9 text-[#1C1A17]"
    >
      {/* Top School Header: Left Crest + School Name, Right Campus & Contact */}
      <header className="flex flex-col md:flex-row md:items-start md:justify-between gap-6 pb-4">
        {/* Top Left: Crest + School Title + Script Tagline */}
        <div className="flex items-start gap-3.5 sm:gap-4">
          <SchoolCrest className="w-16 h-[72px] sm:w-[74px] sm:h-[82px] shrink-0 mt-0.5" />
          <div className="leading-none">
            <h1 className="text-[24px] sm:text-[31px] font-extrabold tracking-[-0.015em] text-[#1C1A17] leading-[1.02]">
              R.K.BANSAL
              <span className="block text-[18px] sm:text-[23px] font-extrabold tracking-[0.02em] mt-0.5">
                INTERNATIONAL
              </span>
              <span className="block text-[18px] sm:text-[23px] font-extrabold tracking-[0.02em] mt-0.5">
                SCHOOL
              </span>
            </h1>
            <p className="font-serif italic font-semibold text-[21px] sm:text-[25px] text-[#22201D] mt-1 tracking-tight leading-tight">
              An Ocean of Knowledge
            </p>
          </div>
        </div>

        {/* Top Right: Campus, City Office, Phone, Website */}
        <div className="text-[12.5px] sm:text-[13px] leading-[1.4] text-[#1C1A17] space-y-1.5 md:max-w-[330px] pt-0.5">
          <div className="flex items-start gap-2">
            <MapPin className="w-4 h-4 shrink-0 mt-0.5 fill-[#1C1A17] text-[#F5F3EE]" />
            <div>
              <span className="font-semibold">Campus:</span> Near Mangalnath Temple,
              <br />
              Kamed, Nagda-Unhel Bypass, Ujjain
            </div>
          </div>
          <div className="flex items-start gap-2">
            <MapPin className="w-4 h-4 shrink-0 mt-0.5 fill-[#1C1A17] text-[#F5F3EE]" />
            <div>
              <span className="font-semibold">City Off. :</span> 65, Dushera Maidan,
              <br />
              Opp. Raymond Showroom, Ujjain
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Phone className="w-4 h-4 shrink-0 fill-[#1C1A17] text-[#1C1A17]" />
            <span className="text-[16px] font-bold tracking-wide tabular-nums">
              9575529777
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 shrink-0 text-[#1C1A17]" />
            <span className="font-medium break-all">
              www.rkbansalinternationalschool.com
            </span>
          </div>
        </div>
      </header>

      {/* Heavy Divider + Centered ENQUIRY FORM Tab */}
      <div className="relative border-t-[2.5px] border-[#1C1A17] flex justify-center mb-7">
        <div className="bg-[#1E1C19] text-[#F5F3EE] px-8 sm:px-11 py-1.5 rounded-b-xl shadow-sm">
          <h2 className="text-lg sm:text-[21px] font-bold tracking-[0.07em] uppercase leading-none">
            ENQUIRY FORM
          </h2>
        </div>
      </div>

      {/* Academic Year (Pre-filled 2027-28) & Auto Date & Time (Enquiry No. skipped as requested) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-12 mb-7">
        <div className="flex items-end gap-2.5">
          <label
            htmlFor="academicYear"
            className="text-[15px] font-medium text-[#1C1A17] whitespace-nowrap pb-0.5"
          >
            Academic Year
          </label>
          <input
            id="academicYear"
            type="text"
            value={values.academicYear}
            readOnly
            aria-readonly="true"
            className="w-full border-b border-[#2C2925] bg-transparent pb-0.5 px-1 text-[16px] font-bold tracking-wide text-[#1C1A17] tabular-nums focus:outline-none cursor-default"
          />
        </div>

        <div className="flex items-end gap-2.5">
          <span className="text-[15px] font-medium text-[#1C1A17] whitespace-nowrap pb-0.5">
            Date &amp; Time
          </span>
          <div
            aria-label="Automatic submission date and time"
            className="w-full border-b border-[#2C2925] pb-0.5 px-1 text-[15px] font-semibold text-[#1C1A17] tabular-nums"
          >
            {dateStr} <span className="text-[#6B655C] mx-1">·</span> {timeStr}
          </div>
        </div>
      </div>

      {/* USE CAPITAL LETTERS ONLY Notice */}
      <div className="text-center mb-6">
        <p className="text-base sm:text-[18px] font-extrabold tracking-[0.04em] text-[#1C1A17] uppercase">
          USE CAPITAL LETTERS ONLY
        </p>
      </div>

      {/* Form Error / Auth Notice Banner */}
      {(submitError || !hasConnectedSheet) && (
        <div
          role="alert"
          className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-[#991B1B]/30 bg-[#FEF2F2] text-[#7F1D1D] px-4 py-3 rounded-md text-sm"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {submitError ||
                'Submission storage is currently being prepared. Please wait a moment or ask school desk staff.'}
            </span>
          </div>
          {needsReconnect && (
            <button
              type="button"
              onClick={onReconnect}
              className="px-3.5 py-1.5 bg-[#7F1D1D] text-white text-xs font-semibold rounded hover:bg-[#991B1B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Reconnect
            </button>
          )}
        </div>
      )}

      {/* Main Form Fields */}
      <div className="space-y-5">
        {/* 1. Student Name (Compulsory) */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-end gap-1.5 sm:gap-3">
            <label
              htmlFor="studentName"
              className="text-[15px] font-medium text-[#1C1A17] whitespace-nowrap pb-0.5"
            >
              Student Name <span className="text-[#B91C1C] font-bold">*</span>
            </label>
            <input
              id="studentName"
              type="text"
              required
              autoComplete="off"
              value={values.studentName}
              onChange={handleUppercaseChange('studentName')}
              placeholder="ENTER STUDENT FULL NAME"
              className="w-full border-b border-[#2C2925] bg-transparent pb-0.5 px-1 text-[15px] font-semibold uppercase tracking-wide text-[#1C1A17] placeholder:text-[#9A9388] placeholder:font-normal placeholder:text-xs focus:outline-none focus:border-b-2 focus:border-[#1C1A17]"
            />
          </div>
          {errors.studentName && (
            <p className="mt-1 text-xs font-medium text-[#B91C1C]">{errors.studentName}</p>
          )}
        </div>

        {/* 2. Gender (Male / Female square radio boxes), Enquiry for class (Compulsory), Date of Birth */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-end">
          {/* Male / Female Radio Boxes */}
          <div className="lg:col-span-4 flex items-center gap-5 py-0.5">
            <label className="inline-flex items-center gap-2.5 cursor-pointer select-none group">
              <span className="text-[15px] font-medium text-[#1C1A17]">Male</span>
              <input
                type="radio"
                name="gender"
                value="MALE"
                checked={values.gender === 'MALE'}
                onChange={() => setValues((prev) => ({ ...prev, gender: 'MALE' }))}
                className="sr-only"
              />
              <span
                className={`w-7 h-7 border-[1.75px] border-[#1C1A17] flex items-center justify-center transition-colors group-focus-within:ring-2 group-focus-within:ring-[#1C1A17]/30 ${
                  values.gender === 'MALE' ? 'bg-[#1C1A17] text-[#F5F3EE]' : 'bg-transparent'
                }`}
              >
                {values.gender === 'MALE' && <Check className="w-4 h-4 stroke-[2.75]" />}
              </span>
            </label>

            <label className="inline-flex items-center gap-2.5 cursor-pointer select-none group">
              <span className="text-[15px] font-medium text-[#1C1A17]">Female</span>
              <input
                type="radio"
                name="gender"
                value="FEMALE"
                checked={values.gender === 'FEMALE'}
                onChange={() => setValues((prev) => ({ ...prev, gender: 'FEMALE' }))}
                className="sr-only"
              />
              <span
                className={`w-7 h-7 border-[1.75px] border-[#1C1A17] flex items-center justify-center transition-colors group-focus-within:ring-2 group-focus-within:ring-[#1C1A17]/30 ${
                  values.gender === 'FEMALE' ? 'bg-[#1C1A17] text-[#F5F3EE]' : 'bg-transparent'
                }`}
              >
                {values.gender === 'FEMALE' && <Check className="w-4 h-4 stroke-[2.75]" />}
              </span>
            </label>
          </div>

          {/* Enquiry for class (Compulsory) */}
          <div className="lg:col-span-4">
            <div className="flex items-end gap-2">
              <label
                htmlFor="enquiryForClass"
                className="text-[15px] font-medium text-[#1C1A17] whitespace-nowrap pb-0.5"
              >
                Enquiry for class <span className="text-[#B91C1C] font-bold">*</span>
              </label>
              <input
                id="enquiryForClass"
                type="text"
                list="class-options"
                required
                value={values.enquiryForClass}
                onChange={handleUppercaseChange('enquiryForClass')}
                placeholder="E.G. CLASS I"
                className="w-full min-w-[90px] border-b border-[#2C2925] bg-transparent pb-0.5 px-1 text-[15px] font-semibold uppercase tracking-wide text-[#1C1A17] placeholder:text-[#9A9388] placeholder:font-normal placeholder:text-xs focus:outline-none focus:border-b-2 focus:border-[#1C1A17]"
              />
              <datalist id="class-options">
                {CLASS_SUGGESTIONS.map((cls) => (
                  <option key={cls} value={cls} />
                ))}
              </datalist>
            </div>
            {errors.enquiryForClass && (
              <p className="mt-1 text-xs font-medium text-[#B91C1C]">
                {errors.enquiryForClass}
              </p>
            )}
          </div>

          {/* Date of Birth */}
          <div className="lg:col-span-4 flex items-end gap-2">
            <label
              htmlFor="dateOfBirth"
              className="text-[15px] font-medium text-[#1C1A17] whitespace-nowrap pb-0.5"
            >
              Date of Birth
            </label>
            <input
              id="dateOfBirth"
              type="date"
              value={values.dateOfBirth}
              onChange={(e) =>
                setValues((prev) => ({ ...prev, dateOfBirth: e.target.value }))
              }
              className="w-full border-b border-[#2C2925] bg-transparent pb-0.5 px-1 text-[14.5px] font-semibold tabular-nums text-[#1C1A17] focus:outline-none focus:border-b-2 focus:border-[#1C1A17]"
            />
          </div>
        </div>

        {/* 3. Father's/Guardian's Name (Compulsory) */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-end gap-1.5 sm:gap-3">
            <label
              htmlFor="fatherName"
              className="text-[15px] font-medium text-[#1C1A17] whitespace-nowrap pb-0.5"
            >
              Father&apos;s/Guardian&apos;s Name{' '}
              <span className="text-[#B91C1C] font-bold">*</span>
            </label>
            <input
              id="fatherName"
              type="text"
              required
              autoComplete="off"
              value={values.fatherName}
              onChange={handleUppercaseChange('fatherName')}
              placeholder="ENTER FATHER'S OR GUARDIAN'S FULL NAME"
              className="w-full border-b border-[#2C2925] bg-transparent pb-0.5 px-1 text-[15px] font-semibold uppercase tracking-wide text-[#1C1A17] placeholder:text-[#9A9388] placeholder:font-normal placeholder:text-xs focus:outline-none focus:border-b-2 focus:border-[#1C1A17]"
            />
          </div>
          {errors.fatherName && (
            <p className="mt-1 text-xs font-medium text-[#B91C1C]">{errors.fatherName}</p>
          )}
        </div>

        {/* 4. Father's Occupation */}
        <div className="flex flex-col sm:flex-row sm:items-end gap-1.5 sm:gap-3">
          <label
            htmlFor="fatherOccupation"
            className="text-[15px] font-medium text-[#1C1A17] whitespace-nowrap pb-0.5"
          >
            Father&apos;s Occupation
          </label>
          <input
            id="fatherOccupation"
            type="text"
            autoComplete="off"
            value={values.fatherOccupation}
            onChange={handleUppercaseChange('fatherOccupation')}
            placeholder="E.G. BUSINESS / SERVICE / AGRICULTURE"
            className="w-full border-b border-[#2C2925] bg-transparent pb-0.5 px-1 text-[15px] font-semibold uppercase tracking-wide text-[#1C1A17] placeholder:text-[#9A9388] placeholder:font-normal placeholder:text-xs focus:outline-none focus:border-b-2 focus:border-[#1C1A17]"
          />
        </div>

        {/* 5. Father's Mobile No. & Father's Whats App No. */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6">
          <div className="flex items-end gap-2.5">
            <label
              htmlFor="fatherMobile"
              className="text-[15px] font-medium text-[#1C1A17] whitespace-nowrap pb-0.5"
            >
              Father&apos;s Mobile No.
            </label>
            <input
              id="fatherMobile"
              type="tel"
              inputMode="numeric"
              value={values.fatherMobile}
              onChange={handlePhoneChange('fatherMobile')}
              placeholder="10-DIGIT NUMBER"
              className="w-full border-b border-[#2C2925] bg-transparent pb-0.5 px-1 text-[15px] font-semibold tabular-nums tracking-wide text-[#1C1A17] placeholder:text-[#9A9388] placeholder:font-normal placeholder:text-xs focus:outline-none focus:border-b-2 focus:border-[#1C1A17]"
            />
          </div>

          <div className="flex items-end gap-2.5">
            <label
              htmlFor="fatherWhatsApp"
              className="text-[15px] font-medium text-[#1C1A17] whitespace-nowrap pb-0.5"
            >
              Father&apos;s Whats App No.
            </label>
            <div className="w-full flex items-end gap-2 border-b border-[#2C2925] focus-within:border-b-2 focus-within:border-[#1C1A17]">
              <input
                id="fatherWhatsApp"
                type="tel"
                inputMode="numeric"
                value={values.fatherWhatsApp}
                onChange={handlePhoneChange('fatherWhatsApp')}
                placeholder="WHATSAPP NUMBER"
                className="w-full bg-transparent pb-0.5 px-1 text-[15px] font-semibold tabular-nums tracking-wide text-[#1C1A17] placeholder:text-[#9A9388] placeholder:font-normal placeholder:text-xs focus:outline-none"
              />
              {values.fatherMobile && values.fatherWhatsApp !== values.fatherMobile && (
                <button
                  type="button"
                  onClick={() =>
                    setValues((prev) => ({
                      ...prev,
                      fatherWhatsApp: prev.fatherMobile,
                    }))
                  }
                  className="no-print text-[11px] font-semibold text-[#4A463F] hover:text-[#1C1A17] underline pb-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Same
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 6. Mother's/Guardian's Name (Compulsory) */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-end gap-1.5 sm:gap-3">
            <label
              htmlFor="motherName"
              className="text-[15px] font-medium text-[#1C1A17] whitespace-nowrap pb-0.5"
            >
              Mother&apos;s/Guardian&apos;s Name{' '}
              <span className="text-[#B91C1C] font-bold">*</span>
            </label>
            <input
              id="motherName"
              type="text"
              required
              autoComplete="off"
              value={values.motherName}
              onChange={handleUppercaseChange('motherName')}
              placeholder="ENTER MOTHER'S OR GUARDIAN'S FULL NAME"
              className="w-full border-b border-[#2C2925] bg-transparent pb-0.5 px-1 text-[15px] font-semibold uppercase tracking-wide text-[#1C1A17] placeholder:text-[#9A9388] placeholder:font-normal placeholder:text-xs focus:outline-none focus:border-b-2 focus:border-[#1C1A17]"
            />
          </div>
          {errors.motherName && (
            <p className="mt-1 text-xs font-medium text-[#B91C1C]">{errors.motherName}</p>
          )}
        </div>

        {/* 7. Address (Multi-line ruled feel matching the 2 lines on the paper form) */}
        <div>
          <div className="flex items-start gap-2.5">
            <label
              htmlFor="address"
              className="text-[15px] font-medium text-[#1C1A17] whitespace-nowrap pt-1.5"
            >
              Address:
            </label>
            <textarea
              id="address"
              rows={2}
              value={values.address}
              onChange={handleUppercaseChange('address')}
              placeholder="HOUSE NO., COLONY / AREA, CITY"
              className="w-full resize-none border-b border-[#2C2925] bg-[linear-gradient(transparent_calc(2.1rem_-_1px),#2C2925_calc(2.1rem_-_1px),#2C2925_2.1rem)] bg-[length:100%_2.1rem] leading-[2.1rem] px-1 text-[15px] font-semibold uppercase tracking-wide text-[#1C1A17] placeholder:text-[#9A9388] placeholder:font-normal placeholder:text-xs focus:outline-none"
            />
          </div>
        </div>

        {/* 8. Name of School Where Child is studying : */}
        <div className="flex flex-col sm:flex-row sm:items-end gap-1.5 sm:gap-3 pt-1">
          <label
            htmlFor="currentSchool"
            className="text-[15px] font-medium text-[#1C1A17] whitespace-nowrap pb-0.5"
          >
            Name of School Where Child is studying :
          </label>
          <input
            id="currentSchool"
            type="text"
            autoComplete="off"
            value={values.currentSchool}
            onChange={handleUppercaseChange('currentSchool')}
            placeholder="CURRENT SCHOOL NAME (IF APPLICABLE)"
            className="w-full border-b border-[#2C2925] bg-transparent pb-0.5 px-1 text-[15px] font-semibold uppercase tracking-wide text-[#1C1A17] placeholder:text-[#9A9388] placeholder:font-normal placeholder:text-xs focus:outline-none focus:border-b-2 focus:border-[#1C1A17]"
          />
        </div>
      </div>

      {/* Bottom Bar: Required Note & Submit Action */}
      <div className="mt-9 pt-5 border-t border-[#D4CFC4] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="text-xs text-[#5C574F] space-y-0.5">
          <p>
            <span className="text-[#B91C1C] font-bold">*</span> Compulsory fields: Student
            Name, Enquiry for Class, Father&apos;s Name, Mother&apos;s Name
          </p>
          <p className="text-[#6B655C]">
            (Parent/Guardian Declaration — Submitted digitally for Academic Year 2027-28)
          </p>
        </div>

        <div className="no-print flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            disabled={isSubmitting}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#8E877B] text-[#1C1A17] text-sm font-semibold rounded-md hover:bg-[#EAE6DC] transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset</span>
          </button>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center justify-center gap-2 px-7 py-2.5 bg-[#1C1A17] text-[#F5F3EE] text-sm font-bold tracking-wide uppercase rounded-md hover:bg-[#33302B] transition-colors disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <span>Submit Enquiry</span>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
