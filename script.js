// ===== BM04 Remuneration Management - Application Logic =====
// Features: Cumulative saving, localStorage persistence, per-row delete in preview, confirm reset
document.addEventListener('DOMContentLoaded', () => {
    // --- Constants ---
    const STORAGE_KEY = 'bm04_allDataStorage';

    // --- State ---
    // Load accumulated data from localStorage (survives F5)
    let allDataStorage = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');

    // --- DOM References ---
    const $ = id => document.getElementById(id);
    const tbody = $('class-tbody');
    const previewTbody = $('preview-tbody');
    const dongiaInput = $('cfg-dongia');
    const thueInput = $('cfg-thue');
    const dvtSelect = $('cfg-dvt');

    // --- Utility Functions ---
    function formatNumber(n) {
        return Math.round(n).toLocaleString('vi-VN');
    }

    function parseDonGia() {
        return parseInt(dongiaInput.value.replace(/[.,\s]/g, '')) || 0;
    }

    function formatDonGiaInput() {
        const raw = dongiaInput.value.replace(/[^\d]/g, '');
        if (raw) dongiaInput.value = parseInt(raw).toLocaleString('vi-VN');
    }

    function showToast(msg, type = 'success') {
        const t = $('toast');
        t.textContent = msg;
        t.className = 'toast ' + type;
        setTimeout(() => t.classList.add('show'), 10);
        setTimeout(() => t.classList.remove('show'), 3000);
    }

    function formatDateVN(dateStr) {
        if (!dateStr) return '';
        const d = new Date(dateStr);
        return d.toLocaleDateString('vi-VN');
    }

    function persistData() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(allDataStorage));
    }

    // --- Row Management ---
    function getRowTemplate() {
        return `
        <tr class="group hover:bg-slate-50/50 transition-colors class-row">
            <td class="px-4 py-3 text-center text-xs font-medium text-slate-400 row-number">1</td>
            <td class="px-2 py-3"><input class="w-full h-9 px-3 rounded border-transparent bg-transparent hover:bg-white hover:border-slate-200 focus:bg-white focus:border-primary focus:ring-0 text-sm transition-all field-noidung" placeholder="Nhập nội dung giảng dạy..." type="text"/></td>
            <td class="px-2 py-3"><input class="w-full h-9 px-3 rounded border-transparent bg-transparent hover:bg-white hover:border-slate-200 focus:bg-white focus:border-primary focus:ring-0 text-sm transition-all font-mono field-lop" placeholder="23DT01" type="text"/></td>
            <td class="px-2 py-3"><input class="w-full h-9 px-3 rounded border-transparent bg-transparent hover:bg-white hover:border-slate-200 focus:bg-white focus:border-primary focus:ring-0 text-sm text-center transition-all field-ss" placeholder="0" type="number"/></td>
            <td class="px-2 py-3"><select class="w-full h-9 px-3 rounded border-transparent bg-transparent hover:bg-white hover:border-slate-200 focus:bg-white focus:border-primary focus:ring-0 text-sm transition-all field-bache"><option>ĐH Chính quy</option><option>Vừa học vừa làm</option><option>Sau đại học</option></select></td>
            <td class="px-2 py-3"><input class="w-full h-9 px-2 rounded border-transparent bg-transparent hover:bg-white hover:border-slate-200 focus:bg-white focus:border-primary focus:ring-0 text-sm transition-all field-ngaybd" type="date"/></td>
            <td class="px-2 py-3"><input class="w-full h-9 px-2 rounded border-transparent bg-transparent hover:bg-white hover:border-slate-200 focus:bg-white focus:border-primary focus:ring-0 text-sm transition-all field-ngaykt" type="date"/></td>
            <td class="px-2 py-3"><input class="w-full h-9 px-3 rounded border-transparent bg-transparent hover:bg-white hover:border-slate-200 focus:bg-white focus:border-primary focus:ring-0 text-sm text-center font-bold text-slate-700 transition-all field-soluong" placeholder="0" type="number"/></td>
            <td class="px-4 py-3 text-center"><div class="flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity"><button class="p-1.5 text-slate-400 hover:text-primary rounded-lg hover:bg-orange-50 transition-colors btn-copy" title="Sao chép dòng"><span class="material-symbols-outlined !text-[18px]">content_copy</span></button><button class="p-1.5 text-slate-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors btn-delete" title="Xóa dòng"><span class="material-symbols-outlined !text-[18px]">delete</span></button></div></td>
        </tr>`;
    }

    function renumberRows() {
        tbody.querySelectorAll('.class-row').forEach((r, i) => {
            r.querySelector('.row-number').textContent = i + 1;
        });
    }

    function addRow() {
        tbody.insertAdjacentHTML('beforeend', getRowTemplate());
        renumberRows();
        recalculateInputRows();
    }

    function copyRow(btn) {
        const row = btn.closest('tr');
        const newRow = row.cloneNode(true);
        const srcInputs = row.querySelectorAll('input, select');
        const dstInputs = newRow.querySelectorAll('input, select');
        srcInputs.forEach((inp, i) => { dstInputs[i].value = inp.value; });
        row.after(newRow);
        renumberRows();
        recalculateInputRows();
    }

    function deleteRow(btn) {
        const rows = tbody.querySelectorAll('.class-row');
        if (rows.length <= 1) {
            showToast('Phải giữ lại ít nhất 1 dòng!', 'error');
            return;
        }
        btn.closest('tr').remove();
        renumberRows();
        recalculateInputRows();
    }

    // --- Reset Section 2 only (after save) ---
    function resetSection2() {
        tbody.innerHTML = getRowTemplate();
        renumberRows();
        recalculateInputRows();
    }

    // --- Real-time Calculation ---
    // Calculates summary from BOTH current input rows AND all saved data
    function recalculateInputRows() {
        const dongia = parseDonGia();
        const thue = parseFloat(thueInput.value) || 0;

        // Sum from current input rows (Section 2)
        let inputTotal = 0;
        tbody.querySelectorAll('.class-row').forEach(row => {
            const sl = parseFloat(row.querySelector('.field-soluong')?.value) || 0;
            inputTotal += sl * dongia;
        });

        // Sum from all saved data (localStorage)
        let savedTotal = allDataStorage.reduce((sum, d) => sum + (d.thanhtoan || 0), 0);

        const tongThanhToan = savedTotal + inputTotal;
        const tongThue = tongThanhToan * (thue / 100);
        const tongThucNhan = tongThanhToan - tongThue;

        $('sum-thanhtoan').textContent = formatNumber(tongThanhToan) + ' VNĐ';
        $('sum-thue').textContent = formatNumber(tongThue) + ' VNĐ';
        $('sum-thucnhan').textContent = formatNumber(tongThucNhan) + ' VNĐ';
    }

    // Recalculate summary from saved data only (used after deleting a preview row)
    function recalculateSavedOnly() {
        const thue = parseFloat(thueInput.value) || 0;
        const tongThanhToan = allDataStorage.reduce((sum, d) => sum + (d.thanhtoan || 0), 0);
        const tongThue = tongThanhToan * (thue / 100);
        const tongThucNhan = tongThanhToan - tongThue;

        $('sum-thanhtoan').textContent = formatNumber(tongThanhToan) + ' VNĐ';
        $('sum-thue').textContent = formatNumber(tongThue) + ' VNĐ';
        $('sum-thucnhan').textContent = formatNumber(tongThucNhan) + ' VNĐ';
    }

    // --- Save & Preview (Cumulative) ---
    function collectCurrentRows() {
        const gv = {
            donvi: $('gv-donvi').value.trim(),
            macbgv: $('gv-macbgv').value.trim(),
            hodem: $('gv-hodem').value.trim(),
            ten: $('gv-ten').value.trim(),
            chucdanh: $('gv-chucdanh').value.trim(),
        };
        const dongia = parseDonGia();
        const thue = parseFloat(thueInput.value) || 0;
        const dvt = dvtSelect.value;
        const rows = [];

        tbody.querySelectorAll('.class-row').forEach((row) => {
            const sl = parseFloat(row.querySelector('.field-soluong')?.value) || 0;
            const thanhtoan = sl * dongia;
            const truthu = thanhtoan * (thue / 100);
            rows.push({
                id: Date.now() + '_' + Math.random().toString(36).substr(2, 5),
                donvi: gv.donvi, macbgv: gv.macbgv, hodem: gv.hodem, ten: gv.ten, chucdanh: gv.chucdanh,
                noidung: row.querySelector('.field-noidung')?.value || '',
                lop: row.querySelector('.field-lop')?.value || '',
                ss: row.querySelector('.field-ss')?.value || '',
                bache: row.querySelector('.field-bache')?.value || '',
                ngaybd: row.querySelector('.field-ngaybd')?.value || '',
                ngaykt: row.querySelector('.field-ngaykt')?.value || '',
                dvt, soluong: sl, dongia, thanhtoan, truthu,
                thucnhan: thanhtoan - truthu
            });
        });
        return rows;
    }

    function saveData() {
        const newRows = collectCurrentRows();
        if (newRows.length === 0) {
            showToast('Chưa có dữ liệu để lưu!', 'error');
            return;
        }
        // Append new rows to accumulated storage
        allDataStorage = allDataStorage.concat(newRows);
        persistData();

        // Render preview with ALL accumulated data
        renderPreview();

        // Reset only Section 2 (keep Section 1 teacher info)
        resetSection2();

        // Recalculate with saved-only since input rows are now empty
        recalculateSavedOnly();

        showToast(`Đã lưu ${newRows.length} dòng. Tổng cộng: ${allDataStorage.length} dòng.`);
    }

    function renderPreview() {
        if (allDataStorage.length === 0) {
            previewTbody.innerHTML = `<tr id="preview-empty"><td class="px-6 py-24 text-center text-slate-400" colspan="19"><div class="flex flex-col items-center gap-3"><div class="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center"><span class="material-symbols-outlined text-4xl text-slate-200">table_rows</span></div><p class="text-sm font-medium">Sẵn sàng nhận dữ liệu. Hãy nhập thông tin giảng dạy ở trên.</p></div></td></tr>`;
            $('preview-count').textContent = 'Hiển thị 0 dòng dữ liệu';
            $('preview-timestamp').textContent = 'Chưa có dữ liệu';
            return;
        }

        let html = '';
        const cellClass = 'px-4 py-3 text-sm border-r border-slate-50';
        allDataStorage.forEach((d, i) => {
            html += `<tr class="hover:bg-blue-50/30 transition-colors group/preview" data-id="${d.id}">
                <td class="${cellClass} text-center font-medium text-slate-500">${i + 1}</td>
                <td class="${cellClass}">${d.donvi}</td>
                <td class="${cellClass} font-mono">${d.macbgv}</td>
                <td class="${cellClass}">${d.hodem}</td>
                <td class="${cellClass} font-semibold">${d.ten}</td>
                <td class="${cellClass}">${d.chucdanh}</td>
                <td class="${cellClass}">${d.noidung}</td>
                <td class="${cellClass} font-mono">${d.lop}</td>
                <td class="${cellClass} text-center">${d.ss}</td>
                <td class="${cellClass}">${d.bache}</td>
                <td class="${cellClass}">${formatDateVN(d.ngaybd)}</td>
                <td class="${cellClass}">${formatDateVN(d.ngaykt)}</td>
                <td class="${cellClass} text-center">${d.dvt}</td>
                <td class="${cellClass} text-center font-bold">${d.soluong}</td>
                <td class="${cellClass} text-right">${formatNumber(d.dongia)}</td>
                <td class="${cellClass} text-right font-semibold text-blue-700">${formatNumber(d.thanhtoan)}</td>
                <td class="${cellClass} text-right text-red-600">${formatNumber(d.truthu)}</td>
                <td class="${cellClass} text-right font-bold text-green-700">${formatNumber(d.thucnhan)}</td>
                <td class="px-2 py-3 text-center">
                    <button class="p-1.5 text-slate-300 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors opacity-0 group-hover/preview:opacity-100 btn-delete-saved" title="Xóa dòng đã lưu">
                        <span class="material-symbols-outlined !text-[18px]">close</span>
                    </button>
                </td>
            </tr>`;
        });
        previewTbody.innerHTML = html;
        $('preview-count').textContent = `Hiển thị ${allDataStorage.length} dòng dữ liệu`;
        const now = new Date();
        $('preview-timestamp').textContent = `Cập nhật lúc: ${now.toLocaleTimeString('vi-VN', {hour:'2-digit',minute:'2-digit'})} ${now.toLocaleDateString('vi-VN')}`;
    }

    // --- Delete saved row from preview ---
    function deleteSavedRow(btn) {
        const row = btn.closest('tr');
        const id = row.dataset.id;
        allDataStorage = allDataStorage.filter(d => d.id !== id);
        persistData();
        renderPreview();
        recalculateSavedOnly();
        showToast('Đã xóa 1 dòng. Còn lại: ' + allDataStorage.length + ' dòng.', 'info');
    }

    // --- Reset All (with confirmation) ---
    function resetAll() {
        if (allDataStorage.length > 0) {
            if (!confirm(`Bạn có chắc chắn muốn xóa toàn bộ ${allDataStorage.length} dòng dữ liệu đã lưu?\n\nHành động này không thể hoàn tác!`)) {
                return;
            }
        }
        // Clear Section 1
        [$('gv-donvi'), $('gv-macbgv'), $('gv-hodem'), $('gv-ten'), $('gv-chucdanh')].forEach(el => el.value = '');
        // Clear Section 2
        tbody.innerHTML = getRowTemplate();
        // Clear all saved data + localStorage
        allDataStorage = [];
        persistData();
        renderPreview();
        recalculateSavedOnly();
        showToast('Đã làm mới hoàn toàn! Tất cả dữ liệu đã được xóa.', 'info');
    }

    // --- Export Excel ---
    async function exportExcel() {
        if (allDataStorage.length === 0) {
            showToast('Vui lòng "Lưu dữ liệu" trước khi xuất Excel!', 'error');
            return;
        }
        const wb = new ExcelJS.Workbook();
        const ws = wb.addWorksheet('Mẫu 1-BM04');

        // Column widths
        const colWidths = [5, 14, 12, 16, 8, 14, 30, 12, 6, 14, 14, 14, 8, 8, 14, 18, 14, 18];
        colWidths.forEach((w, i) => { ws.getColumn(i + 1).width = w; });

        // --- Header Row 1 ---
        ws.mergeCells('A1:R1');
        const h1 = ws.getCell('A1');
        h1.value = 'TRƯỜNG ĐẠI HỌC KINH TẾ - TÀI CHÍNH THÀNH PHỐ HỒ CHÍ MINH - KHOA KINH TẾ';
        h1.font = { bold: true, size: 12 };
        h1.alignment = { horizontal: 'left', vertical: 'middle' };

        // --- Header Row 2 ---
        ws.mergeCells('A2:R2');
        const h2 = ws.getCell('A2');
        h2.value = 'BẢNG ĐỀ NGHỊ THANH TOÁN THÙ LAO HOẠT ĐỘNG SƯ PHẠM KHÁC';
        h2.font = { bold: true, size: 13 };
        h2.alignment = { horizontal: 'center', vertical: 'middle' };

        // --- Header Row 3: Date range ---
        const dates = allDataStorage.map(d => d.ngaybd).filter(Boolean).concat(allDataStorage.map(d => d.ngaykt).filter(Boolean));
        let dateRange = '';
        if (dates.length > 0) {
            const sorted = dates.sort();
            dateRange = `(Từ ngày ${formatDateVN(sorted[0])} đến ngày ${formatDateVN(sorted[sorted.length - 1])})`;
        }
        ws.mergeCells('A3:R3');
        const h3 = ws.getCell('A3');
        h3.value = dateRange;
        h3.font = { italic: true, size: 11 };
        h3.alignment = { horizontal: 'center', vertical: 'middle' };

        // Row 4 empty
        ws.getRow(4).height = 8;

        // --- Row 5: Column headers ---
        const headers = ['TT', 'Đơn vị', 'Mã CBGV', 'Họ đệm', 'Tên', 'Chức danh',
            'Nội dung hoạt động sư phạm khác', 'Lớp', 'SS', 'Bậc/ Hệ',
            'Ngày bắt đầu', 'Ngày kết thúc', 'Đơn vị tính', 'Số lượng',
            'Đơn giá', 'Số tiền thanh toán', 'Trừ thuế', 'Số tiền thực nhận'];

        const headerRow = ws.getRow(5);
        headers.forEach((h, i) => {
            const cell = headerRow.getCell(i + 1);
            cell.value = h;
            cell.font = { bold: true, size: 10 };
            cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
            cell.border = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } };
        });
        headerRow.height = 35;

        // --- Data rows (starting row 6) with auto TT ---
        const thinBorder = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } };

        allDataStorage.forEach((d, i) => {
            const row = ws.getRow(6 + i);
            const vals = [i + 1, d.donvi, d.macbgv, d.hodem, d.ten, d.chucdanh,
                d.noidung, d.lop, d.ss || '', d.bache,
                d.ngaybd ? formatDateVN(d.ngaybd) : '', d.ngaykt ? formatDateVN(d.ngaykt) : '',
                d.dvt, d.soluong, d.dongia, d.thanhtoan, d.truthu, d.thucnhan];

            vals.forEach((v, j) => {
                const cell = row.getCell(j + 1);
                cell.value = v;
                cell.border = thinBorder;
                cell.alignment = { vertical: 'middle' };
                if (j >= 14) {
                    cell.numFmt = '#,##0';
                    cell.alignment = { horizontal: 'right', vertical: 'middle' };
                }
                if (j === 0) cell.alignment = { horizontal: 'center', vertical: 'middle' };
            });
        });

        // --- Summary row ---
        const sumRowIdx = 6 + allDataStorage.length;
        const sumRow = ws.getRow(sumRowIdx);
        ws.mergeCells(`A${sumRowIdx}:N${sumRowIdx}`);
        const sumLabel = sumRow.getCell(1);
        sumLabel.value = 'TỔNG CỘNG';
        sumLabel.font = { bold: true, size: 11 };
        sumLabel.alignment = { horizontal: 'center', vertical: 'middle' };
        sumLabel.border = thinBorder;
        for (let c = 2; c <= 14; c++) { sumRow.getCell(c).border = thinBorder; }

        const totals = allDataStorage.reduce((acc, d) => {
            acc.thanhtoan += d.thanhtoan;
            acc.truthu += d.truthu;
            acc.thucnhan += d.thucnhan;
            return acc;
        }, { thanhtoan: 0, truthu: 0, thucnhan: 0 });

        [{ col: 15, val: '' }, { col: 16, val: totals.thanhtoan }, { col: 17, val: totals.truthu }, { col: 18, val: totals.thucnhan }].forEach(item => {
            const cell = sumRow.getCell(item.col);
            cell.value = item.val;
            cell.numFmt = '#,##0';
            cell.font = { bold: true, size: 11 };
            cell.alignment = { horizontal: 'right', vertical: 'middle' };
            cell.border = thinBorder;
        });

        // --- Download ---
        const buf = await wb.xlsx.writeBuffer();
        const today = new Date().toISOString().slice(0, 10);
        saveAs(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
            `BM04_ThongKeThuLao_${today}.xlsx`);
        showToast('Xuất file Excel thành công!');
    }

    // --- Event Listeners ---
    // Section 2: delegated events for dynamic rows
    tbody.addEventListener('click', e => {
        const copyBtn = e.target.closest('.btn-copy');
        const delBtn = e.target.closest('.btn-delete');
        if (copyBtn) copyRow(copyBtn);
        if (delBtn) deleteRow(delBtn);
    });

    tbody.addEventListener('input', () => recalculateInputRows());
    dongiaInput.addEventListener('input', () => { formatDonGiaInput(); recalculateInputRows(); });
    thueInput.addEventListener('input', () => {
        recalculateInputRows();
        // Also recalculate if we're only looking at saved data
        if (tbody.querySelectorAll('.class-row .field-soluong').length === 0) {
            recalculateSavedOnly();
        }
    });

    // Preview table: delegated events for delete saved rows
    previewTbody.addEventListener('click', e => {
        const delBtn = e.target.closest('.btn-delete-saved');
        if (delBtn) deleteSavedRow(delBtn);
    });

    $('btn-add-row').addEventListener('click', addRow);
    $('btn-save').addEventListener('click', saveData);
    $('btn-reset').addEventListener('click', resetAll);
    $('btn-export').addEventListener('click', exportExcel);

    // --- Init: restore from localStorage ---
    formatDonGiaInput();
    renderPreview();
    recalculateSavedOnly();
});
