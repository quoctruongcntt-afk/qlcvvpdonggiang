QUAN LY CONG VIEC DONG GIANG - V2 HOAN THIEN (BAN CAP NHAT)

THANH PHAN
- Code.gs: ma Apps Script phia may chu.
- Index.html: giao dien Web App.
- README_HUONG_DAN.txt: huong dan cai dat.

1. CAU HINH GOOGLE SHEETS
- Mo Google Sheets dang su dung.
- Lay ID trong URL: https://docs.google.com/spreadsheets/d/ID/edit
- Trong CONFIG.SPREADSHEET_ID cua Code.gs, chi dan ID, khong dan ca URL.
- Ma nguon ban nay dang giu ID da dung trong bo V2 truoc: 18hIv-ktsBfIP5_G5mM3C75M6pV2jTIp_9dIw1nW6Mao.

2. DAN MA NGUON
- Mo Extensions > Apps Script.
- Mo tep Code.gs, thay toan bo noi dung bang Code.gs trong goi nay.
- Tao HTML file ten chinh xac Index (khong them .html trong ten file Apps Script), dan toan bo Index.html.
- Bam Save.

3. CAU HINH GEMINI API KEY
- Apps Script > Project Settings > Script properties > Add script property.
- Property: GEMINI_API_KEY; Value: API key lay tu Google AI Studio / Gemini API.
- Them GEMINI_MODEL = gemini-3.5-flash-lite (tuy chon; neu bo trong se dung mac dinh nay).
- Khong dua API key vao Index.html, khong chia se key cong khai.

4. KHOI TAO VA KIEM TRA
- Chon ham setupDatabase tren thanh cong cu Apps Script va bam Run mot lan; chap thuan quyen truy cap Sheets, Drive.
- Ham nay chi tao sheet/cot con thieu va bo sung danh muc mac dinh; khong xoa dong du lieu cong viec hien co.
- Chay testConfiguration de kiem tra ket noi Sheets va viec da khai bao Gemini API Key.
- Chay testGeminiConnection neu muon kiem tra API Gemini thuc te (can co API key hop le).

5. CAP NHAT WEB APP
- Deploy > Manage deployments > Edit (bieu tuong but chi) > Version > New version > Deploy.
- Mo lai URL /exec cua Web App; neu thay giao dien cu, tai lai trang bang Ctrl+F5.

6. CAC CHUC NANG V2
- Tao, sua, xoa cong viec; xac nhan truoc khi xoa.
- Chon truc tiep Trang thai tren bang: Moi tiep nhan, Chua hoan thanh, Dang tham muu, Dang thuc hien, Cho phoi hop, Tam dung, Hoan thanh.
- Nut Hoan thanh tu dong dat tien do 100%; tien do 100% cung tu dong chuyen Hoan thanh.
- Nut Tien do cap nhat phan tram va trang thai; canh bao qua han duoc tinh theo han xu ly va ngay hien tai.
- Lich su tao/sua/xoa/doi trang thai duoc ghi vao sheet NhatKy.
- Tai PDF/DOCX len Drive va phan tich Gemini; DOCX duoc doc tu goi ZIP; PDF duoc gui truc tiep den Gemini.

LUU Y NGHIEP VU VA AN TOAN
- “Chinh sua” va “Xoa” la thao tac, khong phai trang thai. Trang thai la tinh hinh xu ly cong viec.
- “Qua han” la canh bao tu dong, khong nen chon lam trang thai; mot cong viec qua han van co the dang thuc hien.
- Ma nguon khong xoa du lieu cu. Tuy nhien, thao tac Xoa cong viec tren giao dien se xoa dong tuong ung trong sheet CongViec; nhat ky van giu su kien xoa.
- Kiem tra noi dung Gemini trich xuat voi van ban goc truoc khi luu/giao viec. Khong tai len tai lieu mat, bi mat nha nuoc hoac du lieu ca nhan nhay cam neu chua duoc phep.
- Google Sheets va thu muc Drive can duoc cap quyen cho tai khoan dang chay Apps Script. Neu doi bang tinh, cap nhat lai SPREADSHEET_ID.
