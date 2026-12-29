// Đọc kết luận trong câu trả lời của Google về hiệu lực một văn bản (nút "Kiểm tra hiệu lực văn bản").
// Chỉ nhận câu kết luận đứng đầu dòng, không chắc thì trả về null để người dùng tự quyết định.
// thay: đã bị thay thế; sap: sẽ bị thay thế, chưa tới ngày; phan: chỉ sửa đổi hoặc thay một phần; con: còn hiệu lực
// so: số hiệu văn bản đang hỏi, để nhận câu kiểu "Luật 62/2020/QH14 đã bị thay thế bởi..."
function docKetLuanGoogle(chu, so = '', homNay = new Date()) {
  const MAU = [
    ['phan', /^(?:chỉ )?(?:đã )?(?:bị |được )?(?:sửa đổi|bổ sung|thay thế (?:một|1) phần|hết hiệu lực (?:một|1) phần)/],
    ['con', /^(?:vẫn |hiện )*(?:chưa bị (?:thay thế|bãi bỏ)|chưa hết hiệu lực|còn hiệu lực|đang có hiệu lực|còn nguyên hiệu lực)/],
    ['sap', /^(?:sẽ|sắp) (?:bị|được|hết)/],
    ['thay', /^(?:đã )?(?:bị thay thế|được thay thế|hết hiệu lực|bị bãi bỏ)/],
  ];
  // Chỉ nhận câu nói chính văn bản đang hỏi BỊ sửa, không nhận câu nói nó sửa hay thay văn bản khác
  const BI_SUA = /(?:đã |vừa |mới )?(?:bị|được) (?:sửa đổi|bổ sung|bãi bỏ (?:một|1) (?:phần|số)|thay thế (?:một|1) (?:phần|số)|hết hiệu lực (?:một|1) phần)|(?:một số|vài) (?:điều|khoản|điểm|nội dung|quy định)[^.;]{0,40}?(?:đã |bị |được )+(?:sửa đổi|bổ sung|bãi bỏ|thay thế|hết hiệu lực)|(?:hết hiệu lực|ngưng hiệu lực) (?:một|1) phần/;
  const TU_DAY = /^(?:tuy nhiên|nhưng|song|đồng thời|hiện|(?:văn bản|nghị định|luật|bộ luật|thông tư|quyết định|nghị quyết|quy chuẩn) này|một số (?:điều|khoản|nội dung|quy định))/;
  const biSua = (cau, sau) => {
    const ds = `${cau}\n${sau}`.toLowerCase().split(/[.;](?=\s|$)|\n/).map(s => s.replace(/^[\s*"“:•–—-]+/, '').trim()).filter(Boolean);
    return ds.findIndex((s, i) => {
      if (i && !TU_DAY.test(s) && !(so && s.includes(so.toLowerCase()))) return false;
      const m = s.match(BI_SUA); if (!m) return false;
      const truoc = s.slice(0, m.index);
      return !/(?:chưa|không)(?: từng| hề)?\s*$/.test(truoc) && !/\bsẽ\s*$|thay thế (?:cho )?(?:luật|nghị|thông|quy|bộ)|(?:luật|nghị định|thông tư) (?!này)[^,]*\d+\/\d{4}[^,]*$/.test(so ? truoc.replaceAll(so.toLowerCase(), '') : truoc);
    }) >= 0;
  };
  const dong = String(chu || '').normalize('NFC').replace(/\u00a0/g, ' ').split('\n').map(d => d.trim()).filter(Boolean);
  const loai = (s) => { const t = s.toLowerCase().replace(/^[\s*"“:–—-]+/, ''); if (/^[^.,;(–—]*\bchưa\s*\?/.test(t)) return null; const m = MAU.find(([, r]) => r.test(t)); return m ? m[0] : null; };
  const thoat = so.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const cach of [/^(?:(?:trả lời|kết luận|tình trạng)\s*:\s*)?(?=đã |chưa |còn |vẫn |sẽ |sắp |chỉ )/i, so && new RegExp(`^(?:[^\\d?]{0,60})${thoat}(?![\\w/])(?:\\s*\\([^)]*\\))?[^.;?]{0,80}?(?=đã bị |đã được |đã hết |chưa |còn hiệu |vẫn |sẽ bị |sắp bị |chỉ bị |chỉ được )`, 'i')].filter(Boolean)) {
    for (let i = 0; i < dong.length; i++) {
      if (!cach.test(dong[i])) continue;
      let cau = dong[i].replace(cach, ''); if (!cau && dong[i + 1]) cau = dong[i + 1];
      let kq = loai(cau); if (!kq) continue;
      if (kq === 'thay') {   // văn bản thay thế chưa tới ngày có hiệu lực thì văn bản này vẫn còn dùng được
        const gan = [cau, dong[i + 1] || ''].join(' ');
        for (const m of gan.matchAll(/(?:hiệu lực|thay thế|áp dụng)[^.;0-9]{0,30}(?:từ|vào)(?: ngày)?\s*(\d{1,2})[/-](\d{1,2})[/-](\d{4})/gi)) if (new Date(+m[3], m[2] - 1, +m[1]) > homNay) kq = 'sap';
      }
      if (kq === 'con' && biSua(cau, dong.slice(i + 1, i + 3).join('\n'))) return { kq: 'phan', cau: dong.slice(i, i + 3).join(' ').slice(0, 400) };
      return { kq, cau: dong[i] };
    }
  }
  return null;
}
if (typeof module !== 'undefined') module.exports = docKetLuanGoogle;
