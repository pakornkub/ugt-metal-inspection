function getApiBase(): string {
  // Same-origin /api/* is proxied by Next.js — works on iPhone over HTTPS
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, "");
  }
  // basePath is NOT auto-prefixed on fetch()/<img> URLs — without it prod calls
  // /api/* at the domain root, which nginx doesn't route to this app.
  return process.env.NEXT_PUBLIC_BASE_PATH || "";
}

const API_BASE = getApiBase();

export type InspectionResult = "LOCK" | "UNLOCK" | "NO_DETECTION";
export type OverallResult = "PASS" | "FAIL";

export interface BoxType {
  id: number;
  name: string;
}

export interface PredictResponse {
  result: InspectionResult;
  path: string;
  annotated_image?: string | null;
}

export interface ImageEntry {
  path: string;
  result: InspectionResult;
  previewUrl?: string;
}

export interface SubmitResponse {
  id: string;
  lot_no: string;
  case_no: string;
  box_type: string;
  overall_result: OverallResult;
  created_at: string;
}

export async function fetchBoxTypes(): Promise<BoxType[]> {
  const res = await fetch(`${API_BASE}/api/box-types`);
  if (!res.ok) throw new Error("Failed to fetch box types");
  return res.json();
}

async function predictErrorMessage(res: Response): Promise<string> {
  const code = `(รหัส ${res.status})`;
  if (res.status === 413) return `ไฟล์ภาพใหญ่เกินไป ลองถ่ายใหม่หรือลดขนาดภาพ ${code}`;
  if (res.status === 404 || res.status === 502 || res.status === 503 || res.status === 504) {
    return `เชื่อมต่อระบบตรวจสอบไม่ได้ กรุณาลองใหม่ หากยังไม่ได้แจ้งผู้ดูแลระบบ ${code}`;
  }
  const err = await res.json().catch(() => ({}));
  if (typeof err.error === "string" && /too large/i.test(err.error)) {
    return `ไฟล์ภาพใหญ่เกิน 10MB ลองถ่ายใหม่ ${code}`;
  }
  return `ระบบ AI ตรวจภาพไม่สำเร็จ กรุณาลองใหม่ หากยังไม่ได้แจ้งผู้ดูแลระบบ ${code}`;
}

export async function predictImage(file: File): Promise<PredictResponse> {
  const form = new FormData();
  form.append("image", file);

  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/inspection/predict`, {
      method: "POST",
      body: form,
    });
  } catch {
    throw new Error("ส่งภาพไม่สำเร็จ — ตรวจสอบอินเทอร์เน็ต/สัญญาณ แล้วลองใหม่");
  }

  if (!res.ok) throw new Error(await predictErrorMessage(res));

  return res.json();
}

export async function submitInspection(data: {
  name: string;
  lot_no: string;
  case_no: string;
  box_type: string;
  images: ImageEntry[];
}): Promise<SubmitResponse> {
  const res = await fetch(`${API_BASE}/api/inspection`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: data.name,
      lot_no: data.lot_no,
      case_no: data.case_no,
      box_type: data.box_type,
      images: data.images.map(({ path, result }) => ({ path, result })),
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Failed to submit inspection");
  }

  return res.json();
}

export interface LotCaseNumber {
  lotNo: string;
  caseNo: string;
}

export function parseLotCaseNumber(qrText: string): LotCaseNumber | null {
  const trimmed = qrText.trim();
  let value = trimmed;

  try {
    const parsed = JSON.parse(trimmed);
    const parsedLot = parsed.lot_no ?? parsed.lotNo;
    const parsedCase = parsed.case_no ?? parsed.caseNo;
    value =
      parsedLot != null && parsedCase != null
        ? `${parsedLot}${parsedCase}`
        : String(parsedLot ?? parsed.value ?? trimmed);
  } catch {
    // not JSON — use raw text
  }

  const digits = value.replace(/\D/g, "");
  if (digits.length < 9) return null;

  const last9 = digits.slice(-9);
  return {
    lotNo: last9.slice(0, 6),
    caseNo: last9.slice(6),
  };
}

export interface InspectionRecord {
  id: string;
  name: string;
  lot_no: string;
  case_no: string;
  box_type: string;
  image_1: string;
  result_1: InspectionResult;
  image_2: string;
  result_2: InspectionResult;
  image_3: string;
  result_3: InspectionResult;
  image_4: string;
  result_4: InspectionResult;
  overall_result: OverallResult;
  created_at: string;
}

export interface InspectionListResponse {
  data: InspectionRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export async function fetchInspections(params: {
  lotNo?: string;
  caseNo?: string;
  page?: number;
  pageSize?: number;
}): Promise<InspectionListResponse> {
  const search = new URLSearchParams();
  if (params.lotNo) search.set("lot_no", params.lotNo);
  if (params.caseNo) search.set("case_no", params.caseNo);
  search.set("page", String(params.page ?? 1));
  search.set("pageSize", String(params.pageSize ?? 20));

  const res = await fetch(`${API_BASE}/api/inspection?${search.toString()}`);
  if (!res.ok) throw new Error("Failed to fetch inspections");
  return res.json();
}

export function getImageUrl(filename: string): string {
  return `${API_BASE}/api/uploads/${filename}`;
}
