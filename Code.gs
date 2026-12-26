/**
 * QUAN LY CONG VIEC DONG GIANG - V2 HOAN THIEN
 * Cau hinh GEMINI_API_KEY trong Project Settings > Script properties.
 */
const CONFIG = {
  SPREADSHEET_ID: '18hIv-ktsBfIP5_G5mM3C75M6pV2jTIp_9dIw1nW6Mao',
  APP_NAME: 'QUẢN LÝ CÔNG VIỆC - VĂN PHÒNG HĐND & UBND XÃ ĐÔNG GIANG',
  TIMEZONE: 'Asia/Ho_Chi_Minh',
  DRIVE_FOLDER_NAME: 'Ho so van ban - Dong Giang V2',
  MAX_FILE_BYTES: 12 * 1024 * 1024,
  GEMINI_MODEL_DEFAULT: 'gemini-3.5-flash-lite',
  SHEETS: { TASKS: 'CongViec', LOGS: 'NhatKy', LISTS: 'DanhMuc' }
};
const TASK_HEADERS = ['ID','NgayTiepNhan','SoKyHieu','TrichYeu','CoQuanGui','NoiDungNhiemVu','LinhVuc','NguoiChuTri','DonViPhoiHop','NgayGiao','HanXuLy','TrangThai','TienDo','KetQuaXuLy','LinkVanBan','FileId','NgayCapNhat','NguoiCapNhat','GhiChuCanXacMinh'];
const LOG_HEADERS = ['ThoiGian','HanhDong','TaskID','NoiDung','NguoiThucHien'];
const LIST_HEADERS = ['LoaiDanhMuc','GiaTri'];
const DEFAULT_LISTS = [
 ['LinhVuc','Chỉ đạo, điều hành và tổng hợp'],['LinhVuc','Công tác HĐND và UBND'],
 ['LinhVuc','Cải cách hành chính, kiểm soát TTHC và chuyển đổi số'],
 ['LinhVuc','Tư pháp, tiếp công dân và giải quyết đơn thư'],
 ['LinhVuc','Tài chính, ngân sách và tài sản công'],
 ['LinhVuc','Kinh tế, đất đai, xây dựng và môi trường'],
 ['LinhVuc','Văn hóa, xã hội, nội vụ và thi đua'],['LinhVuc','Quốc phòng, an ninh và nội chính'],
 ['TrangThai','Mới tiếp nhận'],['TrangThai','Chưa hoàn thành'],['TrangThai','Đang tham mưu'],['TrangThai','Đang thực hiện'],
 ['TrangThai','Chờ phối hợp'],['TrangThai','Tạm dừng'],['TrangThai','Hoàn thành']
];

/** doGet chi dung giao dien; khong tu dong ghi vao Sheets. */
function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle(CONFIG.APP_NAME)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
function ss_() {
  var id = String(CONFIG.SPREADSHEET_ID || '').trim();
  if (!id || id.indexOf('http') === 0 || id.indexOf('DAN_ID_') === 0)
    throw new Error('SPREADSHEET_ID khong hop le. Chi nhap ID Google Sheets, khong dan URL.');
  try { return SpreadsheetApp.openById(id); }
  catch (e) { throw new Error('Khong mo duoc Google Sheets. Kiem tra ID va quyen Editor: ' + e.message); }
}
function sheet_(name, headers) {
  var ss = ss_(), sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0 || sh.getLastColumn() === 0) {
    sh.getRange(1,1,1,headers.length).setValues([headers]);
    sh.setFrozenRows(1);
    sh.getRange(1,1,1,headers.length).setFontWeight('bold').setBackground('#17365D').setFontColor('#fff');
    return sh;
  }
  var old = sh.getRange(1,1,1,Math.max(1,sh.getLastColumn())).getDisplayValues()[0].map(String);
  headers.forEach(function(h) {
    if (old.indexOf(h) < 0) {
      var c = sh.getLastColumn()+1;
      sh.getRange(1,c).setValue(h).setFontWeight('bold').setBackground('#17365D').setFontColor('#fff');
      old.push(h);
    }
  });
  sh.setFrozenRows(1);
  return sh;
}
/** Chay thu cong mot lan; ham chi tao sheet/cot thieu, khong xoa du lieu. */
function setupDatabase() {
  var ss = ss_();
  sheet_(CONFIG.SHEETS.TASKS,TASK_HEADERS);
  sheet_(CONFIG.SHEETS.LOGS,LOG_HEADERS);
  var s = sheet_(CONFIG.SHEETS.LISTS,LIST_HEADERS);
  ensureDefaultLists_(s);
  log_('KHỞI TẠO','','Kiểm tra cấu trúc dữ liệu V2',user_());
  return {ok:true,url:ss.getUrl(),message:'Da khoi tao/kiem tra co so du lieu.'};
}
function testConfiguration() {
  var ss=ss_(), key=PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  return {ok:true,spreadsheetName:ss.getName(),spreadsheetUrl:ss.getUrl(),geminiKeyConfigured:!!key,geminiModel:getGeminiModel_(),timezone:CONFIG.TIMEZONE};
}
function getAppHealth() {
  var ss=ss_();
  return {ok:true,spreadsheetName:ss.getName(),spreadsheetUrl:ss.getUrl(),taskCount:Math.max(0,sheet_(CONFIG.SHEETS.TASKS,TASK_HEADERS).getLastRow()-1),geminiKeyConfigured:!!PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY'),geminiModel:getGeminiModel_()};
}
function testGeminiConnection() {
  return {ok:true,model:getGeminiModel_(),response:geminiRequest_({contents:[{parts:[{text:'Trả lời đúng một từ: OK'}]}]},true)};
}
function getInitialData() {
  sheet_(CONFIG.SHEETS.TASKS,TASK_HEADERS); sheet_(CONFIG.SHEETS.LOGS,LOG_HEADERS); sheet_(CONFIG.SHEETS.LISTS,LIST_HEADERS);
  return {tasks:getTasks_(),lists:getLists_(),user:user_(),today:fmt_(new Date(),'yyyy-MM-dd'),appName:CONFIG.APP_NAME};
}
function fmt_(d,p) { return Utilities.formatDate(d,CONFIG.TIMEZONE,p); }
function val_(v) { return v instanceof Date ? fmt_(v,'yyyy-MM-dd') : (v==null?'':v); }
function getTasks_() {
  var v=sheet_(CONFIG.SHEETS.TASKS,TASK_HEADERS).getDataRange().getValues();
  if(v.length<2)return [];
  var h=v[0].map(String);
  return v.slice(1).filter(function(r){return r.some(function(x){return x!=='';});}).map(function(r){
    var o={}; h.forEach(function(k,i){o[k]=val_(r[i]);}); return o;
  }).sort(function(a,b){return String(b.NgayTiepNhan||'').localeCompare(String(a.NgayTiepNhan||''));});
}
function ensureDefaultLists_(sh) {
  var existing = {};
  if (sh.getLastRow() > 1) sh.getRange(2,1,sh.getLastRow()-1,2).getDisplayValues().forEach(function(r){ existing[String(r[0])+'\u0000'+String(r[1])] = true; });
  var missing = DEFAULT_LISTS.filter(function(r){ return !existing[String(r[0])+'\u0000'+String(r[1])]; });
  if (missing.length) sh.getRange(sh.getLastRow()+1,1,missing.length,2).setValues(missing);
}
function getLists_() {
  var sh=sheet_(CONFIG.SHEETS.LISTS,LIST_HEADERS),o={LinhVuc:[],TrangThai:[]};
  ensureDefaultLists_(sh);
  if(sh.getLastRow()>1)sh.getRange(2,1,sh.getLastRow()-1,2).getDisplayValues().forEach(function(r){
    if(o[r[0]]&&r[1]&&!(r[0]==='TrangThai'&&String(r[1])==='Quá hạn'))o[r[0]].push(String(r[1]));
  });
  return o;
}
function saveTask(t) {
  if(!t||!String(t.TrichYeu||'').trim())throw new Error('Vui lòng nhập trích yếu công việc.');
  var lock=LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var sh=sheet_(CONFIG.SHEETS.TASKS,TASK_HEADERS),h=sh.getRange(1,1,1,sh.getLastColumn()).getDisplayValues()[0].map(String);
    var isNew=!t.ID; t.ID=t.ID||Utilities.getUuid();
    t.NgayTiepNhan=t.NgayTiepNhan||fmt_(new Date(),'yyyy-MM-dd');
    t.TienDo=Math.max(0,Math.min(100,Number(t.TienDo)||0));
    if (t.TrangThai === 'Hoàn thành') t.TienDo = 100;
    if (t.TienDo >= 100) t.TrangThai = 'Hoàn thành';
    if (!t.TrangThai) t.TrangThai = 'Mới tiếp nhận';
    t.NgayCapNhat=fmt_(new Date(),'yyyy-MM-dd HH:mm:ss'); t.NguoiCapNhat=user_();
    var row=h.map(function(k){return t[k]===undefined||t[k]===null?'':t[k];});
    var ids=sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,1).getDisplayValues().map(function(r){return r[0];}):[];
    var i=ids.findIndex(function(x){return String(x)===String(t.ID);});
    if(i<0)sh.appendRow(row);else sh.getRange(i+2,1,1,h.length).setValues([row]);
    log_(isNew?'TẠO CÔNG VIỆC':'CẬP NHẬT CÔNG VIỆC',t.ID,t.TrichYeu,user_());
    return {ok:true,id:t.ID};
  } finally {lock.releaseLock();}
}
function deleteTask(id) {
  var sh=sheet_(CONFIG.SHEETS.TASKS,TASK_HEADERS);
  if(sh.getLastRow()<2)return {ok:true};
  var ids=sh.getRange(2,1,sh.getLastRow()-1,1).getDisplayValues().map(function(r){return r[0];});
  var i=ids.findIndex(function(x){return String(x)===String(id);});
  if(i<0)throw new Error('Không tìm thấy công việc.');
  sh.deleteRow(i+2); log_('XÓA CÔNG VIỆC',id,'Đã xóa công việc',user_()); return {ok:true};
}
function updateTaskStatus(id,status) {
  var allowed = getLists_().TrangThai;
  if (allowed.indexOf(String(status)) < 0) throw new Error('Trạng thái không hợp lệ.');
  var t=getTasks_().find(function(x){return String(x.ID)===String(id);});
  if(!t)throw new Error('Không tìm thấy công việc.');
  var oldStatus=t.TrangThai; t.TrangThai=String(status);
  if (t.TrangThai === 'Hoàn thành') t.TienDo=100;
  else if (Number(t.TienDo) >= 100) t.TienDo=0;
  var result=saveTask(t);
  log_('ĐỔI TRẠNG THÁI',id,oldStatus+' → '+status,user_());
  return result;
}
function updateProgress(id,p,status,result) {
  var t=getTasks_().find(function(x){return String(x.ID)===String(id);});
  if(!t)throw new Error('Không tìm thấy công việc.');
  t.TienDo=Math.max(0,Math.min(100,Number(p)||0));
  if(status) { if(getLists_().TrangThai.indexOf(String(status))<0) throw new Error('Trạng thái không hợp lệ.'); t.TrangThai=status; }
  if(result!==undefined)t.KetQuaXuLy=result;
  if(t.TrangThai==='Hoàn thành')t.TienDo=100;
  return saveTask(t);
}
function uploadAndAnalyze(p) {
  if(!p||!p.name||!p.data)throw new Error('Chưa nhận được tệp tải lên.');
  var bytes; try{bytes=Utilities.base64Decode(p.data);}catch(e){throw new Error('Dữ liệu tệp không hợp lệ.');}
  if(bytes.length>CONFIG.MAX_FILE_BYTES)throw new Error('Tệp vượt quá giới hạn 12 MB.');
  var name=String(p.name),mime=String(p.mimeType||'').toLowerCase();
  var pdf=/\.pdf$/i.test(name)||mime.indexOf('pdf')>=0;
  var docx=/\.docx$/i.test(name)||mime.indexOf('wordprocessingml')>=0;
  if(!pdf&&!docx)throw new Error('Chỉ hỗ trợ PDF và DOCX. Tệp DOC cũ cần lưu lại thành DOCX.');
  if(!bytes.length)throw new Error('Tệp rỗng hoặc không đọc được.');
  var folder=folder_();
  var blob=Utilities.newBlob(bytes,pdf?'application/pdf':'application/vnd.openxmlformats-officedocument.wordprocessingml.document',name);
  var file=folder.createFile(blob);
  var text='';
  if(docx) {
    var zipBlob=Utilities.newBlob(bytes,'application/zip',name);
    text=extractDocx_(zipBlob);
    if(!text)throw new Error('Không trích xuất được văn bản DOCX. Tệp có thể chỉ chứa ảnh hoặc bị lỗi.');
  }
  var data=analyzeWithGemini_(pdf?bytes:null,text,name);
  data.fileId=file.getId(); data.fileUrl=file.getUrl(); data.fileName=name;
  log_('TẢI LÊN VÀ PHÂN TÍCH','',name,user_());
  return data;
}
function extractDocx_(zipBlob) {
  var entries;
  try{entries=Utilities.unzip(zipBlob);}catch(e){throw new Error('Không giải nén được DOCX. Hãy lưu lại bằng Word dưới dạng DOCX. '+e.message);}
  var doc=entries.find(function(b){return /(^|\/)word\/document\.xml$/i.test(b.getName());});
  if(!doc)throw new Error('Không tìm thấy word/document.xml trong DOCX.');
  var xml=XmlService.parse(doc.getDataAsString('UTF-8')),out=[];
  function textNodes(n,a){if(n.getName&&n.getName()==='t')a.push(n.getText());n.getChildren().forEach(function(c){textNodes(c,a);});}
  function walk(n){
    if(n.getName&&n.getName()==='p'){var a=[];textNodes(n,a);if(a.join('').trim())out.push(a.join(''));return;}
    n.getChildren().forEach(walk);
  }
  walk(xml.getRootElement()); return out.join('\n').trim();
}
function analyzeWithGemini_(pdfBytes,docText,fileName) {
  var prompt=[
    'Bạn là trợ lý tham mưu hành chính cấp xã tại Việt Nam, hỗ trợ Chánh Văn phòng HĐND và UBND xã.',
    'Đọc văn bản và chỉ trả về một JSON object hợp lệ, không markdown, không lời dẫn. Không suy đoán; không rõ thì để chuỗi rỗng.',
    'Ngày dùng yyyy-MM-dd nếu văn bản nêu rõ. TrangThai mặc định "Mới tiếp nhận".',
    'Lĩnh vực chọn một trong: Chỉ đạo, điều hành và tổng hợp; Công tác HĐND và UBND; Cải cách hành chính, kiểm soát TTHC và chuyển đổi số; Tư pháp, tiếp công dân và giải quyết đơn thư; Tài chính, ngân sách và tài sản công; Kinh tế, đất đai, xây dựng và môi trường; Văn hóa, xã hội, nội vụ và thi đua; Quốc phòng, an ninh và nội chính.',
    'NoiDungNhiemVu nêu việc cần tham mưu/theo dõi; không tự chỉ định cá nhân nếu văn bản không nêu.',
    'Các khóa: SoKyHieu, NgayTiepNhan, TrichYeu, CoQuanGui, NoiDungNhiemVu, LinhVuc, NguoiChuTri, DonViPhoiHop, NgayGiao, HanXuLy, TrangThai, GhiChuCanXacMinh.',
    'GhiChuCanXacMinh nêu các thông tin còn thiếu cần người dùng kiểm tra. Tên tệp: '+fileName
  ].join('\n');
  var parts=[{text:prompt}];
  if(pdfBytes)parts.push({inline_data:{mime_type:'application/pdf',data:Utilities.base64Encode(pdfBytes)}});
  else parts.push({text:'NỘI DUNG VĂN BẢN DOCX:\n'+String(docText||'').slice(0,80000)});
  var raw=geminiRequest_({contents:[{role:'user',parts:parts}],generationConfig:{temperature:0.1,responseMimeType:'application/json'}},true);
  var obj=parseGeminiJson_(raw);
  ['SoKyHieu','NgayTiepNhan','TrichYeu','CoQuanGui','NoiDungNhiemVu','LinhVuc','NguoiChuTri','DonViPhoiHop','NgayGiao','HanXuLy','TrangThai','GhiChuCanXacMinh'].forEach(function(k){
    if(obj[k]===undefined||obj[k]===null)obj[k]=''; if(typeof obj[k]!=='string')obj[k]=String(obj[k]);
  });
  if(!obj.TrangThai)obj.TrangThai='Mới tiếp nhận';
  return obj;
}
function parseGeminiJson_(s) {
  var x=String(s||'').trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/i,'').trim();
  try{return JSON.parse(x);}catch(e){}
  var a=x.indexOf('{'),b=x.lastIndexOf('}');
  if(a>=0&&b>a)return JSON.parse(x.substring(a,b+1));
  throw new Error('Gemini không trả về JSON hợp lệ.');
}
function getGeminiModel_() {
  return String(PropertiesService.getScriptProperties().getProperty('GEMINI_MODEL')||CONFIG.GEMINI_MODEL_DEFAULT).trim();
}
function geminiRequest_(body,returnText) {
  var key=PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if(!key)throw new Error('Chưa cấu hình GEMINI_API_KEY trong Project Settings > Script Properties.');
  var model=getGeminiModel_();
  if(!/^[a-zA-Z0-9._-]+$/.test(model))throw new Error('GEMINI_MODEL không hợp lệ.');
  var url='https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent';
  var response=UrlFetchApp.fetch(url,{method:'post',contentType:'application/json',headers:{'x-goog-api-key':key},payload:JSON.stringify(body),muteHttpExceptions:true});
  var code=response.getResponseCode(),bodyText=response.getContentText();
  if(code<200||code>=300) {
    var detail=bodyText; try{var e=JSON.parse(bodyText);detail=e.error&&e.error.message?e.error.message:bodyText;}catch(ignore){}
    throw new Error('Gemini API HTTP '+code+' ('+model+'): '+String(detail).slice(0,1000));
  }
  var result=JSON.parse(bodyText),text='';
  if(result.candidates&&result.candidates[0]&&result.candidates[0].content&&result.candidates[0].content.parts)
    text=result.candidates[0].content.parts.map(function(p){return p.text||'';}).join('');
  if(!text)throw new Error('Gemini không trả nội dung phân tích. Kiểm tra hạn mức hoặc thử lại.');
  return returnText?text:text.trim();
}
function folder_() {
  var props=PropertiesService.getScriptProperties(),id=props.getProperty('UPLOAD_FOLDER_ID');
  if(id){try{return DriveApp.getFolderById(id);}catch(e){}}
  var it=DriveApp.getFoldersByName(CONFIG.DRIVE_FOLDER_NAME);
  var f=it.hasNext()?it.next():DriveApp.createFolder(CONFIG.DRIVE_FOLDER_NAME);
  props.setProperty('UPLOAD_FOLDER_ID',f.getId()); return f;
}
function getLogs() {
  var sh=sheet_(CONFIG.SHEETS.LOGS,LOG_HEADERS); if(sh.getLastRow()<2)return [];
  return sh.getDataRange().getValues().slice(1).reverse().slice(0,100).map(function(r){
    return {ThoiGian:val_(r[0]),HanhDong:r[1],TaskID:r[2],NoiDung:r[3],NguoiThucHien:r[4]};
  });
}
function log_(a,id,n,u) {
  try{sheet_(CONFIG.SHEETS.LOGS,LOG_HEADERS).appendRow([fmt_(new Date(),'yyyy-MM-dd HH:mm:ss'),a,id||'',n||'',u||'Người dùng']);}catch(e){}
}
function user_() {try{return Session.getActiveUser().getEmail()||'Người dùng';}catch(e){return 'Người dùng';}}
