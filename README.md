# LocalVoices — Hướng dẫn sử dụng chi tiết

**LocalVoices** là ứng dụng web xử lý giọng nói AI hoàn toàn cục bộ (local-first), hỗ trợ nhân bản giọng nói, thiết kế giọng từ mô tả, dựng kịch bản đa nhân vật, sách nói, chép lời âm thanh, công cụ xử lý âm thanh và quy trình tự động (Workflows).

---

## Mục lục

1. [Tổng quan kiến trúc & các tính năng hiện có](#1-tổng-quan-kiến-trúc--các-tính-năng-hiện-có)
2. [Khởi chạy & Thiết lập ban đầu](#2-khởi-chạy--thiết-lập-ban-đầu)
3. [Nhân bản giọng nói & Đọc văn bản](#3-nhân-bản-giọng-nói--đọc-văn-bản)
4. [Thiết kế giọng từ mô tả](#4-thiết-kế-giọng-từ-mô-tả)
5. [Quản lý Giọng đã lưu & Thư viện giọng](#5-quản-lý-giọng-đã-lưu--thư-viện-giọng)
6. [Kịch bản đa nhân vật & Sách nói](#6-kịch-bản-đa-nhân-vật--sách-nói)
7. [Chép lời âm thanh & Nhập liệu bằng giọng nói](#7-chép-lời-âm-thanh--nhập-liệu-bằng-giọng-nói)
8. [Quản lý Dự án](#8-quản-lý-dự-án)
9. [Công cụ xử lý âm thanh](#9-công-cụ-xử-lý-âm-thanh)
10. [Quy trình tự động](#10-quy-trình-tự-động)

---

## 1. Tổng quan kiến trúc & các tính năng hiện có

**LocalVoices** gồm 2 phần chạy cục bộ trên máy:
- **Frontend Web (React + Vite)**: giao diện trình duyệt điều khiển toàn bộ không gian làm việc, phát âm thanh, quản lý dự án và cài đặt.
- **Backend AI (Python FastAPI)**: chạy các mô hình TTS, Voice Cloning, Voice Design, ASR, Diarization, Translation và Audio DSP ngay trên phần cứng của bạn.

| Nhóm tính năng | Mục đích |
| --- | --- |
| Trang chủ | Tiếp tục công việc gần nhất, truy cập nhanh tất cả không gian làm việc & giọng đã lưu |
| Nhân bản & Tạo giọng | Nhân bản giọng từ mẫu 3–10 giây, đọc văn bản TTS đa ngôn ngữ, quản lý hàng đợi & lịch sử take |
| Thiết kế giọng | Tạo hồ sơ giọng mới từ mô tả tự nhiên hoặc thuộc tính giọng nói |
| Giọng đã lưu | Quản lý, chỉnh sửa, nghe thử, xuất/nhập hồ sơ giọng |
| Thư viện giọng | Duyệt và nhập nhanh các giọng mẫu sẵn có |
| Kịch bản hội thoại | Biên tập cảnh/hội thoại nhiều nhân vật với nhiều giọng khác nhau |
| Sách nói | Xây dựng sách nói theo chương, nhận diện nhân vật, mastering âm lượng chuẩn ACX |
| Chép lời & Dictation | Chuyển file âm thanh thành văn bản/phụ đề, phân tách người nói, nhập liệu giọng nói |
| Dự án | Lưu trữ, tìm kiếm, đóng gói/khôi phục các dự án Stories, Audiobook và lịch sử xuất file |
| Công cụ âm thanh | Đạo diễn AI, khớp tốc độ đọc, soi thông số file, so sánh giọng, chuyển đổi giọng (audio), hiệu ứng & tách nhạc nền |
| Quy trình tự động | Kéo-thả nối các bước AI (LLM, TTS, Transcribe, Translate, Convert, Normalize, rẽ nhánh điều kiện) |

---

## 2. Khởi chạy & Thiết lập ban đầu

### Yêu cầu trước khi cài đặt
- **Node.js** (khuyến nghị bản LTS) & **Bun** (`>= 1.4`) để cài và chạy Frontend Web.
- **uv** (trình quản lý Python/venv) để cài và chạy Backend AI.

### Chạy môi trường phát triển (từng bước)

#### Bước 1: Cài đặt thư viện Frontend & workspace
Chạy tại thư mục gốc của dự án:
```bash
bun install
```

#### Bước 2: Cài đặt môi trường Python cho Backend
Tạo môi trường ảo `.venv` và cài toàn bộ gói Python cần thiết:
```bash
bun run setup:api
```
> Nếu máy không có GPU NVIDIA và muốn cài bản CPU nhẹ hơn trên Windows PowerShell, đặt biến `$env:OMNIVOICE_TORCH_VARIANT = "cpu"` trước khi chạy lệnh trên.

#### Bước 3: Khởi động Backend (FastAPI — cổng `3900`)
Mở **Terminal 1** tại thư mục gốc và chạy:
```bash
bun run dev:api
```
*(Hoặc chạy trực tiếp không qua auto-reload trên Windows)*:
```bash
uv run --no-sync uvicorn main:app --app-dir backend --host 127.0.0.1 --port 3900
```
Đợi đến khi terminal báo backend đã sẵn sàng (`Deferred startup complete — all routes live.`).

#### Bước 4: Khởi động Frontend Web (Vite — cổng `3901`)
Mở **Terminal 2** tại thư mục gốc và chạy:
```bash
bun run dev:frontend
```
Sau khi server khởi động xong, mở trình duyệt tại **http://localhost:3901** để sử dụng **LocalVoices**.

> **Chạy nhanh cả Backend + Frontend Web trong 1 lệnh**:
> ```bash
> bun run dev:web
> ```
> **Build bản Web production**:
> ```bash
> bun run build:web
> ```

### Cài đặt lần đầu (First-run Setup)
1. Khi mở **LocalVoices** lần đầu, chọn thiết bị tính toán (**CUDA**, **MPS/Apple Silicon**, **ROCm**, **DirectML** hoặc **CPU**).
2. Vào **Settings → Models** để tải các mô hình cần dùng theo từng nhóm:
   - **TTS**: OmniVoice, Kokoro, CosyVoice, VoxCPM, GPT-SoVITS, IndexTTS, KittenTTS, PocketTTS, Sherpa-ONNX, Supertonic, v.v.
   - **ASR (Chép lời)**: Faster-Whisper, Whisper.cpp, MLX-Whisper, Moonshine, Parakeet, FunASR, Sherpa-ONNX ASR, WhisperX.
   - **Dictation**: mô hình tốc độ thấp-độ-trễ cho nhập liệu giọng nói trực tiếp.
   - **Diarisation**: mô hình phân tách nhiều người nói.
   - **Translation**: Argos Translate / NLLB cho bước dịch ngoại tuyến trong Workflows.
   - **LLM**: mô hình cục bộ phục vụ nhận diện nhân vật, Đạo diễn AI và bước Agent trong Workflows.

---

## 3. Nhân bản giọng nói & Đọc văn bản

### Tạo hồ sơ giọng mới (Voice Cloning)
1. Mở mục **Clone**.
2. Trong khung **Reference Audio**, kéo-thả file âm thanh (WAV/MP3/FLAC/OGG/M4A — khuyến nghị 3–10 giây rõ tiếng, ít tạp âm) hoặc bấm nút **Record** để thu âm trực tiếp bằng micro.
3. Nhập nội dung lời nói của đoạn mẫu (hoặc bấm **Auto-transcribe** để ASR tự động chép lời mẫu).
4. Đặt tên hồ sơ, chọn ngôn ngữ mặc định và bấm **Save voice** để lưu vào danh sách giọng.

### Tổng hợp giọng nói (TTS)
1. Chọn một hồ sơ giọng đã lưu (hoặc giọng thiết kế).
2. Nhập văn bản cần đọc. Bạn có thể dùng **thẻ biểu cảm** ngay trong văn bản:
   - `[pause 800ms]` — chèn khoảng lặng tùy chỉnh (tính bằng mili-giây).
   - `[slow]` / `[fast]` — thay đổi nhịp đọc cho đoạn chữ.
   - `[emphasis]` — nhấn mạnh cụm từ.
   - `[spell]` — đánh vần từng ký tự.
3. Điều chỉnh thông số nếu cần: ngôn ngữ (646 ngôn ngữ hoặc `Auto`), tốc độ đọc, khoảng nghỉ giữa các đoạn (`paragraph_gap_ms`), engine TTS đang dùng.
4. Bấm **Synthesize** (hoặc `Ctrl + Enter` / `Cmd + Enter`). Nếu đang có bản render chạy, lệnh mới sẽ tự động xếp vào **hàng đợi (Generation Queue)**.
5. Nghe lại kết quả ở khung phát bên dưới hoặc mở tab **Takes / History** ở thanh ngữ cảnh để so sánh và xuất file (WAV, MP3, OGG/Opus, FLAC).

---

## 4. Thiết kế giọng từ mô tả

Dành cho trường hợp bạn muốn tạo giọng mới mà **không cần file âm thanh mẫu**:

1. Mở mục **Voice Design**.
2. Mô tả chất giọng bằng văn bản tự nhiên (ví dụ: *"giọng nam trầm ấm khoảng 35 tuổi, nhịp nói bình tĩnh, phong cách phát thanh viên"*) và/hoặc tinh chỉnh các bộ chọn thuộc tính (giới tính, độ tuổi, cao độ, phong cách, chất giọng).
3. Chỉnh **Seed** nếu muốn tái tạo hoặc biến thể một giọng cố định.
4. Nhập câu mẫu ngắn và bấm tạo thử để nghe trước.
5. Khi ưng ý, bấm **Save as voice profile** để lưu thành hồ sơ giọng cố định — sau đó có thể dùng lại trong **Clone**, **Stories**, **Audiobook** và **Workflows**.

---

## 5. Quản lý Giọng đã lưu & Thư viện giọng

### Giọng đã lưu
- Xem toàn bộ hồ sơ giọng (cả giọng nhân bản và giọng thiết kế).
- Nghe thử nhanh, đổi tên, gán ảnh đại diện (portrait), cập nhật mô tả/ngôn ngữ mặc định hoặc xóa hồ sơ.
- **Xuất / Nhập file Persona**: đóng gói giọng thành file di động để sao lưu hoặc chuyển sang máy khác chạy **LocalVoices**.

### Thư viện giọng (Gallery)
- Duyệt danh sách giọng mẫu theo danh mục, ngôn ngữ hoặc tìm kiếm theo từ khóa.
- Nghe thử trước khi nhập vào danh sách **Giọng đã lưu** để sử dụng cục bộ.

---

## 6. Kịch bản đa nhân vật & Sách nói

### Stories — Hội thoại nhiều nhân vật
1. Mở mục **Stories** và tạo dự án mới hoặc dán kịch bản.
2. Chia lời thoại theo từng nhân vật (có thể dùng tính năng tự động phát hiện nhân vật bằng LLM).
3. Gán mỗi nhân vật với một hồ sơ giọng khác nhau từ danh sách đã lưu.
4. Chỉnh khoảng nghỉ giữa các câu thoại, tốc độ hoặc chỉ dẫn diễn xuất cho từng dòng.
5. Render từng đoạn riêng lẻ để kiểm tra hoặc render toàn bộ kịch bản, sau đó xuất file âm thanh ghép hoàn chỉnh.

### Audiobook — Sách nói theo chương
1. Mở mục **Audiobook** và nhập văn bản dài / tải tệp nội dung.
2. Tổ chức thành các **chương (Chapters)**, gán người dẫn chuyện (Narrator) và các nhân vật thoại.
3. Chạy render nền theo từng chương (hỗ trợ tạm dừng, tiếp tục khi bị gián đoạn).
4. Áp dụng **Two-pass ACX Mastering** để chuẩn hóa âm lượng (LUFS / peak) đồng đều giữa các chương.
5. Xuất từng chương hoặc toàn bộ sách nói kèm cue sheet / metadata.

---

## 7. Chép lời âm thanh & Nhập liệu bằng giọng nói

### Chép lời tệp âm thanh
1. Mở mục **Transcribe**.
2. Kéo-thả file âm thanh (WAV, MP3, FLAC, M4A, OGG...) hoặc thu âm mới.
3. Chọn chế độ **Fast** hoặc **Accurate**, chọn ngôn ngữ (hoặc `Auto`) và bật **Speaker Diarisation** nếu muốn tách lời theo từng người nói.
4. Bấm **Transcribe** để xử lý cục bộ.
5. Xem bản chép lời kèm mốc thời gian (timestamps), tìm kiếm, sao chép hoặc xuất định dạng **TXT / SRT / VTT / JSON**.

### Nhập liệu bằng giọng nói (Dictation)
1. Vào **Settings → Models → Dictation** để cài đặt mô hình Dictation và cấp quyền Micro trong **Settings → Permissions**.
2. Cấu hình phím tắt (Push-to-talk hoặc Toggle).
3. Nhấn phím tắt và nói nội dung cần nhập — văn bản được nhận diện cục bộ và chèn trực tiếp.

---

## 8. Quản lý Dự án

- Xem danh sách tập trung tất cả dự án **Stories**, **Audiobooks**, **Voice profiles**, **Transcripts** và **Lịch sử file đã xuất (Exports)**.
- Tìm kiếm nhanh theo tên dự án.
- Mở lại trực tiếp đúng không gian làm việc để tiếp tục biên tập.
- **Đóng gói / Khôi phục (Project Bundles)**: xuất dự án kèm dữ liệu cấu hình để lưu trữ hoặc chia sẻ giữa các máy.

---

## 9. Công cụ xử lý âm thanh

Mở mục **Tools** để dùng 6 nhóm tiện ích chuyên biệt:

1. **Directorial AI (Đạo diễn AI)**: phân tích đoạn kịch bản bằng LLM để gợi ý ngắt nhịp, sắc thái biểu cảm và chỉ dẫn đọc.
2. **Speech Rate Fit (Khớp tốc độ đọc)**: tính toán hệ số tốc độ phù hợp để một đoạn văn bản đọc vừa khít thời lượng mục tiêu.
3. **Probe File (Kiểm tra file)**: soi nhanh thông số kỹ thuật của file âm thanh (codec, sample rate, số kênh, thời lượng, bitrate, mức âm lượng).
4. **Compare Voices (So sánh giọng)**: đặt hai hoặc nhiều bản đọc / giọng cạnh nhau để nghe đối chiếu chất lượng và độ giống.
5. **Convert Voice (Chuyển đổi giọng nói — chỉ hỗ trợ Audio)**: biến đổi màu giọng của một file âm thanh gốc sang hồ sơ giọng đích (từ chối file video).
6. **Sound Effects & Audio DSP**: áp dụng preset xử lý âm thanh (Broadcast, Cinematic, khử ồn, chuẩn hóa âm lượng) hoặc tách giọng nói khỏi nhạc nền (Vocal Separation).

---

## 10. Quy trình tự động

Mở mục **Workflows** để xây dựng đường ống xử lý âm thanh tự động dạng kéo-thả (node graph):

### Các loại bước (Step Kinds) hiện có

| Nút | Chức năng |
| --- | --- |
| **Start** | Điểm bắt đầu, nhận văn bản đầu vào hoặc danh sách kịch bản/file âm thanh |
| **Agent** | Gọi LLM cục bộ (hoặc provider đã cấu hình) để viết lại, tóm tắt hoặc sinh nội dung |
| **Speak** | Đọc văn bản ra âm thanh bằng hồ sơ giọng, ngôn ngữ và tốc độ chỉ định |
| **Condition** | Rẽ nhánh `Yes` / `No` dựa trên điều kiện kiểm tra văn bản (`contains`, `equals`, `starts`, `ends`) |
| **Normalize** | Chuẩn hóa mức âm lượng (target dB) cho file âm thanh đầu ra |
| **Audio** | Đưa file âm thanh sẵn có vào giữa luồng xử lý |
| **Transcribe** | Chép lời âm thanh thành văn bản để truyền cho bước tiếp theo |
| **Translate** | Dịch văn bản ngoại tuyến sang ngôn ngữ đích bằng **Argos** hoặc **NLLB** |
| **Convert** | Chuyển đổi màu giọng của âm thanh sang hồ sơ giọng khác |
| **End** | Kết thúc luồng và gom kết quả âm thanh/văn bản để nghe hoặc tải xuống |

### Cách dùng nhanh
1. Tạo workflow mới hoặc chọn một mẫu có sẵn trong **Templates**.
2. Kéo thêm bước từ bảng bên trái, nối các cổng đầu ra → đầu vào.
3. Chọn từng bước để cấu hình chi tiết ở thanh Inspector bên phải (chọn giọng, ngôn ngữ, mức dB, điều kiện rẽ nhánh...).
4. Bấm **Run** để chạy toàn bộ luồng và theo dõi trạng thái từng bước trực tiếp trên canvas.
