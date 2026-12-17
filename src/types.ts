export interface EnquiryFormValues {
  academicYear: string;
  studentName: string;
  gender: 'MALE' | 'FEMALE' | '';
  enquiryForClass: string;
  dateOfBirth: string;
  fatherName: string;
  fatherOccupation: string;
  fatherMobile: string;
  fatherWhatsApp: string;
  motherName: string;
  address: string;
  currentSchool: string;
}

export interface EnquirySubmissionPayload extends EnquiryFormValues {
  submissionDate: string;
  submissionTime: string;
}

export interface ConnectedSheetInfo {
  spreadsheetId: string;
  title: string;
  sheetTitle: string;
  spreadsheetUrl: string;
}

export interface SavedEnquiryRow {
  rowIndex: number;
  academicYear: string;
  submissionDate: string;
  submissionTime: string;
  studentName: string;
  gender: string;
  enquiryForClass: string;
  dateOfBirth: string;
  fatherName: string;
  fatherOccupation: string;
  fatherMobile: string;
  fatherWhatsApp: string;
  motherName: string;
  address: string;
  currentSchool: string;
}
