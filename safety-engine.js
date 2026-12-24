/* Native MIN WORKS safety document engine: no frame or embedded navigation. */
window.MIN_WORKS_SAFETY_ENGINE=function(root){
const storageKeys=()=>Object.keys(window.localStorage).filter(k=>k.startsWith('SafetyV27:'));



const EMBEDDED_XLSX={"height-work-permit":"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","safety-education-log":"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"};
const OUTPUT_FILES={
  "safety-education-log":{
    excel:"안전보건일지_260916.xlsx",
    pdf:null,
    embeddedExcel:true
  },
  "msds-education-result":{
    excel:"MSDS_교육_결과보고서_승리교회_20260915.xlsx",
    pdf:"MSDS_교육_결과보고서_승리교회_20260915.pdf"
  },
  "height-work-permit":{
    excel:"4-3.고소작업허가서.xlsx",
    pdf:null,
    embeddedExcel:true
  }
};
const OUTPUT_PREVIEWS={"new-hire-training":"assets/safety-previews/new-hire-training.png?v=preview1","worker-safety-pledge":"assets/safety-previews/worker-safety-pledge.png?v=preview1","ppe-register":"assets/safety-previews/ppe-register.png?v=preview1"};
const TEAM_MEMBERS=["유재준", "이우성", "임수범"];
const DOCUMENTS=[{"id": "msds-education-result", "category": "안전서류", "title": "MSDS 교육 결과보고서", "subtitle": "원본 엑셀의 실제 작성 항목을 기준으로 구성했습니다.", "sections": [{"title": "교육 기본정보", "type": "fields", "fields": [{"key": "site", "label": "현장명", "input": "text", "required": true}, {"key": "writeDate", "label": "작성일", "input": "date"}, {"key": "educationName", "label": "교육명", "input": "text", "default": "물질안전보건자료(MSDS) 교육"}, {"key": "educationPeriod", "label": "교육일시", "input": "text", "placeholder": "작성일과 자동 연동", "readonly": true}, {"key": "place", "label": "교육장소", "input": "text"}, {"key": "teacher", "label": "교육담당자", "input": "person"}, {"key": "target", "label": "교육대상", "input": "text", "default": "현장 근로자"}, {"key": "count", "label": "교육인원", "input": "number"}]}, {"title": "교육 내용", "type": "fixedtext", "lines": ["MSDS의 개요 및 주요내용", "현장 사용 화학제품의 유해·위험성 및 건강 유해성", "취급방법 및 보호구 착용 요령", "저장·보관 방법 및 취급 시 주의사항", "누출·화재 등 비상 시 응급조치 방법", "MSDS 비치 장소 및 경고표지 확인"]}, {"title": "교육자료 · 사용물질", "type": "table", "columns": ["연번", "제품명(화학물질명)", "용도", "제조사", "비고"], "rows": 6}, {"title": "교육 결과", "type": "fields", "fields": [{"key": "result", "label": "교육결과", "input": "textarea", "full": true, "default": "위와 같이 물질안전보건자료(MSDS) 교육을 실시하였으며, 교육 대상자 전원 교육을 완료."}]}, {"title": "교육 참석자", "type": "table", "columns": ["연번", "성명", "직종", "비고"], "rows": 10}, {"title": "교육 사진", "type": "photos", "count": 2}]}, {"id": "hot-work-permit", "category": "안전서류", "title": "화기 작업 허가서", "subtitle": "금속 절단·용접·그라인더 등 화기작업 기준으로 작성합니다.", "sections": [{"title": "허가 및 작업정보", "type": "fields", "fields": [{"key": "permit", "label": "허가번호", "input": "text", "placeholder": "예: MIN-260916-01"}, {"key": "writeDate", "label": "작성일", "input": "date"}, {"key": "site", "label": "현장명", "input": "text", "required": true}, {"key": "company", "label": "협력업체명", "input": "text"}, {"key": "writer", "label": "작성자", "input": "person"}, {"key": "workers", "label": "작업인원", "input": "number"}, {"key": "place", "label": "작업장소 (구체적으로)", "input": "text", "full": true}, {"key": "leader", "label": "작업반장 성명", "input": "text"}, {"key": "leaderPhone", "label": "작업반장 연락처", "input": "tel"}, {"key": "firewatch", "label": "화재감시자 성명", "input": "text"}, {"key": "firePhone", "label": "화재감시자 연락처", "input": "tel"}, {"key": "validStart", "label": "허가 유효기간 시작일", "input": "date"}, {"key": "validEnd", "label": "허가 유효기간 종료일", "input": "date"}], "columns": 2}, {"title": "주요 작업내용", "type": "fields", "fields": [{"key": "work", "label": "주요 작업내용", "input": "textarea", "full": true, "default": "금속 구조물 및 철재 프레임 설치를 위한 각파이프·앵글·철판 등의 절단, 그라인딩, 용접 및 조립 작업을 실시한다. 현장 여건에 따라 앵커 고정, 브라켓 설치 및 부분 보강용접 작업을 포함한다."}, {"key": "risk", "label": "주요 잠재위험", "input": "textarea", "full": true, "default": "1. 용접·절단 시 발생하는 불티와 고온의 용융금속으로 인한 화재·화상 위험\n2. 그라인더 및 절단석 파손·비산에 의한 안면·안구 손상 및 베임 위험\n3. 용접광과 스패터에 의한 안구손상 및 피부 화상 위험\n4. 용접기·전선 피복 손상 또는 접지 불량에 의한 감전 위험\n5. 철재 자재의 전도·낙하 및 이동·조립 과정에서 협착·맞음 위험\n6. 용접흄·금속분진 발생에 따른 호흡기 노출 위험\n7. 작업장 주변 가연물 또는 개구부로 비산된 불티에 의한 지연 화재 위험"}, {"key": "measure", "label": "관리대책", "input": "textarea", "full": true, "default": "1. 작업 전 주변 가연물 제거·격리 및 불티방지포를 설치하고 작업구역 내 소화기 2대 이상을 비치한다.\n2. 화재감시자를 배치하고 작업 중 및 작업 종료 후 잔불·훈소 여부를 확인한다.\n3. 용접면·보안경·방염장갑·안전화 등 작업에 적합한 보호구를 착용한다.\n4. 용접기 전격방지장치, 접지상태, 홀더 및 케이블 피복 손상 여부를 작업 전 점검한다.\n5. 그라인더 방호덮개를 설치하고 적정 규격의 절단석·연마석을 사용하며 균열·파손 여부를 사전 확인한다.\n6. 철재 자재는 확실히 고정한 후 절단·용접하고 중량물은 2인 이상 운반하며 작업구역 출입을 통제한다.\n7. 용접흄과 금속분진이 정체되지 않도록 충분히 환기하고 필요 시 적정 호흡보호구를 착용한다."}]}, {"title": "주요 점검사항", "type": "fixedtext", "lines": ["화재감시자 배치 및 작업 종료 시까지 상주 여부", "작업구역 내 가연물 제거 및 불티방지포 설치 여부", "작업반경 내 적정 소화기 비치 여부", "용접기 전격방지장치·접지 및 케이블 피복 상태 이상 여부", "그라인더 방호덮개 설치 및 절단석·연마석 파손 여부", "용접면·보안경·방염장갑·안전화 등 개인보호구 착용 여부", "작업장 환기상태 및 용접흄·금속분진 관리 여부", "작업구역 출입통제 및 철재 자재 전도·낙하 방지조치 여부", "작업 종료 후 잔불·훈소 및 주변 화재위험 재확인"]}, {"title": "검토 · 협의 · 승인", "type": "fields", "fields": [{"key": "reviewer", "label": "검토자 (관리감독자)", "input": "person"}, {"key": "safetyManager", "label": "협의자 (안전관리자)", "input": "person"}, {"key": "approver", "label": "승인자 (공사책임자)", "input": "person"}], "columns": 3}]}, {"id": "trestle-permit", "category": "안전서류", "title": "말비계 작업 허가서", "subtitle": "말비계를 이용한 천장·벽체·도장·마감 등 고소작업 기준으로 작성합니다.", "sections": [{"title": "허가 및 작업정보", "type": "fields", "fields": [{"key": "permit", "label": "허가번호", "input": "text", "placeholder": "예: MIN-260916-01"}, {"key": "writeDate", "label": "작성일", "input": "date"}, {"key": "site", "label": "현장명", "input": "text", "required": true}, {"key": "company", "label": "업체명", "input": "text"}, {"key": "writer", "label": "작성자", "input": "person"}, {"key": "trade", "label": "작업공종", "input": "text"}, {"key": "place", "label": "작업장소", "input": "text"}, {"key": "workers", "label": "작업인원", "input": "number"}, {"key": "leader", "label": "작업반장 성명", "input": "text"}, {"key": "leaderPhone", "label": "작업반장 연락처", "input": "tel"}, {"key": "equipment", "label": "사용장비", "input": "text", "default": "말비계, 안전모, 안전화", "full": true}, {"key": "workStart", "label": "작업 시작일", "input": "date"}, {"key": "workEnd", "label": "작업 종료일", "input": "date"}, {"key": "validStart", "label": "허가 유효기간 시작일", "input": "date"}, {"key": "validEnd", "label": "허가 유효기간 종료일", "input": "date"}], "columns": 2}, {"title": "주요 작업내용", "type": "fields", "fields": [{"key": "work", "label": "주요 작업내용", "input": "textarea", "full": true, "largePermitText": true, "default": "말비계를 이용하여 천장 및 벽체의 경량철골, 석고보드, 도장, 전기·설비 보조, 마감 보수 등의 작업을 실시한다. 작업 전 말비계 상태와 설치 위치를 확인하고, 작업 높이와 작업 범위에 맞게 말비계를 배치한 후 작업한다."}, {"key": "risk", "label": "주요 잠재위험", "input": "textarea", "full": true, "largePermitText": true, "default": "1. 말비계 설치 불량 또는 바닥 단차·요철로 인한 비계 전도 및 작업자 추락 위험\n2. 작업발판 폭 부족, 발판 파손 또는 발판 위 이동 중 균형 상실에 의한 추락 위험\n3. 말비계 위에서 무리한 자세로 작업하거나 상체를 과도하게 내밀어 발생하는 추락 위험\n4. 공구·자재 낙하로 인한 하부 작업자 맞음 위험\n5. 말비계 이동 중 작업자 탑승 또는 주변 장애물 충돌에 의한 전도·협착 위험\n6. 개구부·계단·단부 인접 장소에서 작업 시 추락 위험\n7. 2대 이상의 말비계에 발판을 걸쳐 사용하는 등 부적정 사용으로 인한 붕괴·추락 위험"}, {"key": "measure", "label": "안전조치사항", "input": "textarea", "full": true, "largePermitText": true, "default": "1. 작업 전 말비계 다리, 연결부, 발판의 변형·파손 및 고정상태를 점검한다.\n2. 평탄하고 견고한 바닥에 설치하고 바닥 단차·개구부·계단 등 불안정한 장소에는 설치하지 않는다.\n3. 작업발판은 수평을 유지하고 작업자가 안전하게 작업할 수 있도록 충분한 폭을 확보한다.\n4. 말비계 위에서는 과도하게 몸을 내밀지 않으며 작업 위치 변경 시 내려와서 말비계를 이동한다.\n5. 작업자를 태운 상태에서 말비계를 이동하지 않는다.\n6. 공구와 자재는 낙하하지 않도록 정리·고정하고 하부 작업구역은 출입을 통제한다.\n7. 안전모·안전화 등 개인보호구를 착용하고 필요 시 추가 추락방지조치를 실시한다.\n8. 말비계를 임의 개조하거나 2대 이상의 말비계에 발판을 걸쳐 사용하지 않는다."}]}, {"title": "주요 점검사항", "type": "fixedtext", "lines": ["말비계 다리·연결부·발판의 변형, 파손 및 체결상태 이상 여부", "설치 바닥의 평탄성·견고성 및 단차·요철·개구부 존재 여부", "작업발판의 수평 유지 및 작업에 필요한 충분한 폭 확보 여부", "말비계 상부에서 과도하게 몸을 내밀거나 무리한 자세로 작업하지 않는지 여부", "작업자 탑승 상태에서 말비계를 이동하지 않는지 여부", "공구·자재 낙하방지 및 하부 작업구역 출입통제 여부", "안전모·안전화 등 개인보호구 착용 여부", "개구부·계단·단부 인접 장소 작업 시 추가 추락방지조치 여부", "말비계 임의 개조 또는 2대 이상 연결·걸침 사용 여부", "작업 종료 후 말비계 정리 및 통행 방해 없는 안전한 장소 보관 여부"]}, {"title": "검토 · 협의 · 승인", "type": "fields", "fields": [{"key": "reviewer", "label": "검토자 (관리감독자)", "input": "person"}, {"key": "safetyManager", "label": "협의자 (안전관리자)", "input": "person"}, {"key": "reviewOpinion", "label": "검토의견", "input": "textarea", "full": true}, {"key": "approver", "label": "승인자 (공사책임자)", "input": "person"}], "columns": 3}]}, {"id": "height-work-permit", "category": "안전서류", "title": "고소 작업 허가서", "subtitle": "회사 화기·말비계 허가서 구조와 공개 안전작업허가서 기준을 반영한 고소작업 전용 양식입니다.", "sections": [{"title": "허가 및 작업정보", "type": "fields", "columns": 2, "fields": [{"key": "permit", "label": "허가번호", "input": "text", "placeholder": "예: MIN-260916-01"}, {"key": "writeDate", "label": "작성일", "input": "date"}, {"key": "site", "label": "현장명", "input": "text", "required": true}, {"key": "company", "label": "업체명", "input": "text"}, {"key": "writer", "label": "작성자", "input": "person"}, {"key": "trade", "label": "작업공종", "input": "text"}, {"key": "place", "label": "작업장소", "input": "text"}, {"key": "workers", "label": "작업인원", "input": "number"}, {"key": "leader", "label": "작업반장 성명", "input": "text"}, {"key": "leaderPhone", "label": "작업반장 연락처", "input": "tel"}, {"key": "workHeight", "label": "작업높이 / 작업구간", "input": "text"}, {"key": "equipment", "label": "사용장비", "input": "text", "full": true, "placeholder": "예: 고소작업대, 이동식비계, 사다리, 말비계 등"}, {"key": "workStart", "label": "작업 시작일", "input": "date"}, {"key": "workEnd", "label": "작업 종료일", "input": "date"}, {"key": "validStart", "label": "허가 유효기간 시작일", "input": "date"}, {"key": "validEnd", "label": "허가 유효기간 종료일", "input": "date"}]}, {"title": "주요 작업내용", "type": "fields", "fields": [{"key": "work", "label": "주요 작업내용", "input": "textarea", "full": true, "largePermitText": true, "default": "고소작업대·이동식비계·사다리·말비계 등 작업발판을 사용하여 천장, 벽체, 설비, 전기, 도장 및 마감 보수 작업을 실시한다. 작업 전 작업높이와 작업구간, 사용장비 상태를 확인하고 작업반경 내 출입통제 후 작업한다."}, {"key": "risk", "label": "주요 잠재위험", "input": "textarea", "full": true, "largePermitText": true, "default": "1. 작업발판·고소작업대·비계의 설치 불량 또는 파손으로 인한 추락 위험\n2. 개구부·단부 및 안전난간 미설치 구간에서의 추락 위험\n3. 안전대 미착용 또는 부적절한 체결로 인한 추락 위험\n4. 고소작업대 이동·전도 또는 아웃트리거 미설치에 따른 전도·협착 위험\n5. 사다리·말비계의 미끄럼·전도 및 부적정 사용으로 인한 추락 위험\n6. 공구·자재 낙하로 인한 하부 작업자 맞음 위험\n7. 전선·설비와의 간섭 또는 충전부 접근에 따른 감전 위험\n8. 작업구역 내 장애물·자재 적치로 인한 넘어짐 및 작업동선 간섭 위험"}, {"key": "measure", "label": "안전조치사항", "input": "textarea", "full": true, "largePermitText": true, "default": "1. 작업 전 작업발판·비계·고소작업대의 구조, 체결부, 바퀴 및 제동장치 상태를 점검한다.\n2. 추락 위험 구간에는 안전난간·중간난간·발끝막이판 또는 적정 방호조치를 설치한다.\n3. 추락 위험이 있는 경우 안전대를 착용하고 견고한 구조물 또는 생명줄에 체결한다.\n4. 고소작업대 사용 시 아웃트리거, 브레이크, 비상정지장치 및 과상승방지장치 상태를 확인한다.\n5. 사다리·말비계는 평탄하고 견고한 바닥에 설치하며 이동 시 작업자가 탑승하지 않는다.\n6. 공구·자재는 낙하하지 않도록 고정하고 하부 작업구역을 출입통제한다.\n7. 작업구간 주변 전선·설비 간섭을 확인하고 감전 위험이 있는 경우 절연·차단 등 필요한 조치를 실시한다.\n8. 관리감독자 지휘하에 작업하고 작업 중 작업조건이 변경되면 작업을 중지한 뒤 재점검한다."}]}, {"title": "주요 점검사항", "type": "fixedtext", "lines": ["작업발판·비계·고소작업대의 구조 및 설치 상태 이상 여부", "작업대 안전난간·중간난간·발끝막이판 설치 여부", "개구부·단부 등 추락 위험부 방호조치 여부", "안전대 착용 및 견고한 구조물·생명줄 체결 여부", "고소작업대 아웃트리거·브레이크·비상정지장치 등 작동상태", "이동식 사다리·말비계 사용 시 전도·미끄럼 방지 및 2인 1조 여부", "공구·자재 낙하방지 및 하부 작업구역 출입통제 여부", "전선·설비 간섭, 감전 위험 및 작업구역 주변 정리정돈 여부"]}, {"title": "검토 · 협의 · 승인", "type": "fields", "columns": 3, "fields": [{"key": "reviewer", "label": "검토자 (관리감독자)", "input": "person"}, {"key": "safetyManager", "label": "협의자 (안전관리자)", "input": "person"}, {"key": "approver", "label": "승인자 (공사책임자)", "input": "person"}]}]}, {"id": "safety-education-log", "category": "안전서류", "title": "안전 교육 일지", "subtitle": "업로드한 안전보건일지 Excel 원본의 작성 칸을 기준으로 구성했습니다.", "sections": [{"title": "현장 기본정보", "type": "fields", "columns": 3, "fields": [{"key": "site", "label": "현장명", "input": "text", "required": true, "full": true}, {"key": "workDate", "label": "일자", "input": "date"}, {"key": "weather", "label": "날씨", "input": "select", "options": ["", "맑음", "흐림", "비", "눈", "기타"]}, {"key": "temperature", "label": "기온(℃)", "input": "number"}]}, {"title": "인원현황", "type": "fields", "columns": 5, "fields": [{"key": "staff_employee", "label": "직원", "input": "number"}, {"key": "staff_worker", "label": "작업근로자", "input": "number"}, {"key": "staff_direct", "label": "직영", "input": "number"}, {"key": "staff_outsource", "label": "외주", "input": "number"}, {"key": "staff_total", "label": "계", "input": "number"}]}, {"title": "무재해 시간", "type": "fields", "columns": 2, "fields": [{"key": "noaccident_today", "label": "당일", "input": "number"}, {"key": "noaccident_total", "label": "누계", "input": "number"}]}, {"title": "안전사고", "type": "fields", "columns": 3, "fields": [{"key": "human_accident", "label": "인적", "input": "number"}, {"key": "property_accident", "label": "물적", "input": "number"}, {"key": "accident_total", "label": "계", "input": "number"}]}, {"title": "손실금액", "type": "fields", "columns": 2, "fields": [{"key": "loss_today", "label": "당일", "input": "number"}, {"key": "loss_total", "label": "누계", "input": "number"}]}, {"title": "현장소장 지시사항", "type": "fields", "fields": [{"key": "site_manager_instruction", "label": "지시사항", "input": "textarea", "full": true, "largeLogText": true}]}, {"title": "안전보건 담당자 건의사항", "type": "fields", "fields": [{"key": "safety_suggestion", "label": "건의사항", "input": "textarea", "full": true, "largeLogText": true}]}, {"title": "금일 안전 교육사항", "type": "fields", "columns": 4, "fields": [{"key": "edu_target", "label": "대상", "input": "text", "default": "작업근로자", "readonly": true}, {"key": "edu_count", "label": "인원", "input": "number"}, {"key": "edu_time", "label": "시간", "input": "text", "default": "07:30 ~ 08:00", "readonly": true}, {"key": "edu_teacher", "label": "교육자", "input": "person"}, {"key": "edu_content", "label": "내용", "input": "textarea", "full": true, "largeLogText": true}]}, {"title": "주간 공종별 위험 사항 관리", "type": "riskRows", "rows": 1, "note": "공종명을 입력하면 공종에 맞는 주요 위험사항이 자동 추천됩니다. 추천내용은 직접 수정할 수 있습니다."}, {"title": "비고", "type": "fields", "fields": [{"key": "remark", "label": "비고", "input": "textarea", "full": true, "largeLogText": true}]}]}, {"id": "tbm-minutes", "category": "수시서류", "title": "TBM 회의록", "subtitle": "TBM 일시·날씨·업체정보 및 작업내용을 작성하는 회의록입니다.", "sections": [{"title": "일시", "type": "fields", "columns": 2, "fields": [{"key": "tbmDate", "label": "날짜", "input": "date"}, {"key": "tbmTime", "label": "시간", "input": "text", "default": "07:50 ~ 08:00", "readonly": true}]}, {"title": "날씨", "type": "fields", "columns": 2, "fields": [{"key": "weather", "label": "날씨", "input": "select", "options": ["", "맑음", "흐림", "비", "눈", "기타"]}, {"key": "temperature", "label": "기온(℃)", "input": "number"}]}, {"title": "현장 및 업체정보", "type": "fields", "columns": 2, "fields": [{"key": "site", "label": "현장명", "input": "text", "required": true}, {"key": "company", "label": "업체명", "input": "text", "default": "(주)민커뮤니케이션", "readonly": true}]}, {"title": "TBM 장소", "type": "fields", "fields": [{"key": "place", "label": "장소", "input": "text", "default": "현장 내 집합소", "full": true}]}, {"title": "작업명", "type": "fields", "fields": [{"key": "workName", "label": "작업명", "input": "text", "full": true}]}, {"title": "작업 내용 및 TBM 전달 내용", "type": "fields", "fields": [{"key": "tbmContent", "label": "내용", "input": "textarea", "full": true, "largeLogText": true}]}, {"title": "비고", "type": "fields", "fields": [{"key": "remark", "label": "비고", "input": "textarea", "full": true, "largeLogText": true}]}]}, {"id": "new-hire-training", "category": "출력 서류", "title": "신규채용자 교육이수", "subtitle": "회사 원본 출력서류 미리보기입니다.", "sections": [], "previewOnly": true}, {"id": "worker-safety-pledge", "category": "출력 서류", "title": "근로자 안전 서약서", "subtitle": "회사 원본 출력서류 미리보기입니다.", "sections": [], "previewOnly": true}, {"id": "ppe-register", "category": "출력 서류", "title": "개인 보호구 지급대장", "subtitle": "회사 원본 출력서류 미리보기입니다.", "sections": [], "previewOnly": true}, {"id": "safety-cost-statement", "category": "안전서류", "title": "안전관리비 사용내역서", "subtitle": "원본 Excel의 5개 시트 구조에 맞춰 페이지별로 작성·증빙 첨부합니다.", "sections": [], "specialRenderer": "safetyCost"}];
DOCUMENTS.push({id:"risk-assessment",title:"위험성평가표",category:"안전서류",sections:[]});
DOCUMENTS.push({id:"photo-ledger-pro-v1",title:"사진대지 작성",category:"현장서류",sections:[]});
const DOC_MAP=Object.fromEntries(DOCUMENTS.map(d=>[d.id,d]));
const paper=root.querySelector('[data-safety-id="paper"]');
const status=root.querySelector('[data-safety-id="status"]');
// 퇴사자 이름이 작성 중이던 서류에 남아 있으면 한 번 비웁니다. 공개 코드에 이름을 적지 않으려고 바꾼 숫자로만 비교합니다.
(()=>{
 const DONE='minWorksNameCleanV145',GONE=149933957;
 if(localStorage.getItem(DONE))return;
 const hash=text=>{let n=5381;for(const c of text)n=(Math.imul(n,33)^c.charCodeAt(0))>>>0;return n};
 const isGone=value=>typeof value==='string'&&/^.{3}\s*(소장|부장|차장|과장|대리|주임|사원|이사|상무|대표|실장|팀장|반장)?$/.test(value.trim())&&hash(value.trim().slice(0,3))===GONE;
 let changed=false;
 const clean=value=>{
  if(isGone(value)){changed=true;return ''}
  if(Array.isArray(value))return value.map(clean);
  if(value&&typeof value==='object'){
   // TBM 참석자는 서명도 함께 지웁니다.
   if(Array.isArray(value.names)&&Array.isArray(value.signs))value.names.forEach((name,i)=>{if(isGone(name))value.signs[i]=null});
   for(const key of Object.keys(value))value[key]=clean(value[key]);
  }
  return value;
 };
 try{
  for(const key of Object.keys(localStorage).filter(key=>/^SafetyV27:(Draft:|Form06:|TBMToolV23$)/.test(key)||key==='riskAssessmentSharedHtml')){
   let saved;try{saved=JSON.parse(localStorage.getItem(key))}catch{continue}
   changed=false;saved=clean(saved);
   if(changed)localStorage.setItem(key,JSON.stringify(saved));
  }
  localStorage.setItem(DONE,'1');
 }catch(error){console.warn('Saved name cleanup skipped',error)}
})();
let currentId=localStorage.getItem('SafetyV27:Current');
if(!currentId||!DOC_MAP[currentId]) currentId='msds-education-result';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const storageKey=()=>`SafetyV27:Draft:${currentId}`;

function renderPersonField(field){
  return `<label class="field ${field.full?'full':''}">
    <span>${esc(field.label)}${field.required?' *':''}</span>
    <select data-key="${esc(field.key)}">
      <option value="">선택하세요</option>
      ${TEAM_MEMBERS.map(name=>`<option value="${esc(name)}">${esc(name)}</option>`).join('')}
    </select>
  </label>`;
}

function renderFields(section){
  const cols=Number(section.columns)||2;
  return `<div class="field-grid field-grid-${cols}">${(section.fields||[]).map(field=>{
    if(field.input==='person') return renderPersonField(field);
    if(field.input==='textarea'){
    const largePermit=(currentId==='hot-work-permit' && ['work','risk','measure'].includes(field.key)) || field.largePermitText===true;
    const largeLog=field.largeLogText===true;
    const textareaClass=[largePermit?'hot-large-textarea':'',largeLog?'safety-log-textarea':''].filter(Boolean).join(' ');
    return `<label class="field ${field.full?'full':''}"><span>${esc(field.label)}${field.required?' *':''}</span><textarea class="${textareaClass}" data-key="${esc(field.key)}" data-has-default="${field.default?'1':'0'}" placeholder="${esc(field.placeholder||'')}">${esc(field.default||'')}</textarea></label>`;
  }
    if(field.input==='select') return `<label class="field ${field.full?'full':''}"><span>${esc(field.label)}${field.required?' *':''}</span><select data-key="${esc(field.key)}">${(field.options||[]).map(x=>`<option>${esc(x)}</option>`).join('')}</select></label>`;
    return `<label class="field ${field.full?'full':''}"><span>${esc(field.label)}${field.required?' *':''}</span><input data-key="${esc(field.key)}" data-has-default="${field.default?'1':'0'}" type="${esc(field.input||'text')}" value="${esc(field.default||'')}" placeholder="${esc(field.placeholder||'')}" ${field.readonly?'readonly':''}></label>`;
  }).join('')}</div>`;
}
function renderChecklist(section){return `<div class="check-list">${(section.items||[]).map(item=>`<label class="check"><input data-key="${esc(item.key)}" type="checkbox"><span><b>${esc(item.label)}</b><small>${esc(item.help||'')}</small></span></label>`).join('')}</div>`;}
function renderFixedText(section){
  return `<div class="fixed-text">${(section.lines||[]).map(line=>`<div class="fixed-line"><span class="fixed-bullet">•</span><span>${esc(line)}</span></div>`).join('')}</div>`;
}
function renderPhotos(section,index){
  const count=Math.max(1,Number(section.count)||2);
  return `<div class="photo-grid">${Array.from({length:count},(_,i)=>`
    <div class="photo-slot" data-photo-slot="${i}">
      <input type="file" accept="image/*" data-photo-input="${i}">
      <label class="photo-label" for="photo_${index}_${i}">
        <span><b>사진 ${i+1}</b>클릭해서 교육사진을 선택하세요.</span>
      </label>
      <img class="photo-preview" data-photo-preview="${i}" alt="교육사진 ${i+1}">
      <div class="photo-actions">
        <button type="button" data-photo-change="${i}">사진 변경</button>
        <button type="button" data-photo-remove="${i}">삭제</button>
      </div>
    </div>`).join('')}</div>`;
}
function renderTable(section,sectionIndex){
 const cols=section.columns||[],rows=Math.max(1,Number(section.rows)||1);
 return `<div class="table-wrap"><table><thead><tr>${cols.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${Array.from({length:rows},(_,r)=>`<tr>${cols.map((_,c)=>`<td><input data-key="table_${sectionIndex}_${r}_${c}" aria-label="${esc(cols[c])} ${r+1}"></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}


function numberValue(key){
  const el=paper.querySelector(`[data-key="${key}"]`);
  if(!el) return 0;
  const n=Number(el.value.replace(/,/g,''));
  return Number.isFinite(n)?n:0;
}

function setCalculatedValue(key,value){
  const el=paper.querySelector(`[data-key="${key}"]`);
  if(!el) return;
  el.value=String(value);
}

function updateSafetyLogTotals(){
  if(currentId!=='safety-education-log') return;

  const staffTotal=
    numberValue('staff_employee')+
    numberValue('staff_worker')+
    numberValue('staff_direct')+
    numberValue('staff_outsource');
  setCalculatedValue('staff_total',staffTotal);

  const accidentTotal=
    numberValue('human_accident')+
    numberValue('property_accident');
  setCalculatedValue('accident_total',accidentTotal);
}

function wireSafetyLogTotals(){
  if(currentId!=='safety-education-log') return;

  const sourceKeys=[
    'staff_employee','staff_worker','staff_direct','staff_outsource',
    'human_accident','property_accident'
  ];

  sourceKeys.forEach(key=>{
    const el=paper.querySelector(`[data-key="${key}"]`);
    if(!el) return;
    const update=()=>{
      updateSafetyLogTotals();
      saveDraft();
    };
    el.addEventListener('input',update);
    el.addEventListener('change',update);
  });

  ['staff_total','accident_total'].forEach(key=>{
    const el=paper.querySelector(`[data-key="${key}"]`);
    if(el){
      el.readOnly=true;
      el.tabIndex=-1;
    }
  });

  updateSafetyLogTotals();
}

const SAFETY_RISK_LIBRARY=[
  {keys:['철거','해체'],
   risk:'철거물 낙하·비산에 의한 맞음/베임, 구조물 또는 마감재 전도, 분진 발생 및 작업구역 내 걸림·넘어짐 위험',
   action:'철거구역 출입을 통제하고 철거 순서를 사전 확인한다. 비산·낙하 방지조치를 실시하고 보안경·방진마스크·안전모 등 보호구를 착용하며, 철거물은 즉시 정리하여 통로를 확보한다.'},
  {keys:['금속','용접','절단','그라인더','철물','갈바'],
   risk:'절단·그라인딩 중 비산물에 의한 안구·안면 손상, 철재 자재 전도·낙하, 용접·절단 불티에 의한 화재·화상 및 전동공구 감전 위험',
   action:'절단기·그라인더 방호덮개와 전선 상태를 점검하고 보안경·방염장갑 등 보호구를 착용한다. 철재는 확실히 고정하고 불티방지포 및 소화기를 배치하며 작업구역 출입을 통제한다.'},
  {keys:['목공','목재','합판','mdf'],
   risk:'원형톱·절단기 사용 중 베임·절단, 목재 및 공구 낙하, 분진 흡입, 자재 운반 중 협착·근골격계 부담 위험',
   action:'원형톱·절단기 방호장치와 날 상태를 작업 전 점검하고 자재를 고정한 후 절단한다. 보안경·방진마스크를 착용하고 중량 자재는 2인 이상 운반하며 작업구역을 정리한다.'},
  {keys:['경량','석고','벽체'],
   risk:'경량철골·석고보드 운반 및 설치 중 전도·낙하·협착, 절단면 베임, 상부 작업 시 추락 및 분진 발생 위험',
   action:'철골과 석고보드는 넘어지지 않도록 적정하게 적재·고정하고 운반 시 2인 작업을 실시한다. 절단 시 보호구를 착용하고 상부 작업은 안전한 작업발판을 사용하며 하부 출입을 통제한다.'},
  {keys:['천장','텍스','흡음'],
   risk:'말비계·사다리 사용 중 추락, 천장재 및 공구 낙하, 상향작업으로 인한 근골격계 부담 및 분진 노출 위험',
   action:'말비계·사다리의 설치상태를 확인하고 불안정한 장소에는 설치하지 않는다. 공구·자재 낙하방지 조치를 실시하고 하부 출입을 통제하며 보안경·안전모 등 보호구를 착용한다.'},
  {keys:['도장','페인트','락카','도색'],
   risk:'유기용제·도료 증기 및 분진 노출, 환기불량에 따른 건강장해, 인화성 물질에 의한 화재, 고소부 도장 시 추락 위험',
   action:'작업장 환기를 충분히 실시하고 필요 시 방독·방진마스크를 착용한다. 인화성 물질은 화기와 격리 보관하고 소화기를 비치하며 고소부 작업 시 안전한 작업발판을 사용한다.'},
  {keys:['타일','미장','조적'],
   risk:'타일·몰탈 운반 중 근골격계 부담, 타일 절단 시 비산·분진 및 베임, 습윤 바닥 미끄러짐, 자재 적재 불량에 따른 전도 위험',
   action:'타일 절단 시 보안경·방진마스크를 착용하고 절단기 상태를 점검한다. 중량 자재는 적정 인원으로 운반하고 자재를 안정적으로 적재하며 젖은 바닥과 통로를 수시로 정리한다.'},
  {keys:['방수','우레탄','에폭시'],
   risk:'유기용제 및 화학물질 증기 노출, 밀폐·환기불량, 인화성 물질 화재, 도포면 미끄러짐 및 피부 접촉 위험',
   action:'MSDS를 확인하고 충분한 환기와 적정 호흡보호구·보호장갑을 사용한다. 화기 사용을 통제하고 인화성 자재를 격리 보관하며 도포구역 출입을 제한하고 미끄럼에 주의한다.'},
  {keys:['전기','배선','조명','led'],
   risk:'활선 또는 오결선에 의한 감전, 사다리·말비계 사용 중 추락, 전동공구 사용 중 베임·감전, 케이블로 인한 걸림 위험',
   action:'작업 전 전원 차단 및 무전압 상태를 확인하고 절연보호구와 적정 공구를 사용한다. 사다리·말비계 상태를 점검하고 임시배선과 케이블은 통행에 방해되지 않도록 정리한다.'},
  {keys:['설비','배관','소방','덕트','냉난방'],
   risk:'배관·덕트 및 장비 운반·설치 중 낙하·협착, 천장부 작업 시 추락, 절단공구 사용 중 베임, 누수·잔압에 의한 돌발 위험',
   action:'배관·덕트·장비는 운반 및 설치 시 확실히 지지·고정하고 중량물은 적정 인원으로 취급한다. 작업 전 잔압·전원을 확인하고 고소작업 시 안전한 작업발판과 낙하방지 조치를 실시한다.'},
  {keys:['가구','집기','수장'],
   risk:'가구·판재 운반 중 전도·협착 및 근골격계 부담, 전동공구 사용 중 베임, 설치물 낙하 및 작업구역 내 걸림 위험',
   action:'가구·판재는 전도되지 않도록 보관하고 중량물은 2인 이상 운반한다. 전동공구 상태를 점검하고 설치물은 확실히 고정하며 자재·공구를 수시로 정리해 통로를 확보한다.'},
  {keys:['유리','창호','샷시'],
   risk:'유리 파손 및 날카로운 절단면에 의한 베임, 유리·창호 운반 중 전도·낙하·협착, 개구부 인접 작업 시 추락 위험',
   action:'유리 운반용 보호장갑과 안전화를 착용하고 적정 인원으로 운반한다. 유리와 창호는 전도되지 않도록 고정하고 개구부 주변에는 추락방지 및 출입통제 조치를 실시한다.'},
  {keys:['필름','도배','시트'],
   risk:'사다리·말비계 사용 중 추락, 커터칼 사용 중 베임, 접착제 증기 노출, 바닥 보양재 등에 의한 걸림·넘어짐 위험',
   action:'사다리·말비계를 평탄한 바닥에 설치하고 무리한 자세 작업을 금지한다. 커터칼 사용 시 절단방향을 관리하고 환기를 실시하며 보양재와 자재는 통로를 막지 않도록 정리한다.'},
  {keys:['바닥','카펫','데코타일','oa'],
   risk:'바닥재 절단 중 베임, 접착제·분진 노출, 자재 운반 중 근골격계 부담, 시공구간 단차 및 자재 적치로 인한 걸림·넘어짐 위험',
   action:'바닥재 절단 시 적정 공구와 보호구를 사용하고 접착제 사용 구간은 환기한다. 자재는 통로와 분리하여 적재하고 시공구간 단차·개구부를 표시하며 수시로 정리정돈한다.'},
  {keys:['고소','고소작업대','렌탈'],
   risk:'작업대 또는 단부에서의 추락, 장비 전도·충돌, 상부 공구·자재 낙하, 이동 중 주변 구조물과의 협착 위험',
   action:'장비 작업 전 점검과 지반 상태를 확인하고 안전대 등 추락방지 보호구를 착용한다. 작업반경을 통제하고 상부 자재·공구 낙하방지 조치를 실시하며 작업자 탑승 상태의 부적정 이동을 금지한다.'},
  {keys:['말비계','비계'],
   risk:'말비계·작업발판 설치불량 또는 바닥 요철에 의한 전도·추락, 공구·자재 낙하, 작업자 탑승 상태 이동에 따른 사고 위험',
   action:'말비계 다리·연결부·발판을 점검하고 평탄하고 견고한 바닥에 설치한다. 작업자를 태운 상태에서 이동하지 않으며 공구·자재 낙하방지와 하부 출입통제를 실시한다.'},
  {keys:['사다리'],
   risk:'사다리 미끄러짐·전도 및 승강 중 추락, 상부에서 무리한 자세 작업, 공구·자재 낙하 위험',
   action:'사다리의 미끄럼방지 상태와 설치각도를 확인하고 필요 시 2인 1조로 작업한다. 상부에서 몸을 과도하게 내밀지 않으며 공구·자재를 안전하게 보관하고 하부 출입을 통제한다.'},
  {keys:['운반','양중','자재'],
   risk:'자재 낙하·전도 및 이동 중 협착·맞음, 중량물 취급에 따른 근골격계 부담, 이동동선 장애물에 의한 걸림·넘어짐 위험',
   action:'운반경로와 적재상태를 사전 확인하고 중량물은 적정 인원 또는 운반장비를 사용한다. 자재 낙하·전도 방지조치를 실시하고 신호수를 배치하며 이동동선을 확보한다.'},
  {keys:['청소','정리','폐기물'],
   risk:'폐기물의 날카로운 면에 의한 베임·찔림, 분진 흡입, 젖은 바닥 미끄러짐, 폐기물 운반 중 근골격계 부담 위험',
   action:'절단면이 있는 폐기물은 장갑을 착용해 분리수거하고 분진 발생 시 마스크를 사용한다. 젖은 바닥은 즉시 정리하고 폐기물은 통로를 막지 않도록 수시로 반출한다.'}
]

function findSafetyRiskItem(trade){
  const text=(trade||'').trim().toLowerCase();
  if(!text) return null;
  return SAFETY_RISK_LIBRARY.find(item=>item.keys.some(k=>text.includes(k.toLowerCase())))||null;
}

function suggestSafetyRisk(trade){
  const found=findSafetyRiskItem(trade);
  return found ? found.risk : '작업구역 내 자재·공구로 인한 걸림·넘어짐 및 낙하·맞음, 작업방법 또는 장비 사용 부주의에 따른 협착·베임 등의 위험';
}

function suggestSafetyAction(trade){
  const found=findSafetyRiskItem(trade);
  return found ? found.action : '작업 전 작업방법과 장비 상태를 점검하고 작업구역을 정리·통제한다. 해당 작업에 적합한 개인보호구를 착용하며 자재·공구의 낙하·전도 및 작업자 협착·베임 위험을 예방할 수 있도록 안전조치를 실시한다.';
}

function safetyRiskRowCount(){
  const raw=localStorage.getItem(`SafetyV27:RiskRows:${currentId}`);
  return Math.max(1,Number(raw)||1);
}

function riskPersonOptions(){
  return `<option value="">선택하세요</option>${TEAM_MEMBERS.map(name=>`<option value="${esc(name)}">${esc(name)}</option>`).join('')}`;
}

function renderRiskRows(section,sectionIndex){
  const count=safetyRiskRowCount();
  const rows=Array.from({length:count},(_,r)=>`
    <div class="risk-row" data-risk-row="${r}">
      <label class="risk-row-field">
        <span>공종명</span>
        <input type="text" data-key="risk_${sectionIndex}_${r}_trade" data-risk-trade="${r}" placeholder="예: 금속공사">
      </label>
      <label class="risk-row-field">
        <span>위험사항</span>
        <textarea data-key="risk_${sectionIndex}_${r}_hazard" data-risk-hazard="${r}" placeholder="공종명을 입력하면 자동 추천됩니다."></textarea>
        <small class="risk-auto-note">자동 추천 후 직접 수정 가능</small>
      </label>
      <label class="risk-row-field">
        <span>담당자</span>
        <select data-key="risk_${sectionIndex}_${r}_manager">${riskPersonOptions()}</select>
      </label>
      <label class="risk-row-field">
        <span>내용</span>
        <textarea data-key="risk_${sectionIndex}_${r}_content" placeholder="조치내용 또는 관리내용 입력"></textarea>
      </label>
      <button type="button" class="risk-remove" data-risk-remove="${r}" title="행 삭제">×</button>
    </div>`).join('');

  return `<div class="risk-rows-wrap" data-risk-section="${sectionIndex}">${rows}</div>
    <button type="button" class="risk-add" data-risk-add="${sectionIndex}">+ 공정 추가</button>`;
}

function addSafetyRiskRow(sectionIndex){
  const count=safetyRiskRowCount()+1;
  localStorage.setItem(`SafetyV27:RiskRows:${currentId}`,String(count));
  const current=values();
  localStorage.setItem(storageKey(),JSON.stringify(current));
  render();
  status.textContent='공정 작성칸을 추가했습니다.';
}

function removeSafetyRiskRow(rowIndex){
  const count=safetyRiskRowCount();
  if(count<=1) return;
  const rows=[];
  for(let r=0;r<count;r++){
    if(r===rowIndex) continue;
    rows.push({
      trade:paper.querySelector(`[data-key="risk_8_${r}_trade"]`)?.value||'',
      hazard:paper.querySelector(`[data-key="risk_8_${r}_hazard"]`)?.value||'',
      manager:paper.querySelector(`[data-key="risk_8_${r}_manager"]`)?.value||'',
      content:paper.querySelector(`[data-key="risk_8_${r}_content"]`)?.value||''
    });
  }
  localStorage.setItem(`SafetyV27:RiskRows:${currentId}`,String(rows.length));
  const draft=JSON.parse(localStorage.getItem(storageKey())||'{}');
  Object.keys(draft).filter(k=>k.startsWith('risk_8_')).forEach(k=>delete draft[k]);
  rows.forEach((row,r)=>{
    draft[`risk_8_${r}_trade`]=row.trade;
    draft[`risk_8_${r}_hazard`]=row.hazard;
    draft[`risk_8_${r}_manager`]=row.manager;
    draft[`risk_8_${r}_content`]=row.content;
  });
  localStorage.setItem(storageKey(),JSON.stringify(draft));
  render();
  status.textContent='공정 작성칸을 삭제했습니다.';
}

function wireSafetyRiskRows(){
  if(currentId!=='safety-education-log') return;

  paper.querySelectorAll('[data-risk-trade]').forEach(input=>{
    const r=input.dataset.riskTrade;
    const hazard=paper.querySelector(`[data-risk-hazard="${r}"]`);
    const content=paper.querySelector(`[data-key="risk_8_${r}_content"]`);
    const apply=()=>{
      if(!hazard) return;

      const riskSuggestion=suggestSafetyRisk(input.value);
      const previousRiskAuto=hazard.dataset.autoValue||'';
      if(!hazard.value.trim() || hazard.value===previousRiskAuto){
        hazard.value=riskSuggestion;
        hazard.dataset.autoValue=riskSuggestion;
      }

      if(content){
        const actionSuggestion=suggestSafetyAction(input.value);
        const previousActionAuto=content.dataset.autoValue||'';
        if(!content.value.trim() || content.value===previousActionAuto){
          content.value=actionSuggestion;
          content.dataset.autoValue=actionSuggestion;
        }
      }

      saveDraft();
    };
    input.addEventListener('change',apply);
    input.addEventListener('blur',apply);
  });

  paper.querySelectorAll('[data-risk-add]').forEach(btn=>{
    btn.addEventListener('click',()=>addSafetyRiskRow(Number(btn.dataset.riskAdd)));
  });

  paper.querySelectorAll('[data-risk-remove]').forEach(btn=>{
    btn.addEventListener('click',()=>removeSafetyRiskRow(Number(btn.dataset.riskRemove)));
  });
}

function renderSection(section,index){
 let body='';
 if(section.type==='fields') body=renderFields(section);
 else if(section.type==='checklist') body=renderChecklist(section);
 else if(section.type==='table') body=renderTable(section,index);
 else if(section.type==='riskRows') body=renderRiskRows(section,index);
 else if(section.type==='fixedtext') body=renderFixedText(section);
 else if(section.type==='photos') body=renderPhotos(section,index);
 else body='<div class="empty-state">내용을 입력하세요.</div>';
 return `<section class="section"><div class="section-title"><span class="section-no">${index+1}</span><h3>${esc(section.title)}</h3></div>${section.note?`<p class="section-note">${esc(section.note)}</p>`:''}${body}</section>`;
}


const SAFETY_COST_CATEGORIES=[
  {id:1,name:'1. 안전관리자 등 인건비 및 각종업무수당'},
  {id:2,name:'2. 안전시설비 등'},
  {id:3,name:'3. 개인보호구 및 안전장구 구입비 등'},
  {id:4,name:'4. 안전진단비 등'},
  {id:5,name:'5. 안전보건 교육비 및 행사비 등'},
  {id:6,name:'6. 근로자의 건강관리비 등'},
  {id:7,name:'7. 건설재해예방 기술지도비'},
  {id:8,name:'8. 본사사용비'}
];
const SAFETY_COST_DETAIL_DEFAULT_ROWS=2;
let safetyCostPage=Number(localStorage.getItem('SafetyV27:CostPage')||1);
if(!Number.isFinite(safetyCostPage)||safetyCostPage<1||safetyCostPage>4) safetyCostPage=1;

function scField(key,label,input='text',opts={}){
  const full=opts.full?' full':'';
  const ro=opts.readonly?' readonly':'';
  const value=opts.value!=null?` value="${esc(opts.value)}"`:'';
  const ph=opts.placeholder?` placeholder="${esc(opts.placeholder)}"`:'';
  if(input==='select'){
    return `<label class="sc-field${full}"><span>${esc(label)}</span><select data-key="${esc(key)}">${(opts.options||[]).map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join('')}</select></label>`;
  }
  return `<label class="sc-field${full}"><span>${esc(label)}</span><input data-key="${esc(key)}" type="${esc(input)}"${value}${ph}${ro}></label>`;
}


function scDateRangeField(label,startKey,endKey){
  return `<div class="sc-period-block">
    <div class="sc-period-title">${esc(label)}</div>
    <div class="sc-period-row">
      <span>시작일</span>
      <input data-key="${esc(startKey)}" type="date">
    </div>
    <div class="sc-period-row">
      <span>종료일</span>
      <input data-key="${esc(endKey)}" type="date">
    </div>
  </div>`;
}

function renderSafetyCostPage1(){
  const rows=SAFETY_COST_CATEGORIES.map(c=>`
    <tr>
      <td>${esc(c.name)}</td>
      <td><input type="number" step="1" data-key="sc_prev_${c.id}" class="sc-prev" data-sc-cat="${c.id}" placeholder="0"></td>
      <td><input type="number" step="1" data-key="sc_month_${c.id}" class="sc-month" data-sc-cat="${c.id}" placeholder="0"></td>
      <td><input type="number" step="1" data-key="sc_cum_${c.id}" class="readonly sc-cum" data-sc-cat="${c.id}" readonly value="0"></td>
      <td><input type="text" data-key="sc_note_${c.id}"></td>
    </tr>`).join('');
  return `<div class="sc-page" data-sc-page="1">
    <div class="sc-page-head"><h3>산업안전보건관리비 사용 내역서</h3><span>1 / 4 · 사용내역</span></div>

    <div class="sc-section">
      <div class="sc-section-title">작성년월</div>
      <div class="sc-field-grid">
        ${scField('sc_yearMonth','작성년월','month')}
      </div>
    </div>

    <div class="sc-section">
      <div class="sc-section-title">공사 기본정보</div>
      <div class="sc-field-grid">
        ${scField('sc_builder','건설업체명','select',{options:['(주)민커뮤니케이션','공감에스디 주식회사']})}
        ${scField('sc_project','공사명')}
        ${scField('sc_address','소재지')}
        ${scField('sc_ceo','대표자')}
        ${scField('sc_amount','공사금액','number')}
        ${scDateRangeField('공사기간','sc_period_start','sc_period_end')}
        ${scField('sc_client','발주처')}
        ${scField('sc_progress','누적공정율','number',{placeholder:'%'})}
      </div>
    </div>

    <div class="sc-section">
      <div class="sc-section-title">계상된 안전관리비</div>
      <div class="sc-field-grid">
        ${scField('sc_budget','계상된 안전관리비 (원)','number')}
      </div>
    </div>

    <div class="sc-section">
      <div class="sc-section-title">사용금액</div>
      <div class="sc-hint"><b>당월 사용 금액</b>을 바로 적으면 항목별 내역의 금액칸에도 들어갑니다. 항목별 내역에 단가·수량을 적었거나 금액이 여러 줄이면 그 합계가 자동으로 표시됩니다. 사용 누계는 전월 누계 + 당월 금액입니다.</div>
      <div class="table-wrap">
        <table class="sc-cost-table">
          <colgroup><col style="width:40%"><col style="width:16%"><col style="width:16%"><col style="width:16%"><col style="width:12%"></colgroup>
          <thead><tr><th>항목</th><th>전월 사용 누계</th><th>당월 사용 금액</th><th>사용 누계 금액</th><th>비고</th></tr></thead>
          <tbody>
            <tr class="total-row">
              <td>계</td>
              <td><input type="number" data-key="sc_prev_total" class="readonly" readonly value="0"></td>
              <td><input type="number" data-key="sc_month_total" class="readonly" readonly value="0"></td>
              <td><input type="number" data-key="sc_cum_total" class="readonly" readonly value="0"></td>
              <td></td>
            </tr>
            ${rows}
          </tbody>
        </table>
      </div>
    </div>

    <div class="sc-section">
      <div class="sc-section-title">작성 · 제출 · 검토</div>
      <div class="sc-field-grid sc-report-date-grid">
        ${scField('sc_reportDate','작성일','date',{full:true})}
      </div>
      <div class="sc-field-grid cols-3" style="margin-top:10px">
        ${scField('sc_writer','작성자','select',{options:['','유재준','이우성','임수범']})}
        ${scField('sc_submitter','제출자','select',{options:['','유재준','이우성','임수범']})}
        ${scField('sc_reviewer','검토자','text')}
      </div>
    </div>
  </div>`;
}


function safetyCostDetailRowIds(catId){
  const key=`SafetyV27:CostDetailRows:${catId}`;
  try{
    const saved=JSON.parse(localStorage.getItem(key)||'null');
    if(Array.isArray(saved) && saved.length) return saved;
  }catch{}
  const defaults=Array.from({length:SAFETY_COST_DETAIL_DEFAULT_ROWS},(_,i)=>i);
  localStorage.setItem(key,JSON.stringify(defaults));
  return defaults;
}

function saveSafetyCostDetailRowIds(catId,ids){
  localStorage.setItem(`SafetyV27:CostDetailRows:${catId}`,JSON.stringify(ids));
}

function nextSafetyCostDetailRowId(catId){
  const ids=safetyCostDetailRowIds(catId);
  return ids.length?Math.max(...ids.map(Number))+1:0;
}

function addSafetyCostDetailRow(catId){
  if(currentId!=='safety-cost-statement') return;
  const draft=values();
  localStorage.setItem(storageKey(),JSON.stringify(draft));

  const ids=safetyCostDetailRowIds(catId);
  ids.push(nextSafetyCostDetailRowId(catId));
  saveSafetyCostDetailRowIds(catId,ids);

  rerenderSafetyCostKeepPosition(2);
  status.textContent='항목별 사용내역 작성칸을 추가했습니다.';
}

function deleteSafetyCostDetailRow(catId,rowId){
  if(currentId!=='safety-cost-statement') return;

  const ids=safetyCostDetailRowIds(catId).filter(id=>Number(id)!==Number(rowId));
  if(ids.length===0){
    status.textContent='각 항목에는 최소 1개의 작성칸이 필요합니다.';
    return;
  }

  const draft=values();
  [
    'date','desc','price','unit','qty','amount','rate'
  ].forEach(suffix=>delete draft[`sc_d_${catId}_${rowId}_${suffix}`]);

  localStorage.setItem(storageKey(),JSON.stringify(draft));
  saveSafetyCostDetailRowIds(catId,ids);

  rerenderSafetyCostKeepPosition(2);
  status.textContent='항목별 사용내역 작성칸을 삭제했습니다.';
}

function renderSafetyCostDetailGroup(cat){
  const ids=safetyCostDetailRowIds(cat.id);
  const rows=ids.map((rowId,displayIndex)=>`
    <tr>
      <td><input type="date" data-key="sc_d_${cat.id}_${rowId}_date"></td>
      <td><input type="text" data-key="sc_d_${cat.id}_${rowId}_desc"></td>
      <td><input type="number" step="1" data-key="sc_d_${cat.id}_${rowId}_price" data-sc-price="${cat.id}_${rowId}"></td>
      <td><input type="text" data-key="sc_d_${cat.id}_${rowId}_unit"></td>
      <td><input type="number" step="1" min="0" data-key="sc_d_${cat.id}_${rowId}_qty" data-sc-qty="${cat.id}_${rowId}"></td>
      <td><input type="number" step="1" data-key="sc_d_${cat.id}_${rowId}_amount" data-sc-amount="${cat.id}_${rowId}" placeholder="0"></td>
      <td><input type="text" data-key="sc_d_${cat.id}_${rowId}_rate" placeholder="%"></td>
      <td class="sc-detail-action-cell">
        <button type="button" class="sc-detail-delete" data-sc-detail-delete="${cat.id}" data-sc-detail-row="${rowId}" title="${displayIndex+1}번 행 삭제">삭제</button>
      </td>
    </tr>`).join('');

  return `<div class="sc-detail-group">
    <div class="sc-detail-title">
      <b>${esc(cat.name)}</b>
      <span>소계 <strong data-sc-subtotal="${cat.id}">0</strong> 원</span>
    </div>
    <div class="table-wrap">
      <table class="sc-detail-table">
        <colgroup>
          <col style="width:13%">
          <col style="width:27%">
          <col style="width:13%">
          <col style="width:8%">
          <col style="width:8%">
          <col style="width:13%">
          <col style="width:9%">
          <col style="width:9%">
        </colgroup>
        <thead>
          <tr>
            <th>사용일자</th><th>사용내역</th><th>단가</th><th>단위</th>
            <th>수량</th><th>금액</th><th>집행률</th><th>관리</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
          <tr class="sc-detail-subtotal">
            <td colspan="5" style="text-align:center">소계</td>
            <td><input type="number" data-key="sc_sub_${cat.id}" class="readonly" data-sc-subinput="${cat.id}" readonly value="0"></td>
            <td colspan="2"></td>
          </tr>
        </tbody>
      </table>
    </div>
    <button type="button" class="sc-detail-add" data-sc-detail-add="${cat.id}">+ 사용내역 추가</button>
  </div>`;
}

function renderSafetyCostPage2(){
  return `<div class="sc-page" data-sc-page="2">
    <div class="sc-page-head"><h3>산업안전보건관리비 항목별 사용내역</h3><span>2 / 4 · 항목별사용내역</span></div>
    <div class="sc-field-grid">
      ${scField('sc_detail_month','작성년월','text',{readonly:true})}
    </div>
    <div class="sc-hint">단가와 수량을 적으면 금액이 자동 계산되고, 금액만 바로 적어도 됩니다. 각 항목 소계는 안전관리비 내역의 당월 사용 금액과 서로 맞춰집니다.</div>
    <div class="sc-detail-columns">${SAFETY_COST_CATEGORIES.map(renderSafetyCostDetailGroup).join('')}</div>
  </div>`;
}


function safetyCostSlotIds(type){
  const key=`SafetyV27:CostSlots:${type}`;
  try{
    const saved=JSON.parse(localStorage.getItem(key)||'null');
    if(Array.isArray(saved) && saved.length){
      const minimum=type==='photo'?4:type==='statement'?2:1;
      while(saved.length<minimum) saved.push(saved.length?Math.max(...saved)+1:0);
      localStorage.setItem(key,JSON.stringify(saved));
      return saved;
    }
  }catch{}
  const defaults=type==='tax'?[0]:type==='photo'?[0,1,2,3]:[0,1];
  localStorage.setItem(key,JSON.stringify(defaults));
  return defaults;
}

function saveSafetyCostSlotIds(type,ids){
  localStorage.setItem(`SafetyV27:CostSlots:${type}`,JSON.stringify(ids));
}

function nextSafetyCostSlotId(type){
  const ids=safetyCostSlotIds(type);
  return ids.length?Math.max(...ids)+1:0;
}

function addSafetyCostSlot(type){
  if(currentId!=='safety-cost-statement') return;
  const ids=safetyCostSlotIds(type);
  ids.push(nextSafetyCostSlotId(type));
  saveSafetyCostSlotIds(type,ids);
  const draft=values();
  localStorage.setItem(storageKey(),JSON.stringify(draft));
  rerenderSafetyCostKeepPosition(safetyCostPage);
  status.textContent='첨부 칸을 추가했습니다.';
}

function deleteSafetyCostSlot(type,slotId){
  if(currentId!=='safety-cost-statement') return;
  const ids=safetyCostSlotIds(type).filter(id=>Number(id)!==Number(slotId));
  if(ids.length===0){
    status.textContent='첨부 칸은 최소 1개 이상 남겨야 합니다.';
    return;
  }
  saveSafetyCostSlotIds(type,ids);
  localStorage.removeItem(safetyCostImageKey(`${type}_${slotId}`));

  if(type==='photo'){
    const draft=JSON.parse(localStorage.getItem(storageKey())||'{}');
    delete draft[`sc_photo_desc_${slotId}`];
    localStorage.setItem(storageKey(),JSON.stringify(draft));
  }else{
    const draft=values();
    localStorage.setItem(storageKey(),JSON.stringify(draft));
  }

  rerenderSafetyCostKeepPosition(safetyCostPage);
  status.textContent='첨부 칸을 삭제했습니다.';
}

function renderSafetyAttachmentSlot(type,slotId,label,displayIndex,withDesc=false){
  const id=`${type}_${slotId}`;
  return `<div class="sc-attach-card ${withDesc?'sc-photo-card':''}" data-sc-card="${id}">
    <button type="button" class="sc-slot-delete" data-sc-delete-slot="${type}" data-sc-slot-id="${slotId}">칸 삭제</button>
    <div class="sc-attach" data-sc-attach="${id}">
      <input type="file" accept="image/*"${type==='photo'?' multiple':''} data-sc-file="${id}">
      <label class="sc-attach-label" data-sc-label="${id}">
        <span><b>${esc(label)} ${displayIndex+1}</b><br>클릭하거나 사진 파일을 끌어놓으세요.${type==='photo'?'<br>여러 장을 한 번에 고를 수 있습니다.':''}</span>
      </label>
      <img data-sc-preview="${id}" alt="${esc(label)} ${displayIndex+1}">
      <div class="sc-attach-actions">
        <button type="button" data-sc-rotate="${id}" title="오른쪽으로 90도 돌리기">돌리기</button>
        <button type="button" data-sc-change="${id}">수정</button>
        <button type="button" data-sc-remove="${id}">사진 삭제</button>
      </div>
    </div>
    ${withDesc?`<div class="sc-photo-desc"><span>사진 설명</span><textarea data-key="sc_photo_desc_${slotId}" placeholder="사진의 작업내용, 위치, 안전조치 등을 작성"></textarea></div>`:''}
  </div>`;
}

function renderSafetyAttachmentPage(page,type,title,label,withDesc=false){
  const ids=safetyCostSlotIds(type);
  return `<div class="sc-page" data-sc-page="${page}">
    <div class="sc-page-head"><h3>${esc(title)}</h3><span>${page} / 4 · ${withDesc?'사진대지':'증빙 첨부'}</span></div>
    <div class="sc-hint">${withDesc?'사진을 첨부한 뒤 각 사진 하단에 현장 위치·작업내용·안전조치 등의 설명을 작성합니다.':'이미지 또는 캡처본을 첨부합니다. 첨부 칸은 자유롭게 추가·수정·삭제할 수 있습니다.'}</div>
    <button type="button" class="sc-add-slot" data-sc-add-slot="${type}">+ 첨부 칸 추가</button>
    <div class="sc-attach-grid" style="margin-top:12px">${ids.map((slotId,i)=>renderSafetyAttachmentSlot(type,slotId,label,i,withDesc)).join('')}</div>
  </div>`;
}

function renderSafetyEvidenceGroup(type,title,label){
  const ids=safetyCostSlotIds(type);
  return `<section class="sc-evidence-group" data-sc-evidence="${type}">
    <div class="sc-evidence-head"><h4>${esc(title)}</h4><button type="button" class="sc-add-slot" data-sc-add-slot="${type}">+ 첨부 추가</button></div>
    <div class="sc-evidence-grid">${ids.map((slotId,i)=>renderSafetyAttachmentSlot(type,slotId,label,i,false)).join('')}</div>
  </section>`;
}

function renderSafetyCostPage3(){
  return `<div class="sc-page sc-evidence-page" data-sc-page="3">
    <div class="sc-page-head"><h3>세금계산서 · 거래명세표</h3><span>증빙 첨부</span></div>
    <div class="sc-hint">세금계산서는 A4 가로 용지의 절반 크기로 배치됩니다. 거래명세표는 기본 2칸이며 필요한 만큼 추가할 수 있습니다.</div>
    <div class="sc-evidence-columns">
      ${renderSafetyEvidenceGroup('tax','세금계산서','세금계산서')}
      ${renderSafetyEvidenceGroup('statement','거래명세표','거래명세표')}
    </div>
  </div>`;
}

function renderSafetyCostPage4(){
  const ids=safetyCostSlotIds('photo');
  return `<div class="sc-page sc-photo-page" data-sc-page="4">
    <div class="sc-page-head"><h3>산업안전보건관리비 사진대지</h3><span>한 장 4컷</span></div>
    <div class="sc-field-grid cols-3 sc-photo-meta">
      ${scField('sc_photo_site','현장명')}
      ${scField('sc_photo_date','날짜','date')}
      ${scField('sc_photo_type','종류')}
    </div>
    <div class="sc-photo-toolbar"><span>사진은 한 장에 4컷으로 출력됩니다.</span><div class="sc-photo-buttons"><button type="button" class="sc-add-slot" data-sc-add-photos>+ 사진 여러 장 추가</button><button type="button" class="sc-add-slot" data-sc-add-slot="photo">+ 빈 칸 추가</button><input type="file" accept="image/*" multiple hidden data-sc-photos-input></div></div>
    <div class="sc-attach-grid sc-photo-grid">${ids.map((slotId,i)=>renderSafetyAttachmentSlot('photo',slotId,'현장사진',i,true)).join('')}</div>
  </div>`;
}

function renderSafetyCost(){
  return `<div class="sc-wrap">
    <div class="sc-pagebar">
      <button type="button" class="sc-nav-btn" data-sc-prev>← 이전</button>
      <div class="sc-pages">
        <button type="button" class="sc-page-btn" data-sc-goto="1">1. 사용내역</button>
        <button type="button" class="sc-page-btn" data-sc-goto="2">2. 항목별 사용내역</button>
        <button type="button" class="sc-page-btn" data-sc-goto="3">3. 세금계산서·거래명세표</button>
        <button type="button" class="sc-page-btn" data-sc-goto="4">4. 사진대지</button>
      </div>
      <button type="button" class="sc-nav-btn" data-sc-next>다음 →</button>
    </div>
    ${renderSafetyCostPage1()}
    ${renderSafetyCostPage2()}
    ${renderSafetyCostPage3()}
    ${renderSafetyCostPage4()}
    <div class="sc-bottom-nav">
      <button type="button" class="sc-nav-btn" data-sc-prev>← 이전 페이지</button>
      <button type="button" class="sc-nav-btn" data-sc-next>다음 페이지 →</button>
    </div>
  </div>`;
}

function showSafetyCostPage(page,shouldScroll=true){
  if(currentId!=='safety-cost-statement') return;
  safetyCostPage=Math.max(1,Math.min(4,Number(page)||1));
  localStorage.setItem('SafetyV27:CostPage',String(safetyCostPage));
  paper.querySelectorAll('[data-sc-page]').forEach(el=>el.classList.toggle('active',Number(el.dataset.scPage)===safetyCostPage));
  paper.querySelectorAll('[data-sc-goto]').forEach(el=>el.classList.toggle('active',Number(el.dataset.scGoto)===safetyCostPage));
  paper.querySelectorAll('[data-sc-prev]').forEach(el=>el.disabled=safetyCostPage===1);
  paper.querySelectorAll('[data-sc-next]').forEach(el=>el.disabled=safetyCostPage===4);
  root.dispatchEvent(new CustomEvent('safety-cost-page',{detail:{page:safetyCostPage}}));
  if(shouldScroll) window.scrollTo({top:0,behavior:'smooth'});
}


function rerenderSafetyCostKeepPosition(page=safetyCostPage){
  const scrollY=window.scrollY;
  render();
  safetyCostPage=page;
  showSafetyCostPage(page,false);
  requestAnimationFrame(()=>{
    window.scrollTo({top:scrollY,behavior:'auto'});
  });
}

function safetyCostImageKey(slot){
  return `SafetyV27:CostImage:${slot}`;
}

function compressSafetyCostImage(file,maxWidth=1800,quality=.84,maxHeight=Infinity){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onerror=reject;
    reader.onload=()=>{
      const img=new Image();
      img.onerror=reject;
      img.onload=()=>{
        let w=img.width,h=img.height;
        const scale=Math.min(1,maxWidth/w,maxHeight/h);
        w=Math.round(w*scale);h=Math.round(h*scale);
        const c=document.createElement('canvas');
        c.width=w;c.height=h;
        const ctx=c.getContext('2d');
        ctx.drawImage(img,0,0,w,h);
        resolve(c.toDataURL('image/jpeg',quality));
      };
      img.src=reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// 이 기기 저장공간(localStorage)은 작다. 사진이 꽉 채우면 입력 내용까지 저장이 안 되므로 여유를 남긴다.
function storeSafetyCostImage(id,data){
  const key=safetyCostImageKey(id),reserve='SafetyV27:SpaceCheck',previous=localStorage.getItem(key);
  try{
    localStorage.setItem(key,data);
    localStorage.setItem(reserve,'0'.repeat(100000));
  }catch(error){
    if(previous===null) localStorage.removeItem(key);
    else localStorage.setItem(key,previous);
    throw Object.assign(new Error('저장공간 부족'),{full:true});
  }finally{localStorage.removeItem(reserve);}
}

const safetyCostSlotType=id=>String(id).split('_')[0];
const compressSafetyCostFile=(file,type)=>type==='photo'?compressSafetyCostImage(file,1200,.76,1200):compressSafetyCostImage(file);

function rotateSafetyCostImage(data){
  return new Promise((resolve,reject)=>{
    const img=new Image();
    img.onerror=reject;
    img.onload=()=>{
      const c=document.createElement('canvas');
      c.width=img.height;c.height=img.width;
      const ctx=c.getContext('2d');
      ctx.translate(c.width,0);ctx.rotate(Math.PI/2);
      ctx.drawImage(img,0,0);
      resolve(c.toDataURL('image/jpeg',.85));
    };
    img.src=data;
  });
}

// 고른 사진을 startId 칸부터 넣고, 나머지는 빈 칸을 채운 뒤 모자라면 칸을 늘린다.
let safetyCostAdding=false;
async function addSafetyCostPhotos(fileList,startId=null){
  if(safetyCostAdding){status.textContent='사진을 추가하는 중입니다. 잠시만 기다려 주세요.';return;}
  const files=[...fileList].filter(file=>String(file.type||'').startsWith('image/'));
  if(!files.length){status.textContent='이미지 파일만 첨부할 수 있습니다.';return;}
  safetyCostAdding=true;
  let added=0,failed=0,full=false;
  try{
    localStorage.setItem(storageKey(),JSON.stringify(values()));
    const ids=[...safetyCostSlotIds('photo')];
    const empty=ids.filter(id=>id!==startId&&!localStorage.getItem(safetyCostImageKey('photo_'+id)));
    const targets=startId===null?empty:[startId,...empty];
    for(const file of files){
      status.textContent=`사진 추가 중 ${added+failed+1} / ${files.length}`;
      let data;
      try{data=await compressSafetyCostFile(file,'photo');}catch{failed++;continue;}
      const isNew=!targets.length;
      const slotId=isNew?Math.max(-1,...ids.map(Number))+1:targets[0];
      try{storeSafetyCostImage('photo_'+slotId,data);}catch{full=true;break;}
      if(isNew) ids.push(slotId);else targets.shift();
      added++;
    }
    saveSafetyCostSlotIds('photo',ids);
  }catch{full=true;}
  finally{safetyCostAdding=false;}
  if(currentId==='safety-cost-statement'){saveDraft();rerenderSafetyCostKeepPosition(safetyCostPage);}
  status.textContent=`사진 ${added}장을 추가했습니다.`
    +(failed?` ${failed}장은 불러오지 못했습니다.`:'')
    +(full?` 이 기기 저장공간이 부족해 ${files.length-added-failed}장은 넣지 못했습니다.`:'');
  if(full) alert(status.textContent+'\n출력한 뒤 필요 없는 사진을 지우고 다시 추가해 주세요.');
}

function loadSafetyCostImages(){
  paper.querySelectorAll('[data-sc-attach]').forEach(slot=>{
    const id=slot.dataset.scAttach;
    const data=localStorage.getItem(safetyCostImageKey(id));
    if(!data) return;
    const img=slot.querySelector(`[data-sc-preview="${id}"]`);
    img.src=data;
    slot.classList.add('has-image');
  });
}

function wireSafetyCostImages(){
  const photosInput=paper.querySelector('[data-sc-photos-input]');
  paper.querySelector('[data-sc-add-photos]')?.addEventListener('click',()=>photosInput.click());
  photosInput?.addEventListener('change',async()=>{
    const files=[...photosInput.files];
    photosInput.value='';
    if(files.length) await addSafetyCostPhotos(files);
  });

  paper.querySelectorAll('[data-sc-add-slot]').forEach(btn=>{
    btn.addEventListener('click',()=>addSafetyCostSlot(btn.dataset.scAddSlot));
  });

  paper.querySelectorAll('[data-sc-delete-slot]').forEach(btn=>{
    btn.addEventListener('click',()=>{
      deleteSafetyCostSlot(btn.dataset.scDeleteSlot,Number(btn.dataset.scSlotId));
    });
  });

  paper.querySelectorAll('[data-sc-attach]').forEach(slot=>{
    const id=slot.dataset.scAttach;
    const input=slot.querySelector(`[data-sc-file="${id}"]`);
    const label=slot.querySelector(`[data-sc-label="${id}"]`);
    const change=slot.querySelector(`[data-sc-change="${id}"]`);
    const rotate=slot.querySelector(`[data-sc-rotate="${id}"]`);
    const isPhoto=safetyCostSlotType(id)==='photo';
    const slotId=Number(String(id).split('_')[1]);
    const remove=slot.querySelector(`[data-sc-remove="${id}"]`);
    const img=slot.querySelector(`[data-sc-preview="${id}"]`);

    const applyFile=async file=>{
      if(!file) return;
      if(!String(file.type||'').startsWith('image/')){
        status.textContent='이미지 파일만 첨부할 수 있습니다.';
        return;
      }
      try{
        const data=await compressSafetyCostFile(file,safetyCostSlotType(id));
        storeSafetyCostImage(id,data);
        img.src=data;
        slot.classList.add('has-image');
        status.textContent='증빙 이미지를 저장했습니다.';
      }catch(e){
        status.textContent=e?.full?'이 기기 저장공간이 부족해 사진을 넣지 못했습니다. 필요 없는 사진을 지워 주세요.':'이미지를 불러오지 못했습니다.';
      }
    };

    label.addEventListener('click',()=>input.click());
    change.addEventListener('click',()=>input.click());
    rotate.addEventListener('click',async()=>{
      const data=localStorage.getItem(safetyCostImageKey(id));
      if(!data||rotate.disabled) return;
      rotate.disabled=true;
      try{
        const turned=await rotateSafetyCostImage(data);
        storeSafetyCostImage(id,turned);
        img.src=turned;
        status.textContent='사진을 오른쪽으로 90도 돌렸습니다.';
      }catch(e){
        status.textContent=e?.full?'이 기기 저장공간이 부족해 돌린 사진을 저장하지 못했습니다.':'사진을 돌리지 못했습니다.';
      }finally{rotate.disabled=false;}
    });
    remove.addEventListener('click',()=>{
      localStorage.removeItem(safetyCostImageKey(id));
      img.removeAttribute('src');
      slot.classList.remove('has-image');
      status.textContent='첨부 사진을 삭제했습니다.';
    });
    input.addEventListener('change',async()=>{
      const files=[...(input.files||[])];
      input.value='';
      if(isPhoto&&files.length>1) await addSafetyCostPhotos(files,slotId);
      else await applyFile(files[0]);
    });
    ['dragenter','dragover'].forEach(type=>slot.addEventListener(type,event=>{
      event.preventDefault();
      if(event.dataTransfer) event.dataTransfer.dropEffect='copy';
      slot.classList.add('is-dragover');
    }));
    ['dragleave','dragend'].forEach(type=>slot.addEventListener(type,event=>{
      event.preventDefault();
      slot.classList.remove('is-dragover');
    }));
    slot.addEventListener('drop',async event=>{
      event.preventDefault();
      slot.classList.remove('is-dragover');
      const files=[...(event.dataTransfer?.files||[])].filter(item=>String(item.type||'').startsWith('image/'));
      if(isPhoto&&files.length>1) await addSafetyCostPhotos(files,slotId);
      else await applyFile(files[0]);
    });
  });
}

function scNum(key){
  const el=paper.querySelector(`[data-key="${key}"]`);
  const n=Number(String(el?.value||0).replace(/,/g,''));
  return Number.isFinite(n)?n:0;
}
function scSet(key,val){
  const el=paper.querySelector(`[data-key="${key}"]`);
  if(el) el.value=el.dataset.money?Math.round(val||0).toLocaleString('ko-KR'):String(Math.round(val||0));
}
function scMoneyText(n){
  return Math.round(Number(n)||0).toLocaleString('ko-KR');
}

// 당월 사용 금액을 1페이지에서 바로 적을 수 있는지 정한다.
// 금액이 한 줄 이하이고 그 줄이 단가×수량 계산이 아니면 그 줄이 1페이지 입력을 받는다. 아니면 null(자동 합계).
function safetyCostDirectRow(catId){
  const text=(rowId,key)=>String(paper.querySelector(`[data-key="sc_d_${catId}_${rowId}_${key}"]`)?.value||'').trim();
  const rows=safetyCostDetailRowIds(catId);
  const filled=rows.filter(rowId=>scNum(`sc_d_${catId}_${rowId}_amount`)!==0||(text(rowId,'price')&&text(rowId,'qty')));
  if(filled.length>1) return null;
  const candidates=filled.length?filled:rows;
  return candidates.find(rowId=>!text(rowId,'price')&&!text(rowId,'qty'))??null;
}
function setSafetyCostAuto(el,auto,title){
  el.readOnly=auto;el.classList.toggle('readonly',auto);el.title=auto?title:'금액 (원)';
}

function updateSafetyCostCalculations(source=null){
  if(currentId!=='safety-cost-statement') return;

  const ym=paper.querySelector('[data-key="sc_yearMonth"]')?.value||'';
  const detailMonth=paper.querySelector('[data-key="sc_detail_month"]');
  if(detailMonth){
    if(/^\d{4}-\d{2}$/.test(ym)){
      const [y,m]=ym.split('-');
      detailMonth.value=`${y}년 ${Number(m)}월`;
    }else detailMonth.value='';
  }

  let prevTotal=0,monthTotal=0,cumTotal=0;

  SAFETY_COST_CATEGORIES.forEach(cat=>{
    let sub=0;
    const rowIds=safetyCostDetailRowIds(cat.id);
    rowIds.forEach(rowId=>{
      const price=scNum(`sc_d_${cat.id}_${rowId}_price`);
      const qty=scNum(`sc_d_${cat.id}_${rowId}_qty`);
      const field=key=>paper.querySelector(`[data-key="sc_d_${cat.id}_${rowId}_${key}"]`);
      const amountEl=field('amount');
      const auto=Boolean(field('price')?.value.trim()&&field('qty')?.value.trim());
      if(auto) scSet(`sc_d_${cat.id}_${rowId}_amount`,price*qty);
      else if(amountEl&&(amountEl.readOnly||(amountEl!==source&&!scNum(`sc_d_${cat.id}_${rowId}_amount`)))) amountEl.value='';
      if(amountEl) setSafetyCostAuto(amountEl,auto,'단가 × 수량으로 자동 계산된 금액 (원)');
      sub+=scNum(`sc_d_${cat.id}_${rowId}_amount`);
    });
    scSet(`sc_sub_${cat.id}`,sub);
    const subText=paper.querySelector(`[data-sc-subtotal="${cat.id}"]`);
    if(subText) subText.textContent=scMoneyText(sub);
    const monthEl=paper.querySelector(`[data-key="sc_month_${cat.id}"]`);
    if(monthEl&&monthEl!==source){
      const direct=safetyCostDirectRow(cat.id)!==null;
      if(direct&&!sub) monthEl.value='';
      else scSet(`sc_month_${cat.id}`,sub);
      setSafetyCostAuto(monthEl,!direct,'항목별 내역의 합계 (원) · 고치려면 항목별 내역에서 수정하세요');
    }

    const prev=scNum(`sc_prev_${cat.id}`);
    const cum=prev+sub;
    scSet(`sc_cum_${cat.id}`,cum);

    prevTotal+=prev;monthTotal+=sub;cumTotal+=cum;
  });

  scSet('sc_prev_total',prevTotal);
  scSet('sc_month_total',monthTotal);
  scSet('sc_cum_total',cumTotal);
}

function wireSafetyCost(){
  if(currentId!=='safety-cost-statement') return;

  paper.querySelectorAll('[data-sc-goto]').forEach(btn=>btn.addEventListener('click',()=>showSafetyCostPage(btn.dataset.scGoto)));
  paper.querySelectorAll('[data-sc-prev]').forEach(btn=>btn.addEventListener('click',()=>showSafetyCostPage(safetyCostPage-1)));
  paper.querySelectorAll('[data-sc-next]').forEach(btn=>btn.addEventListener('click',()=>showSafetyCostPage(safetyCostPage+1)));

  paper.querySelectorAll('[data-sc-detail-add]').forEach(btn=>{
    btn.addEventListener('click',()=>addSafetyCostDetailRow(Number(btn.dataset.scDetailAdd)));
  });

  paper.querySelectorAll('[data-sc-detail-delete]').forEach(btn=>{
    btn.addEventListener('click',()=>deleteSafetyCostDetailRow(
      Number(btn.dataset.scDetailDelete),
      Number(btn.dataset.scDetailRow)
    ));
  });

  paper.querySelectorAll('.sc-month').forEach(el=>{
    const fn=()=>{
      if(el.readOnly) return;
      const catId=Number(el.dataset.scCat),rowId=safetyCostDirectRow(catId);
      if(rowId===null) return;
      scSet(`sc_d_${catId}_${rowId}_amount`,scNum(`sc_month_${catId}`));
      updateSafetyCostCalculations(el);saveDraft();
    };
    el.addEventListener('input',fn);
    el.addEventListener('change',fn);
  });

  const calcSelectors='[data-key^="sc_d_"][data-key$="_price"],[data-key^="sc_d_"][data-key$="_qty"],[data-key^="sc_d_"][data-key$="_amount"],[data-key^="sc_prev_"],[data-key="sc_yearMonth"]';
  paper.querySelectorAll(calcSelectors).forEach(el=>{
    const fn=()=>{updateSafetyCostCalculations(el);saveDraft();};
    el.addEventListener('input',fn);
    el.addEventListener('change',fn);
  });

  loadSafetyCostImages();
  wireSafetyCostImages();
  updateSafetyCostCalculations();
  showSafetyCostPage(safetyCostPage,false);
}

function clearSafetyCostImages(){
  ['tax','statement','photo'].forEach(type=>{
    const ids=safetyCostSlotIds(type);
    ids.forEach(id=>localStorage.removeItem(safetyCostImageKey(`${type}_${id}`)));
    localStorage.removeItem(`SafetyV27:CostSlots:${type}`);
  });
  SAFETY_COST_CATEGORIES.forEach(cat=>{
    localStorage.removeItem(`SafetyV27:CostDetailRows:${cat.id}`);
  });
}

function renderOutputPreview(doc){
  const src=OUTPUT_PREVIEWS[doc.id];
  if(!src){
    return `<div class="empty-state"><b>원본 미리보기 없음</b>원본 미리보기 파일을 확인해주세요.</div>`;
  }
  return `<div class="output-preview-shell">
    <div class="output-preview-note"><b>원본 출력 미리보기</b><br>이 서류는 작성용 입력폼이 아니라 회사 원본 출력 형태를 그대로 확인하는 메뉴입니다.</div>
    <div class="output-preview-frame">
      <img src="${src}" alt="${esc(doc.title)} 원본 출력 미리보기">
    </div>
  </div>`;
}

function render(){
 const d=DOC_MAP[currentId];
 root.querySelector('[data-safety-id="pageTitle"]').textContent=d.title;
 root.querySelectorAll('.doc-menu').forEach(b=>b.classList.toggle('active',b.dataset.doc===currentId));
 const exportBtn=root.querySelector('[data-safety-id="exportBtn"]');
 if(exportBtn) exportBtn.disabled=Boolean(d.previewOnly);
 const resetBtn=root.querySelector('[data-safety-id="resetBtn"]');
 if(resetBtn) resetBtn.disabled=Boolean(d.previewOnly);
 const body=d.specialRenderer==='safetyCost'?renderSafetyCost():(d.previewOnly?renderOutputPreview(d):(d.placeholder?`<div class="empty-state"><b>원본 양식 준비 필요</b>이 서류는 원본 엑셀/PDF 양식 확정 후 작성항목을 추가합니다.</div>`:(d.sections||[]).map(renderSection).join('')));
 paper.innerHTML=body;
 restoreDraft();
 wireMsdsEducationPeriod();
 wirePermitNumber();
 paper.querySelectorAll('input:not([type=hidden]):not([type=file]),select,textarea').forEach(el=>{el.addEventListener('input',saveDraft);el.addEventListener('change',saveDraft);});
 wireAutoGrowTextareas();
 wireSafetyLogTotals();
 wireSafetyRiskRows();
 wireSafetyCost();
 loadPhotos();
 wirePhotos();
}
function values(){
 if(paper.querySelector('#documentFormFrame')){const api=paper.querySelector('#documentFormFrame').contentWindow?.MIN_WORKS_FORM_TOOL;if(!api)throw Error('서류를 불러오는 중입니다.');return api.data()}

 if(currentId==='risk-assessment'){const api=paper.querySelector('iframe')?.contentWindow?.MIN_WORKS_RISK_TOOL;if(!api)throw Error('위험성평가표를 불러오는 중입니다.');return api.data()}
 if(currentId==='tbm-minutes'){const api=paper.querySelector('iframe')?.contentWindow?.MIN_WORKS_TBM_TOOL;if(!api)throw Error('TBM 양식을 불러오는 중입니다. 잠시 후 다시 시도해 주세요.');return api.data()}
 if(currentId==='photo-ledger-pro-v1')return {};
 const data={};
 paper.querySelectorAll('[data-key]').forEach(el=>{data[el.dataset.key]=el.type==='checkbox'?el.checked:el.value;});
 return data;
}
function saveDraft(){try{localStorage.setItem(storageKey(),JSON.stringify(values()));window.MIN_WORKS_SAFETY_DIRTY=false;status.textContent='임시 저장됨 · 현재 브라우저에 저장되었습니다.';}catch{window.MIN_WORKS_SAFETY_DIRTY=true;status.textContent='저장공간 부족 · 입력은 화면에만 있습니다. 지금 인쇄하거나 PDF로 저장해 주세요.';}}
function restoreDraft(){
 let draft={};try{draft=JSON.parse(localStorage.getItem(storageKey())||'{}')}catch{}
 paper.querySelectorAll('[data-key]').forEach(el=>{
  if(!(el.dataset.key in draft)) return;
  if(el.type==='checkbox'){
    el.checked=Boolean(draft[el.dataset.key]);
    return;
  }
  const saved=draft[el.dataset.key];
  const hasDefault=el.dataset.hasDefault==='1';
  if(hasDefault && (saved==='' || saved==null)) return;
  if(el.tagName==='SELECT' && saved && ![...el.options].some(o=>o.value===saved))el.add(new Option(saved,saved));
  el.value=el.type==='number'?String(saved).replace(/,/g,''):saved;
 });
}

function photoStorageKey(index){return `SafetyV27:Photo:${currentId}:${index}`;}

function compressImage(file,maxWidth=1400,quality=.82){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onerror=reject;
    reader.onload=()=>{
      const img=new Image();
      img.onerror=reject;
      img.onload=()=>{
        let width=img.width,height=img.height;
        if(width>maxWidth){
          height=Math.round(height*(maxWidth/width));
          width=maxWidth;
        }
        const canvas=document.createElement('canvas');
        canvas.width=width; canvas.height=height;
        const ctx=canvas.getContext('2d');
        ctx.drawImage(img,0,0,width,height);
        resolve(canvas.toDataURL('image/jpeg',quality));
      };
      img.src=reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function loadPhotos(){
  paper.querySelectorAll('[data-photo-slot]').forEach(slot=>{
    const i=slot.dataset.photoSlot;
    const input=slot.querySelector(`[data-photo-input="${i}"]`);
    const preview=slot.querySelector(`[data-photo-preview="${i}"]`);
    const label=slot.querySelector('.photo-label');
    const id=`photo_${currentId}_${i}`;
    input.id=id;
    label.htmlFor=id;
    const data=localStorage.getItem(photoStorageKey(i));
    if(data){
      preview.src=data;
      slot.classList.add('has-photo');
    }
  });
}

function wirePhotos(){
  paper.querySelectorAll('[data-photo-slot]').forEach(slot=>{
    const i=slot.dataset.photoSlot;
    const input=slot.querySelector(`[data-photo-input="${i}"]`);
    const preview=slot.querySelector(`[data-photo-preview="${i}"]`);
    const changeBtn=slot.querySelector(`[data-photo-change="${i}"]`);
    const removeBtn=slot.querySelector(`[data-photo-remove="${i}"]`);

    input.addEventListener('change',async()=>{
      const file=input.files && input.files[0];
      if(!file)return;
      try{
        const data=await compressImage(file);
        localStorage.setItem(photoStorageKey(i),data);
        preview.src=data;
        slot.classList.add('has-photo');
        status.textContent=`교육사진 ${Number(i)+1} 저장됨 · 현재 브라우저에 저장되었습니다.`;
      }catch(e){
        status.textContent='사진을 불러오지 못했습니다.';
      }
      input.value='';
    });

    changeBtn.addEventListener('click',()=>input.click());
    removeBtn.addEventListener('click',()=>{
      localStorage.removeItem(photoStorageKey(i));
      preview.removeAttribute('src');
      slot.classList.remove('has-photo');
      status.textContent=`교육사진 ${Number(i)+1}을 삭제했습니다.`;
    });
  });
}

function updateOutputButtons(){
  const excelBtn=root.querySelector('[data-safety-id="excelBtn"]');
  const pdfBtn=root.querySelector('[data-safety-id="pdfBtn"]');
  const available=OUTPUT_FILES[currentId]||{};
  const excelEnabled=Boolean(available.excel);
  const pdfEnabled=Boolean(available.pdf);
  excelBtn.disabled=!excelEnabled;
  pdfBtn.disabled=!pdfEnabled;
  excelBtn.title=excelEnabled?(available.embeddedExcel?'회사양식 Excel 원본 다운로드':'현재 테스트 출력파일 다운로드'):'출력 연동 준비중';
  pdfBtn.title=pdfEnabled?'현재 테스트 출력파일 다운로드':'PDF 자동출력은 최종 연동 단계에서 연결';
}

function downloadStaticOutput(kind){
  const files=OUTPUT_FILES[currentId];
  if(!files){
    status.textContent='이 서류는 아직 Excel/PDF 자동출력 연동 준비중입니다.';
    return;
  }
  const filename=kind==='excel'?files.excel:files.pdf;
  if(!filename){
    status.textContent=kind==='pdf'?'PDF 자동출력은 최종 서버 연동 단계에서 연결합니다.':'Excel 출력 연동 준비중입니다.';
    return;
  }
  const a=document.createElement('a');
  if(kind==='excel' && files.embeddedExcel && EMBEDDED_XLSX[currentId]){
    const raw=atob(EMBEDDED_XLSX[currentId]);
    const bytes=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++) bytes[i]=raw.charCodeAt(i);
    const blob=new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
    const url=URL.createObjectURL(blob);
    a.href=url;
    a.download=filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    status.textContent=`${DOC_MAP[currentId]?.title||'서류'} Excel 원본을 다운로드했습니다. 현재 입력값 자동주입은 최종 출력 연동 단계에서 연결합니다.`;
    return;
  }
  a.href=encodeURI(filename);
  a.download=filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  status.textContent=`${kind==='excel'?'Excel':'PDF'} 출력파일 다운로드를 시작했습니다.`;
}


function autoGrowTextarea(el){
  if(!el) return;
  if(el.classList.contains('hot-large-textarea')){
    el.style.height='auto';
    el.style.height=Math.max(240,el.scrollHeight)+'px';
    return;
  }
  if(el.classList.contains('safety-log-textarea')){
    el.style.height='auto';
    el.style.height=Math.max(150,el.scrollHeight)+'px';
  }
}

function wireAutoGrowTextareas(){
  paper.querySelectorAll('textarea.hot-large-textarea,textarea.safety-log-textarea').forEach(el=>{
    autoGrowTextarea(el);
    el.addEventListener('input',()=>autoGrowTextarea(el));
  });
}


function syncMsdsEducationPeriod(){
  if(currentId!=='msds-education-result') return;
  const writeDate=paper.querySelector('[data-key="writeDate"]');
  const educationPeriod=paper.querySelector('[data-key="educationPeriod"]');
  if(!writeDate || !educationPeriod) return;

  const raw=(writeDate.value||'').trim();
  let dateText='';
  if(raw){
    const parts=raw.split('-');
    if(parts.length===3){
      dateText=`${parts[0]}.${parts[1]}.${parts[2]}`;
    }else{
      dateText=raw.replace(/-/g,'.');
    }
  }
  educationPeriod.value=dateText ? `${dateText} 07:30 ~ 08:00` : '07:30 ~ 08:00';
}

function wireMsdsEducationPeriod(){
  if(currentId!=='msds-education-result') return;
  const writeDate=paper.querySelector('[data-key="writeDate"]');
  const educationPeriod=paper.querySelector('[data-key="educationPeriod"]');
  if(!writeDate || !educationPeriod) return;

  const update=()=>{
    syncMsdsEducationPeriod();
    saveDraft();
  };

  writeDate.addEventListener('input',update);
  writeDate.addEventListener('change',update);
  syncMsdsEducationPeriod();
}


const PERMIT_DOC_IDS=['hot-work-permit','trestle-permit','height-work-permit'];

function permitPrefixFromDate(dateValue){
  const raw=(dateValue||'').trim();
  if(!raw) return 'MIN-';
  const parts=raw.split('-');
  if(parts.length!==3) return 'MIN-';
  return `MIN-${parts[0].slice(-2)}${parts[1]}${parts[2]}`;
}

function syncPermitNumber(){
  if(!PERMIT_DOC_IDS.includes(currentId)) return;
  const dateEl=paper.querySelector('[data-key="writeDate"]');
  const permitEl=paper.querySelector('[data-key="permit"]');
  if(!dateEl || !permitEl) return;

  const prefix=permitPrefixFromDate(dateEl.value);
  const value=(permitEl.value||'').trim();

  if(!value){
    permitEl.value=prefix;
    return;
  }

  let suffix='';
  const dated=value.match(/^MIN-\d{6}(.*)$/);
  if(dated){
    suffix=dated[1]||'';
  }else if(value.startsWith('MIN-')){
    suffix=value.slice(4);
  }else{
    suffix=value;
    if(suffix && !suffix.startsWith('-')) suffix='-'+suffix;
  }
  permitEl.value=prefix+suffix;
}

function wirePermitNumber(){
  if(!PERMIT_DOC_IDS.includes(currentId)) return;

  const dateEl=paper.querySelector('[data-key="writeDate"]');
  const permitEl=paper.querySelector('[data-key="permit"]');
  if(!dateEl || !permitEl) return;

  if(!dateEl.value){
    const today=new Date();
    const y=today.getFullYear();
    const m=String(today.getMonth()+1).padStart(2,'0');
    const d=String(today.getDate()).padStart(2,'0');
    dateEl.value=`${y}-${m}-${d}`;
  }

  syncPermitNumber();

  const update=()=>{
    syncPermitNumber();
    saveDraft();
  };
  dateEl.addEventListener('input',update);
  dateEl.addEventListener('change',update);

  permitEl.addEventListener('blur',()=>{
    syncPermitNumber();
    saveDraft();
  });
}

function selectDocument(id){if(!DOC_MAP[id])return;currentId=id;localStorage.setItem('SafetyV27:Current',id);render();updateOutputButtons();window.scrollTo({top:0,behavior:'smooth'});}
function exportJson(){
 const d=DOC_MAP[currentId],payload={schemaVersion:2,documentId:d.id,category:d.category,title:d.title,values:values(),attachments:Object.fromEntries(storageKeys().filter(k=>k.startsWith('SafetyV27:Photo:'+currentId+':')||(currentId==='safety-cost-statement'&&k.startsWith('SafetyV27:Cost'))).map(k=>[k,localStorage.getItem(k)]))};
 const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`${d.id}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);status.textContent='입력값과 첨부사진을 백업했습니다.';
}
root.querySelector('[data-safety-id="excelBtn"]').addEventListener('click',()=>downloadStaticOutput('excel'));
root.querySelector('[data-safety-id="pdfBtn"]').addEventListener('click',()=>downloadStaticOutput('pdf'));
root.querySelector('[data-safety-id="exportBtn"]').addEventListener('click',exportJson);
// 항목별 내역의 줄이 많으면 아래가 잘리지 않게, 줄 수에 맞춰 표를 줄여 A4 한 장에 다 넣는다.
function fitSafetyCostRows(){
  const columns=paper.querySelector('.sc-detail-columns');if(!columns)return;
  const pen=document.createElement('canvas').getContext('2d');
  const lines=(text,size,width)=>{pen.font=size+'px Pretendard,"Malgun Gothic",sans-serif';return String(text||'').split('\n').reduce((sum,line)=>sum+Math.max(1,Math.ceil(pen.measureText(line).width*1.08/width)),0)};
  const value=key=>paper.querySelector(`[data-key="${key}"]`)?.value||'';
  // 한 줄 높이는 줄이 적은 큰 글자일 때 약 22px, 많을 때 약 19px. 내용이 여러 줄이면 그만큼 더한다.
  const bodies=[...columns.querySelectorAll('.sc-detail-group tbody')],large=bodies.every(body=>body.rows.length<5),row=large?22:19;
  const heights=bodies.map(body=>[...body.rows].slice(0,-1).reduce((sum,tr)=>{
    const rows=[['_desc',128],['_unit',34],['_rate',38]].map(([end,width])=>lines(tr.querySelector(`[data-key$="${end}"]`)?.value,9,width));
    return sum+Math.max(row,Math.max(...rows)*10.8+4);
  },0));
  let total=large?284:236;for(let i=0;i<heights.length;i+=2)total+=Math.max(heights[i],heights[i+1]||0);
  columns.style.setProperty('--sc-fit',Math.min(1,608/total).toFixed(4));
  // 첫 장도 긴 공사명·비고 때문에 한 장을 넘으면 그만큼 줄인다.
  const name=Math.max(...['sc_project','sc_address','sc_ceo'].map(key=>lines(value(key),11.5,148)));
  let extra=Math.max(0,name*13.8+5-30)+Math.max(0,lines(value('sc_client'),11.5,148)*13.8+5-73);
  paper.querySelectorAll('.sc-cost-table [data-key^="sc_note_"]').forEach(el=>{extra+=Math.max(0,lines(el.value,11,112)*13.2+5-23)});
  paper.querySelector('[data-sc-page="1"]')?.style.setProperty('--sc-fit',Math.min(1,690/(650+extra)).toFixed(4));
}
// 글자 칸은 한 줄만 찍히므로, 종이에는 같은 내용을 글로 찍어 끝까지 나오게 한다.
function mirrorSafetyCostText(){
  paper.querySelectorAll('.sc-print').forEach(el=>el.remove());
  paper.querySelectorAll('.sc-field input[type="text"]:not([data-money]),.sc-field select,.sc-cost-table input[data-key^="sc_note_"],.sc-detail-table input[type="text"]:not([data-money]),.sc-photo-desc textarea,input[type="date"],input[type="month"]').forEach(el=>{
    const text=document.createElement('em');text.className='sc-print';text.textContent=el.tagName==='SELECT'&&!el.value?'':el.value;el.after(text);
  });
}
function printSafetyCost(printAll=false){
  const classes=['printing-safety','safety-cost-print'];
  if(printAll) classes.push('safety-cost-print-all');
  mirrorSafetyCostText();
  fitSafetyCostRows();
  document.body.classList.add(...classes);
  const cleanup=()=>document.body.classList.remove('printing-safety','safety-cost-print','safety-cost-print-all');
  window.addEventListener('afterprint',cleanup,{once:true});
  try{window.print();}catch(error){cleanup();throw error}
}
root.querySelector('[data-safety-id="printAllBtn"]')?.addEventListener('click',()=>{
  if(currentId==='safety-cost-statement') printSafetyCost(true);
});
root.querySelector('[data-safety-id="printBtn"]').addEventListener('click',()=>{if(paper.querySelector('#documentFormFrame')){paper.querySelector('#documentFormFrame').contentWindow?.MIN_WORKS_FORM_TOOL?.print();return;}if(['worker-safety-pledge','ppe-register'].includes(currentId)){paper.querySelector('iframe')?.contentWindow?.print();return;}if(currentId==='new-hire-training'){paper.querySelector('iframe')?.contentWindow?.print();return;}if(currentId==='risk-assessment'){paper.querySelector('iframe')?.contentWindow?.MIN_WORKS_RISK_TOOL?.print();return;}if(currentId==='tbm-minutes'){paper.querySelector('iframe')?.contentWindow?.MIN_WORKS_TBM_TOOL?.print();return;}if(currentId==='safety-cost-statement'){printSafetyCost(false);return;}document.body.classList.add('printing-safety');window.print();document.body.classList.remove('printing-safety');});
root.querySelector('[data-safety-id="resetBtn"]').addEventListener('click',()=>{if(!confirm('현재 서류의 입력값을 모두 초기화할까요?'))return;localStorage.removeItem(storageKey());for(let i=0;i<10;i++)localStorage.removeItem(photoStorageKey(i));if(currentId==='safety-cost-statement')clearSafetyCostImages();render();status.textContent='현재 서류 입력값과 사진을 초기화했습니다.';});

delete OUTPUT_FILES['msds-education-result'];
DOC_MAP['msds-education-result'].title='MSDS 교육';
DOC_MAP['new-hire-training'].title='신규채용자 교육';
DOC_MAP['ppe-register'].title='개인보호구 지급대장';
DOC_MAP['tbm-minutes'].title='TBM 일지';
DOC_MAP['photo-ledger-pro-v1'].title='사진대지 작성';
Object.assign(DOC_MAP["new-hire-training"],{previewOnly:false,sections:[{"title":"현장 · 작성 정보","type":"fields","columns":3,"fields":[{"key":"site","label":"현장명","input":"text"},{"key":"writeDate","label":"작성일","input":"date"},{"key":"writer","label":"작성자","input":"person"}]},{"title":"근로자 기본정보","type":"fields","columns":3,"fields":[{"key":"name","label":"성명","input":"text"},{"key":"birth","label":"생년월일","input":"date"},{"key":"company","label":"협력업체명","input":"text"},{"key":"trade","label":"직종 및 현장경력","input":"text"},{"key":"address","label":"현거주지","input":"text"},{"key":"phone","label":"연락처","input":"tel"},{"key":"hireDate","label":"채용일자","input":"date"},{"key":"emergency","label":"비상연락망","input":"tel"},{"key":"previous","label":"최근 근무회사 및 현장명","input":"text"},{"key":"healthDate","label":"최근 건강진단일자","input":"date"},{"key":"blood","label":"혈액형","input":"text"},{"key":"illness","label":"개인지병 유무 및 내용","input":"text"}]},{"title":"교육 실시","type":"fields","columns":3,"fields":[{"key":"educationStart","label":"교육 시작","input":"datetime-local"},{"key":"educationEnd","label":"교육 종료","input":"datetime-local"},{"key":"teacher","label":"교육담당자","input":"person"}]},{"title":"교육내용 확인","type":"checklist","items":[{"key":"training_0","label":"산업안전보건법령"},{"key":"training_1","label":"설비·기계·기구의 작업안전점검"},{"key":"training_2","label":"위험성과 안전작업방법"},{"key":"training_3","label":"근로자 건강증진 및 산업간호"},{"key":"training_4","label":"물질안전보건자료(MSDS)"},{"key":"training_5","label":"기타 안전·보건관리"}]},{"title":"보호구 수령 확인","type":"checklist","items":[{"key":"ppe_0","label":"안전모"},{"key":"ppe_1","label":"안전화"},{"key":"ppe_2","label":"각반"},{"key":"ppe_3","label":"안전벨트"},{"key":"ppe_4","label":"기타"}]},{"title":"안전수칙 확인","type":"fixedtext","lines":["보호구를 올바르게 착용하고 작업장을 정리정돈합니다.","지정 통로·흡연장소를 이용하고 작업 전 공구를 점검합니다.","화재·감전 위험을 예방하고 전기설비를 임의로 취급하지 않습니다.","불안전한 상태를 발견하면 보고하고 현장 안전수칙을 준수합니다."]},{"title":"교육이수 · 수령 확인","type":"fields","columns":3,"fields":[{"key":"confirmationName","label":"교육이수 및 수령 확인자 성명","input":"text"},{"key":"confirmationDate","label":"확인일","input":"date"},{"key":"notes","label":"특이사항","input":"textarea","full":true}]},{"title":"서명된 확인서 · 교육 사진","type":"photos","count":2}]});
Object.assign(DOC_MAP["worker-safety-pledge"],{previewOnly:false,sections:[{"title":"현장 · 작성 정보","type":"fields","columns":3,"fields":[{"key":"site","label":"현장명","input":"text"},{"key":"writeDate","label":"작성일","input":"date"},{"key":"writer","label":"작성자","input":"person"}]},{"title":"서약자 정보","type":"fields","columns":3,"fields":[{"key":"name","label":"성명","input":"text"},{"key":"birth","label":"생년월일","input":"date"},{"key":"company","label":"소속","input":"text"},{"key":"trade","label":"직종","input":"text"},{"key":"address","label":"주소","input":"text"}]},{"title":"안전수칙 준수 서약","type":"checklist","items":[{"key":"pledge_0","label":"지급된 개인보호구를 올바르게 착용합니다."},{"key":"pledge_1","label":"작업 전 안전회의와 현장 안전교육에 참여합니다."},{"key":"pledge_2","label":"무재해 운동에 자발적으로 참여합니다."},{"key":"pledge_3","label":"현장 안전수칙을 준수합니다."},{"key":"pledge_4","label":"작업 전 준비와 안전상태를 점검합니다."},{"key":"pledge_5","label":"출입금지 구역과 작업과 무관한 장소에 출입하지 않습니다."},{"key":"pledge_6","label":"방호장치와 안전시설을 임의 해체하거나 훼손하지 않습니다."},{"key":"pledge_7","label":"지정된 통로와 승강설비를 이용합니다."}]},{"title":"서약 확인","type":"fields","columns":3,"fields":[{"key":"confirmationName","label":"서약자 성명","input":"text"},{"key":"confirmationDate","label":"서약일","input":"date"}]},{"title":"서명된 서약서","type":"photos","count":1}]});
Object.assign(DOC_MAP["ppe-register"],{previewOnly:false,sections:[{"title":"현장 · 작성 정보","type":"fields","columns":3,"fields":[{"key":"site","label":"현장명","input":"text"},{"key":"writeDate","label":"작성일","input":"date"},{"key":"writer","label":"작성자","input":"person"}]},{"title":"개인보호구 지급 내역","type":"table","columns":["지급일","성명","직종","보호구명","규격","수량","수령 확인","비고"],"rows":8},{"title":"지급 담당","type":"fields","columns":3,"fields":[{"key":"issuer","label":"지급 담당자","input":"person"},{"key":"notes","label":"특이사항","input":"textarea","full":true}]},{"title":"수령 확인 증빙","type":"photos","count":2}]});
const baseRender=render;
render=function(){
 root.querySelector('[data-safety-id="printBtn"]').textContent=currentId==='tbm-minutes'?'인쇄하기':'인쇄 / PDF';
 root.classList.toggle('photo-ledger-editor',currentId==='photo-ledger-pro-v1');

 const formIds=['msds-education-result','hot-work-permit','trestle-permit','height-work-permit'];
 const printFiles={'worker-safety-pledge':'worker-pledge-print.html','ppe-register':'ppe-print.html'};
 root.classList.toggle('document-form-editor',formIds.includes(currentId)||!!printFiles[currentId]);
 if(formIds.includes(currentId)||printFiles[currentId]){
 root.classList.remove('new-hire-print-editor','risk-tool-editor','tbm-tool-editor');
 const editable=formIds.includes(currentId);
 root.querySelector('[data-safety-id="pageTitle"]').textContent=DOC_MAP[currentId].title;
 paper.innerHTML=editable?'<iframe id="documentFormFrame" title="안전서류 작성" src="document-forms.html?doc='+currentId+'&v=v146" style="display:block;width:100%;height:1200px;border:0"></iframe>':'<iframe title="출력용 서류" src="'+printFiles[currentId]+'?v=v134" style="display:block;width:100%;height:1140px;border:0"></iframe>';
 ['newBtn'].forEach(id=>root.querySelector('[data-safety-id="'+id+'"]').hidden=!editable);
 ['excelBtn','pdfBtn','resetBtn','exportBtn'].forEach(id=>root.querySelector('[data-safety-id="'+id+'"]').hidden=true);
 root.querySelector('[data-safety-id="printBtn"]').hidden=false;
 root.querySelector('[data-safety-id="mode"]').textContent=editable?'직접 작성 · 자동 임시저장 · 인쇄 / PDF':'현장 담당자 입력 · A4 인쇄';
 root.dispatchEvent(new CustomEvent('safety-render',{detail:{id:currentId,preview:!editable}}));return;
 }

 root.classList.toggle('new-hire-print-editor',currentId==='new-hire-training');
 if(currentId==='new-hire-training'){
 root.classList.remove('risk-tool-editor','tbm-tool-editor');
 root.querySelector('[data-safety-id="pageTitle"]').textContent='신규채용자 교육';
 paper.innerHTML='<iframe title="신규채용자 교육 출력 양식" src="new-hire-print.html?v=v134" style="display:block;width:100%;height:1120px;border:0"></iframe>';
 ['newBtn','excelBtn','pdfBtn','resetBtn','exportBtn'].forEach(id=>root.querySelector('[data-safety-id="'+id+'"]').hidden=true);
 root.querySelector('[data-safety-id="printBtn"]').hidden=false;
 root.querySelector('[data-safety-id="mode"]').textContent='현장 담당자 입력 · A4 인쇄';
 root.dispatchEvent(new CustomEvent('safety-render',{detail:{id:currentId,preview:true}}));return;
 }

 if(currentId==='risk-assessment'){
  root.classList.add('risk-tool-editor');root.classList.remove('tbm-tool-editor');root.querySelector('[data-safety-id="pageTitle"]').textContent='위험성평가표';
  paper.innerHTML='<iframe id="riskToolFrame" title="위험성평가표 작성" src="risk-tool.html?v=v146" style="display:block;width:100%;height:1600px;border:0"></iframe>';
  ['newBtn','printBtn'].forEach(id=>root.querySelector('[data-safety-id="'+id+'"]').hidden=false);
  ['excelBtn','pdfBtn','resetBtn','exportBtn'].forEach(id=>root.querySelector('[data-safety-id="'+id+'"]').hidden=true);
  root.querySelector('[data-safety-id="mode"]').textContent='위험성평가표 · 자동 임시저장';
  root.dispatchEvent(new CustomEvent('safety-render',{detail:{id:currentId,preview:false}}));return;
 }
 root.classList.remove('risk-tool-editor');
 if(currentId==='photo-ledger-pro-v1'){
  root.classList.remove('new-hire-print-editor','risk-tool-editor','tbm-tool-editor','document-form-editor');
  root.querySelector('[data-safety-id="pageTitle"]').textContent='사진대지 작성';
  paper.innerHTML='<iframe id="photoLedgerFrame" title="사진대지 작성" scrolling="no" src="photo-ledger-pro-v1.html?v=v145" style="display:block;width:100%;height:1900px;border:0"></iframe>';
  ['newBtn','printBtn','excelBtn','pdfBtn','resetBtn','exportBtn'].forEach(id=>root.querySelector('[data-safety-id="'+id+'"]').hidden=true);
  root.querySelector('[data-safety-id="mode"]').textContent='사진 등록 · 사진대지 편집 · PDF 출력';
  root.dispatchEvent(new CustomEvent('safety-render',{detail:{id:currentId,preview:false}}));return;
 }
 if(currentId==='tbm-minutes'){
  root.classList.add('tbm-tool-editor');root.querySelector('[data-safety-id="pageTitle"]').textContent='TBM 일지';
  paper.innerHTML='<iframe id="tbmToolFrame" title="TBM 회의록 작성" src="tbm-tool.html?v=v146" style="display:block;width:100%;height:1600px;border:0"></iframe>';
  ['newBtn','printBtn'].forEach(id=>root.querySelector('[data-safety-id="'+id+'"]').hidden=false);
  ['excelBtn','pdfBtn','resetBtn','exportBtn'].forEach(id=>root.querySelector('[data-safety-id="'+id+'"]').hidden=true);
  root.querySelector('[data-safety-id="mode"]').textContent='TBM 회의록 · 자동 임시저장';
  root.dispatchEvent(new CustomEvent('safety-render',{detail:{id:currentId,preview:false}}));return;
 }
 root.classList.remove('tbm-tool-editor');
 baseRender(); paper.dataset.printTitle=DOC_MAP[currentId].title;
 paper.querySelectorAll('table').forEach(table=>{if(table.parentElement.classList.contains('table-wrap'))return;const wrap=document.createElement('div');wrap.className='table-wrap';table.before(wrap);wrap.append(table)});
 const list=document.createElement('datalist');list.id='safetyNativeSites';
 [...new Set(Array.from(document.querySelectorAll('[data-site-row]')).map(e=>e.dataset.siteRow))].filter(Boolean).forEach(name=>{const option=document.createElement('option');option.value=name;list.append(option)});paper.append(list);
 paper.querySelectorAll('input[data-key]').forEach(el=>{if(/^(site|siteName|sc_site|sc_siteName|sc_project)$/.test(el.dataset.key))el.setAttribute('list','safetyNativeSites')});
 const preview=Boolean(DOC_MAP[currentId].previewOnly);
 root.querySelector('[data-safety-id="newBtn"]').hidden=preview;
 root.querySelector('[data-safety-id="resetBtn"]').hidden=preview;
 root.querySelector('[data-safety-id="exportBtn"]').hidden=preview;
 updateOutputButtons();
 ['excelBtn','pdfBtn'].forEach(id=>{const b=root.querySelector('[data-safety-id="'+id+'"]');b.hidden=b.disabled});
 root.querySelector('[data-safety-id="mode"]').textContent=preview?'원본 미리보기':'작성 중 · 이 브라우저에 자동 임시저장';
 window.enhanceSafety73?.(root,{saveDraft});
 root.dispatchEvent(new CustomEvent('safety-render',{detail:{id:currentId,preview}}));
};
function relatedKeys(){return storageKeys().filter(k=>k==='SafetyV27:Form06:'+currentId||(currentId==='risk-assessment'&&k==='SafetyV27:RiskToolV81')||(currentId==='tbm-minutes'&&k==='SafetyV27:TBMToolV23')||k===storageKey()||k==='SafetyV27:RiskRows:'+currentId||k.startsWith('SafetyV27:Photo:'+currentId+':')||(currentId==='safety-cost-statement'&&k.startsWith('SafetyV27:Cost')))}
return {
 documents:DOCUMENTS.map(d=>({id:d.id,title:d.title,preview:!!d.previewOnly})),
 open:selectDocument,
 costPage:()=>safetyCostPage,
 goCostPage:page=>showSafetyCostPage(page,false),
 current:()=>currentId,
 data:values, saveDraft,
 snapshot:()=>({...Object.fromEntries(relatedKeys().map(k=>[k,localStorage.getItem(k)])),[storageKey()]:JSON.stringify(values())}),
 restore:snapshot=>{const old=Object.fromEntries(relatedKeys().map(k=>[k,localStorage.getItem(k)]));try{relatedKeys().forEach(k=>localStorage.removeItem(k));Object.entries(snapshot).forEach(([k,v])=>{if(k.startsWith('SafetyV27:'))localStorage.setItem(k,v)});safetyCostPage=Number(localStorage.getItem('SafetyV27:CostPage')||1);render()}catch(error){Object.keys(snapshot).filter(k=>k.startsWith('SafetyV27:')).forEach(k=>localStorage.removeItem(k));Object.entries(old).forEach(([k,v])=>localStorage.setItem(k,v));throw error}},
 /* 위험성평가표는 화면이 닫힐 때 쓰던 내용을 다시 저장하므로, 비우기 전에 저장을 멈춥니다. */
 fresh:()=>{if(currentId==='risk-assessment'){paper.querySelector('iframe')?.contentWindow?.MIN_WORKS_RISK_TOOL?.discard?.();localStorage.removeItem('riskAssessmentSharedHtml')}relatedKeys().forEach(k=>localStorage.removeItem(k));safetyCostPage=1;render()},
 status:text=>status.textContent=text
};
};
