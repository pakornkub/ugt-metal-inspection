# Handoff

Last updated: 2026-12-25

<!-- ของสด: งานถึงไหน คิวอะไรต่อ ติดคำถามอะไร — โหลดเข้า context ทุก session ผ่าน
     CLAUDE.md import · อัปเดตผ่าน /ugt-handoff ตอนจบทุก work chunk (แม้พรุ่งนี้จะ
     ทำต่อเอง) แล้ว commit
     ความรู้ถาวรไม่อยู่ไฟล์นี้ → docs/project-context/ (มติ → decisions.md ·
     error ที่เคยเจอ → troubleshooting.md · กติกา as-built → business-rules.md)
     ห้ามใส่ secrets / ค่า .env — ไฟล์นี้ถูก commit -->

## In progress

- ไม่มีงานค้างใน code — dev รัน `develop` (`ed75a71`, dev #10 ผ่านทุก stage 2026-12-25) · **prod ยังรัน `8c5d7b1` (prod #6)** เพราะ prod #8 (`91db4bf`, `next` 16.5.3) ไม่ผ่าน Quality Gate 2026-12-21 จึงไม่ได้ deploy

## Next

- ลองบน dev: ถ่ายภาพตรวจ + บันทึก 1 รายการ แล้วดูรายการและรูปใน `/records` (DB dev มี 0 รายการ จึงยังไม่เคยเห็นหน้านี้ตอนมีข้อมูล)
- แล้ว merge `develop` → `main` เพื่อขึ้น prod (overrides `effect`/`deepmerge-ts` และ `NOTIFY_FROM` มีเฉพาะใน `develop`) — ใช้ merge commit ไม่ใช่ squash ไม่งั้นสอง branch จะแยกกันอีก
- เช็คว่า ai-service ของ dev/prod ใช้โมเดลจริงหรือ `AI_MOCK` (`GET /health` ของ ai-service ตอบ `mock`) — ยังไม่ได้เช็ค
- (ทางเลือก, แก้ที่ต้นเหตุจริง) ถอด snap docker บน `docker02` ติดตั้ง `docker-ce`
  ใหม่ — จะได้เลิกผูก deploy path กับ user account เฉพาะเจาะจง กลับไปใช้
  `/srv/appdata` มาตรฐานองค์กรได้
- ส่ง `docs/admin-handoff.md` ให้ทีม admin/DevOps ยืนยันส่วนที่เหลือ: ไม่ชน port
  ระบบอื่น, `UGT_MetalInspection`/`_DEV` สร้างจริงบน SQL Server แล้ว,
  `proxy-network` มีอยู่แล้ว, IP เครื่องที่รัน compose (สำหรับ nginx)
- (ทางเลือก) เพิ่ม pytest ให้ `ai-service` — ตอนนี้ไม่มี test suite เลย มีแค่ ruff lint

## Open Questions

- _(none yet)_

## Done (newest first — keep only ~10; older history lives in git and board.md)

- 2026-12-25 หน้า `/records` บน dev ขึ้น "Failed to fetch inspections" (เรียก `/api/inspection` ไม่มี
  basePath → 404) เพราะ `develop` ขาด `978a9a9` ที่แก้ใน `main` ไปแล้ว → นำ `main` เข้า `develop`
  (PR #4, `ed75a71`) · ทดสอบบน dev: เรียก API ได้ 200
- 2026-12-25 อัปเดต dependency ที่มีช่องโหว่ (PR #3, `f167be7`): `next` 16.5.3 · `axios` 1.23.0 ·
  `proxy-addr` 2.0.8 · overrides `effect`, `deepmerge-ts` · Prisma คง 6.19.3 — `npm audit` = 0,
  dev #8 เคยไม่ผ่าน Quality Gate (87 issue ใหม่) dev #9 ผ่าน
- 2026-12-24 เมลแจ้งผล build ใช้ `NOTIFY_FROM` แทน `SMTP_FROM` (PR #2, `Jenkinsfile`)
- 2026-12-21 บน `main`: basePath หน้า URL ของ API/รูป (`frontend/lib/api.ts`) · ข้อความ error ตอนตรวจภาพ
  ชัดขึ้นและเก็บรูปที่ถ่ายไว้ (`AngleCapture.tsx`) — ขึ้น prod แล้ว (#6)
- 2026-08-16 แก้ pipeline แดงจริง 3 จุดต่อเนื่องที่ job `ugt-metal-inspection-dev`
  ทั้งหมดเกี่ยวกับ Docker-outside-of-Docker (Jenkins รันใน container คุยกับ
  Docker daemon ของ host ผ่าน `docker.sock`): (1) AI lint stage ใช้ `docker
  run -v $PWD:/app` → เปลี่ยนเป็น `docker build` (2) `ai-service`'s `models`
  volume เป็น relative path → เปลี่ยนเป็น absolute (3) **`/srv/appdata` เข้าไม่ได้
  เลยเพราะ server `docker02` ลง Docker ผ่าน Snap (AppArmor บล็อก `/srv`,
  พิสูจน์ด้วย `sudo touch` ผ่านแต่ `docker run -v /srv/...` fail)** → ย้าย
  persistent-data path ทั้งหมดเป็น `/home/docker02/appdata/...` แทน (เฉพาะ
  server นี้) แก้ `docker-compose.yml`/`.dev.yml`/`Jenkinsfile`/
  `admin-handoff.md` §3 ครบ — แก้ที่ต้นเหตุจริง (ถอด snap ติดตั้ง docker-ce)
  ยังไม่ได้ทำ รายละเอียดเต็ม → `docs/project-context/troubleshooting.md`
- 2026-08-16 Jenkins job เปลี่ยนจาก Multibranch Pipeline เดี่ยว → 2 Pipeline
  job แยกกัน (`ugt-metal-inspection` ชี้ `*/main`, `-dev` ชี้ `*/develop`) ·
  เปลี่ยนชื่อ project identifier จาก `box-inspection` เป็น `ugt-metal-inspection`
  ทั่ว repo ทั้ง infra และ UI/product text
- 2026-08-15 ผู้ใช้สร้าง `.env`/`.env.dev` จริงที่ root — DB `10.1.0.22`,
  database `UGT_MetalInspection`/`_DEV`, port จริง 3022-3024 (prod)/3025-3027
  (dev) — sync เอกสารทั้งหมดแล้ว
- 2026-08-13 ติดตั้ง org CI/CD ผ่าน `/ugt-nextjs-full-setup` ทั้งชุด (Jenkinsfile
  10 stage, sonar-project.properties, docker-compose ×2, vitest/eslint/prettier,
  docs/project-context/ ครบ) · ต่อมา: ลบ mssql container, ปรับ schema.prisma
  เป็น PascalCase, เปลี่ยน network เป็น external `proxy-network`
