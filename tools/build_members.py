"""Excel thành viên Tổ chuyển đổi số cộng đồng -> data/to-chuyen-doi-so.json (key = số tổ)."""
import sys, json, openpyxl, collections
sys.stdout.reconfigure(encoding="utf-8")
ws = openpyxl.load_workbook("../data/DS-thanh-vien-to-chuyen-doi-so-cong-dong.xlsx", data_only=True).active
out = collections.OrderedDict(); cur = None; warn = []
for r in ws.iter_rows(min_row=4, values_only=True):
    if isinstance(r[6], int): cur = r[6]
    if cur is None or not isinstance(r[0], int) or not r[1]: continue
    phone = str(r[4]).strip() if r[4] is not None else None
    if phone and len(phone) != 10: warn.append((cur, r[1], phone))
    out.setdefault(str(cur), []).append({"stt": r[0], "ho_ten": r[1].strip(), "chuc_vu": (r[2] or "").strip(),
        "chuc_vu_to_cd": (r[3] or "").strip(), "dt": phone, "ghi_chu": r[5]})
json.dump({"_comment": "Thành viên Tổ CĐS cộng đồng (QĐ 1374/QĐ-UBND 03/08/2026). key = số tổ dân phố. Chứa SĐT cá nhân: xem chính sách công khai trước khi publish.", "to": out},
          open("../data/to-chuyen-doi-so.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print({k: len(v) for k, v in out.items()}); print("SĐT bất thường:", warn)
