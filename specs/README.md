# IELTS Contextual Vocabulary App — Spec-Kit Package

Bộ tài liệu đặc tả theo chuẩn **Spec-Driven Development (Spec-Kit)** dành cho AI Coding Agents (Claude Code, Cursor, Windsurf, GitHub Copilot Workspace, v.v.).

## Cấu trúc file

1. `constitution.md` — Nguyên tắc kiến trúc, quy chuẩn code, hiệu năng, bảo mật và giới hạn hệ thống.
2. `spec.md` — Đặc tả nghiệp vụ đầy đủ: User Flows, Functional Requirements, Edge Cases và Acceptance Criteria.
3. `plan.md` — Thiết kế kỹ thuật chi tiết: Tech Stack, Database Schema (Prisma/PostgreSQL), API Contracts, AI Prompt Contracts & Audio Pipeline.
4. `tasks.md` — Danh sách công việc chia nhỏ theo từng Phase (MVP -> Listening -> SRS & Export) để agent thực thi tuần tự.

## Cách sử dụng với Coding Agent

1. Copy các file này vào thư mục `.specify/` hoặc `specs/` trong repository dự án của bạn.
2. Yêu cầu agent đọc tuần tự:
   - Bước 1: Đọc `constitution.md` để nắm rõ ràng buộc kỹ thuật.
   - Bước 2: Đọc `spec.md` và `plan.md` để hiểu nghiệp vụ và thiết kế hệ thống.
   - Bước 3: Thực hiện từng task trong `tasks.md` và đánh dấu `[x]` sau khi hoàn thành kèm test pass.
